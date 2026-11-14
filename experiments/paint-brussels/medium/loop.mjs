// Painter loop: set up one agentic-painter run, accept only verified attempts, re-verify offline.
// The producer (model) and the renderer are injected so the whole loop runs without a model call.
import {readFile,writeFile,mkdir,readdir,stat,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {cumulative,parseChunk,hash,renderMedium,MAX_CHUNKS} from './render.mjs';
import {modelClient} from '../pool/model-client.mjs';
import {loopSpec} from './prompts.mjs';
import {buildWith,matchTemplate,LATEST_TEMPLATE} from './prompt-templates.mjs';

export const LOOP_VERSION=1;
export const REQUIRED_INSTRUMENT={'ink-wash':['brush.js','brush-container.mjs'],oils:['easel']};
const INSTRUMENT_NAME=/^[a-z0-9][a-z0-9._-]{0,60}$/;
export const MIN_CONTRAST=1;
export const MAX_STAGES=MAX_CHUNKS,MAX_ATTEMPTS=2,MAX_GUIDE=80000,MAX_BRIEF=8000,MAX_DIRECTIVE=400;
const PNG_SIG=Buffer.from([137,80,78,71,13,10,26,10]);
const keys=(o,allowed,name)=>{if(!o||typeof o!=='object'||Array.isArray(o))throw Error(`${name} must be an object`);for(const k of Object.keys(o))if(!allowed.includes(k))throw Error(`${name} has unknown field ${k}`);};

// ---------- spec ----------
export function validateSpec(spec){
 keys(spec,['subject','medium','stages','brief','guide','directives','minChangedFraction','requestsBudget','painter'],'spec');
 if(!spec.subject||typeof spec.subject.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(spec.subject.id))throw Error('spec.subject.id must be a short slug');
 if(!['ink-wash','oils'].includes(spec.medium))throw Error('spec.medium must be ink-wash or oils');
 if(!Number.isInteger(spec.stages)||spec.stages<1||spec.stages>MAX_STAGES)throw Error('spec.stages out of range');
 const text=(v,max,name)=>{if(typeof v!=='string'||!v.trim()||Buffer.byteLength(v)>max)throw Error(`${name} must be non-empty text within ${max} bytes`);return v;};
 text(spec.brief,MAX_BRIEF,'spec.brief');text(spec.guide,MAX_GUIDE,'spec.guide');
 if(!Array.isArray(spec.directives)||spec.directives.length!==spec.stages)throw Error('spec.directives must give exactly one directive per stage');
 spec.directives.forEach((d,i)=>text(d,MAX_DIRECTIVE,`spec.directives[${i}]`));
 if(typeof spec.minChangedFraction!=='number'||!(spec.minChangedFraction>=0&&spec.minChangedFraction<1))throw Error('spec.minChangedFraction must be in [0,1)');
 if(!Number.isInteger(spec.requestsBudget)||spec.requestsBudget<spec.stages||spec.requestsBudget>spec.stages*MAX_ATTEMPTS)throw Error('spec.requestsBudget must cover one attempt per stage and stay within the repair budget');
 keys(spec.painter,['id','voice'],'spec.painter');
 if(typeof spec.painter.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(spec.painter.id))throw Error('spec.painter.id must be a short slug');
 text(spec.painter.voice,MAX_DIRECTIVE,'spec.painter.voice');
 return spec;
}

export function buildPrompt(loop,chunks,notes,attempt,error,surface=null){
 return buildWith(LATEST_TEMPLATE,{loop,chunks,notes,attempt,error,surface});
}

// ---------- setup ----------
export async function setupLoop({root,spec,photo,painter=null,instrument={}}){
 validateSpec(spec);
 if(!photo||photo[0]!==255||photo[1]!==216||photo.length>10_000_000)throw Error('Expected a JPEG photograph (FF D8) under 10 MB');
 // An instrument is a Buffer, or {bytes,mode} when the file must stay executable (the oils engine is a binary).
 const instrumentOf=value=>Buffer.isBuffer(value)?{bytes:value,mode:0o644}:value;
 for(const [name,value] of Object.entries(instrument)){
  const {bytes,mode}=instrumentOf(value)??{};
  if(!INSTRUMENT_NAME.test(name)||!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>20_000_000)throw Error(`Invalid instrument file ${name}`);
  if(!Number.isInteger(mode)||mode<0o400||mode>0o777)throw Error(`Invalid instrument mode for ${name}`);
 }
 for(const name of REQUIRED_INSTRUMENT[spec.medium])if(!instrument[name])throw Error(`Missing required instrument ${name} for ${spec.medium}`);
 const id=`loop-${Date.now()}-${randomUUID().slice(0,8)}`,dir=path.join(root,id);
 await mkdir(path.join(dir,'sources'),{recursive:true});
 await writeFile(path.join(dir,'sources',spec.subject.id+'.jpg'),photo,{flag:'wx'});
 await writeFile(path.join(dir,'guide.txt'),spec.guide,{flag:'wx'});
 const instrumentFiles={};
 if(Object.keys(instrument).length){
  await mkdir(path.join(dir,'instrument'));
  for(const [name,value] of Object.entries(instrument)){const {bytes,mode}=instrumentOf(value);
   await writeFile(path.join(dir,'instrument',name),bytes,{flag:'wx',mode});instrumentFiles[name]=hash(bytes);}
 }
 await mkdir(path.join(dir,'stages'));
 const loop={version:LOOP_VERSION,id,createdAt:new Date().toISOString(),subject:{id:spec.subject.id,sha256:hash(photo)},
  medium:spec.medium,stages:spec.stages,painter:{id:spec.painter.id,voice:spec.painter.voice},brief:spec.brief,instrumentFiles,
  directives:spec.directives,minChangedFraction:spec.minChangedFraction,requestsBudget:spec.requestsBudget,
  guideSha256:hash(spec.guide),promptTemplate:LATEST_TEMPLATE,policy:{network:'none',training:false,additiveStages:true},model:painter?.model??null};
 await writeFile(path.join(dir,'loop.json'),JSON.stringify(loop,null,2)+'\n',{flag:'wx'});
 return {dir,loop};
}

const LOOP_KEYS=['version','id','createdAt','subject','medium','stages','painter','brief','instrumentFiles','promptTemplate','directives','minChangedFraction','requestsBudget','guideSha256','policy','model'];
export function validateLoopFile(loop){
 keys(loop,LOOP_KEYS,'loop.json');
 if(loop.version!==LOOP_VERSION||!/^loop-\d{13}-[a-f0-9]{8}$/.test(loop.id))throw Error('Unsupported loop identity/version');
 keys(loop.subject,['id','sha256'],'loop.subject');
 if(typeof loop.subject.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(loop.subject.id)||typeof loop.subject.sha256!=='string'||!/^[a-f0-9]{64}$/.test(loop.subject.sha256))throw Error('loop.subject must pin a slug and sha256');
 if(!['ink-wash','oils'].includes(loop.medium))throw Error('Unsupported medium');
 if(!Number.isInteger(loop.stages)||loop.stages<1||loop.stages>MAX_STAGES)throw Error('loop.stages out of range');
 if(!Array.isArray(loop.directives)||loop.directives.length!==loop.stages)throw Error('loop.directives must match stages');
 keys(loop.painter,['id','voice'],'loop.painter');
 if(loop.promptTemplate!==undefined&&!Number.isInteger(loop.promptTemplate))throw Error('loop.promptTemplate must be an integer version');
 keys(loop.policy,['network','training','additiveStages'],'loop.policy');
 if(loop.policy.network!=='none'||loop.policy.training!==false||loop.policy.additiveStages!==true)throw Error('Loop policy must stay network-none, training-free and additive');
 if(typeof loop.guideSha256!=='string'||!/^[a-f0-9]{64}$/.test(loop.guideSha256))throw Error('loop.guideSha256 must be pinned');
 if(!loop.instrumentFiles||typeof loop.instrumentFiles!=='object'||Array.isArray(loop.instrumentFiles))throw Error('loop.instrumentFiles must pin the painter toolchain');
 for(const [name,sha] of Object.entries(loop.instrumentFiles))if(!INSTRUMENT_NAME.test(name)||typeof sha!=='string'||!/^[a-f0-9]{64}$/.test(sha))throw Error(`loop.instrumentFiles pins ${name} incorrectly`);
 for(const name of REQUIRED_INSTRUMENT[loop.medium])if(!(name in loop.instrumentFiles))throw Error(`loop.instrumentFiles must pin the required ${name}`);
 if(typeof loop.minChangedFraction!=='number'||!(loop.minChangedFraction>=0&&loop.minChangedFraction<1))throw Error('loop.minChangedFraction must be in [0,1)');
 if(!Number.isInteger(loop.requestsBudget)||loop.requestsBudget<loop.stages||loop.requestsBudget>loop.stages*MAX_ATTEMPTS)throw Error('loop.requestsBudget out of range');
 if(loop.model!==null&&loop.model!==undefined){keys(loop.model,['provider','id'],'loop.model');}
 return loop;
}

// ---------- pixels ----------
export function decodePng(png){
 if(!Buffer.isBuffer(png)||png.length<8||!png.subarray(0,8).equals(PNG_SIG))throw Error('Not a PNG');
 let off=8,ihdr=null,idat=[];
 while(off+8<=png.length){
  const len=png.readUInt32BE(off),type=png.toString('latin1',off+4,off+8),body=png.subarray(off+8,off+8+len);
  if(off+12+len>png.length)throw Error('Truncated PNG chunk');
  if(type==='IHDR'){if(ihdr)throw Error('Duplicate IHDR');if(len!==13)throw Error('Invalid IHDR length');ihdr={width:body.readUInt32BE(0),height:body.readUInt32BE(4),depth:body[8],color:body[9],interlace:body[12]};}
  else if(type==='IDAT')idat.push(body);
  else if(type==='IEND')break;
  off+=12+len;
 }
 if(!ihdr)throw Error('Missing IHDR');
 const channels={2:3,6:4}[ihdr.color];
 if(ihdr.depth!==8||!channels)throw Error(`Unsupported PNG format depth=${ihdr.depth} colour=${ihdr.color}`);
 if(ihdr.interlace!==0)throw Error('Interlaced PNG unsupported');
 const {width,height}=ihdr;
 if(width!==600||height!==600)throw Error(`Expected a 600x600 painting, got ${width}x${height}`);
 const stride=width*channels,bpp=channels;
 const raw=inflateSync(Buffer.concat(idat),{maxOutputLength:(stride+1)*height});
 if(raw.length!==(stride+1)*height)throw Error('PNG scanline length mismatch');
 const out=Buffer.alloc(stride*height);let p=0;
 for(let y=0;y<height;y++){
  const filter=raw[p++],row=y*stride,prev=row-stride;
  for(let x=0;x<stride;x++){
   const a=x>=bpp?out[row+x-bpp]:0,b=y?out[prev+x]:0,c=(x>=bpp&&y)?out[prev+x-bpp]:0;
   let v=raw[p++];
   if(filter===1)v+=a;else if(filter===2)v+=b;else if(filter===3)v+=(a+b)>>1;
   else if(filter===4){const q=a+b-c,pa=Math.abs(q-a),pb=Math.abs(q-b),pc=Math.abs(q-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
   else if(filter!==0)throw Error(`Unsupported PNG filter ${filter}`);
   out[row+x]=v&255;
  }
 }
 if(p!==raw.length)throw Error('PNG filter data overrun');
 return {width,height,channels,data:out};
}

export function pixelEvidence(png,previous=null){
 const {width,height,channels,data}=decodePng(png);
 if(width!==600||height!==600)throw Error(`Expected a 600x600 painting, got ${width}x${height}`);
 const pixels=width*height;let changed=0,sum=0;
 const counts=new Map();
 for(let i=0;i<data.length;i+=channels){
  const r=data[i],g=data[i+1],b=data[i+2],key=(r<<16)|(g<<8)|b;
  counts.set(key,(counts.get(key)??0)+1);
  sum+=(r*299+g*587+b*114)/1000;
  if(previous&&(r!==previous.data[i]||g!==previous.data[i+1]||b!==previous.data[i+2]))changed++;
 }
 // The most frequent colour is the untouched paper; coverage reports how much of the sheet carries paint.
 let modal=0,seen=0;
 for(const [key,n] of counts)if(n>seen){seen=n;modal=key;}
 let painted=0;
 const paper=[(modal>>16)&255,(modal>>8)&255,modal&255];
 for(let i=0;i<data.length;i+=channels)if(Math.abs(data[i]-paper[0])+Math.abs(data[i+1]-paper[1])+Math.abs(data[i+2]-paper[2])>6)painted++;
 // Exact mean absolute luminance deviation: 0 on a flat canvas, and it does not saturate on real paintings.
 const mean=sum/pixels;let deviation=0;
 for(let i=0;i<data.length;i+=channels)deviation+=Math.abs((data[i]*299+data[i+1]*587+data[i+2]*114)/1000-mean);
 return {contrast:deviation/pixels,changedFraction:previous?changed/pixels:0,coverage:painted/pixels};
}

// Everything the painter is told about its own canvas comes from the pinned render, never from a claim.
export function surfaceEvidence(png){
 const {width,height,channels,data}=decodePng(png);
 const counts=new Map();
 for(let i=0;i<data.length;i+=channels){const key=(data[i]<<16)|(data[i+1]<<8)|data[i+2];counts.set(key,(counts.get(key)??0)+1);}
 let modal=0,most=0;
 for(const [key,n] of counts)if(n>most){most=n;modal=key;}
 const paper=[(modal>>16)&255,(modal>>8)&255,modal&255];
 let painted=0,minX=600,minY=600,maxX=-1,maxY=-1;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*channels;
  if(Math.abs(data[i]-paper[0])+Math.abs(data[i+1]-paper[1])+Math.abs(data[i+2]-paper[2])>6){painted++;
   if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}}
 // Pixels map back to the logical 0..1000 sheet by width/1000.
 const toLogical=p=>Math.round(p*1000/width);
 const box=maxX<0?null:{x0:toLogical(minX),y0:toLogical(minY),x1:toLogical(maxX),y1:toLogical(maxY)};
 return {coverage:painted/(width*height),contrast:pixelEvidence(png).contrast,box};
}

// ---------- verification ----------
const stageDir=(dir,n)=>path.join(dir,'stages',`s${String(n).padStart(2,'0')}`);
async function listFiles(dir){return (await readdir(dir,{withFileTypes:true})).map(e=>({name:e.name,dir:e.isDirectory()})).sort((a,b)=>a.name.localeCompare(b.name));}

export async function verifyLoop(dir,{checkReport=true}={}){
 const loop=validateLoopFile(JSON.parse(await readFile(path.join(dir,'loop.json'),'utf8')));
 const photo=await readFile(path.join(dir,'sources',loop.subject.id+'.jpg'));
 if(hash(photo)!==loop.subject.sha256)throw Error('Pinned photograph bytes changed');
 if(photo[0]!==255||photo[1]!==216)throw Error('Pinned source is not a JPEG');
 const guide=await readFile(path.join(dir,'guide.txt'),'utf8');
 if(hash(guide)!==loop.guideSha256)throw Error('Prompt guide bytes changed');

 const top=(await listFiles(dir)).map(f=>f.name);
 for(const required of ['guide.txt','loop.json','sources','stages'])if(!top.includes(required))throw Error(`Missing ${required}`);
 for(const name of top)if(!['guide.txt','instrument','loop.json','sources','stages','report.json'].includes(name))throw Error(`Unexpected entry ${name}`);
 if((await listFiles(path.join(dir,'sources'))).map(f=>f.name).join()!==loop.subject.id+'.jpg')throw Error('sources/ must hold exactly the pinned photograph');
 const pinned=Object.keys(loop.instrumentFiles);
 if(pinned.length){
  const present=(await listFiles(path.join(dir,'instrument'))).map(f=>f.name);
  for(const name of pinned)if(!present.includes(name))throw Error(`Missing pinned instrument ${name}`);
  for(const name of present)if(!pinned.includes(name))throw Error(`Unexpected instrument ${name}`);
  for(const name of pinned){const bytes=await readFile(path.join(dir,'instrument',name));if(hash(bytes)!==loop.instrumentFiles[name])throw Error(`Pinned instrument ${name} changed`);}
 }
 const hasInstrumentDir=top.includes('instrument');
 if(hasInstrumentDir!==(pinned.length>0))throw Error('instrument/ must exist exactly when instruments are pinned');

 const chunks=[],notes=[],stages=[];let used=0;
 let previous=null,previousRender=null,lastProgram=null,surface=null;
 const dirs=(await listFiles(path.join(dir,'stages'))).filter(f=>f.dir).map(f=>f.name);
 for(let n=1;n<=loop.stages;n++){
  const name=`s${String(n).padStart(2,'0')}`;
  if(!dirs.includes(name))throw Error(`Missing stage ${name}`);
  const attempts=(await listFiles(stageDir(dir,n))).filter(f=>f.dir).map(f=>f.name.replace(/^attempt-/,'')).sort((a,b)=>a-b);
  if(attempts.join()!==attempts.map((_,i)=>String(i+1)).join())throw Error(`Stage ${name} must keep attempts 1..${attempts.length} with no deleted failures`);
  if(!attempts.length)throw Error(`Stage ${name} has no attempts`);
  let record=null,acceptedAttempt=null;
  for(const a of attempts){
   const id=Number(a);if(!Number.isInteger(id)||id<1||id>MAX_ATTEMPTS)throw Error(`Stage ${name} has invalid attempt ${a}`);
   const folder=path.join(stageDir(dir,n),`attempt-${a}`),files=(await listFiles(folder)).map(f=>f.name);
   used++;
   const attempt=JSON.parse(await readFile(path.join(folder,'attempt.json'),'utf8'));
   keys(attempt,['stage','attempt','accepted','contextError','promptSha256','responseSha256','observation','plan','programSha256','renderSha256','previousRenderSha256','metrics','error','interrupted','interruptedFiles'],`${name}/attempt-${a}`);
   if(attempt.stage!==n||attempt.attempt!==id)throw Error(`Stage ${name} attempt ${a} records the wrong position`);
   const prompt=await readFile(path.join(folder,'prompt.txt'),'utf8');
   if(hash(prompt)!==attempt.promptSha256)throw Error(`Stage ${name} attempt ${a} prompt bytes changed`);
   const promptSurface=previousRender?surfaceEvidence(previousRender):null;
   try{matchTemplate(loop,{chunks,notes,attempt:id,error:attempt.contextError??null,surface:promptSurface,guide},prompt);}
   catch(e){throw Error(`Stage ${name} attempt ${a} prompt does not match the recorded loop state (${e.message})`);}
   const response=await readFile(path.join(folder,'response.json'));
   if(hash(response)!==attempt.responseSha256)throw Error(`Stage ${name} attempt ${a} response bytes changed`);
   if(!attempt.accepted){
    if(!attempt.error)throw Error(`Stage ${name} attempt ${a} is rejected but records no error`);
    const interruptedFiles=attempt.interruptedFiles??{};
    if(attempt.interrupted!==undefined&&attempt.interrupted!==true)throw Error('Invalid interrupted-attempt flag');
    if(!attempt.interrupted&&attempt.interruptedFiles!==undefined)throw Error('Only interrupted attempts may preserve partial artifacts');
    if(!interruptedFiles||typeof interruptedFiles!=='object'||Array.isArray(interruptedFiles))throw Error('Invalid interrupted artifact pins');
    for(const [f,sha] of Object.entries(interruptedFiles)){
     if(!interruptedArtifact(f)||!/^[a-f0-9]{64}$/.test(sha)||hash(await readFile(path.join(folder,f)))!==sha)throw Error('Interrupted attempt artifacts changed');
    }
    if(!attempt.interrupted&&(files.includes('render.png')||files.includes('program.txt')))throw Error(`Rejected attempt ${name}/${a} must not keep a rendering`);
    for(const f of files)if(!['attempt.json','prompt.txt','response.json','failure.txt'].includes(f)&&!Object.hasOwn(interruptedFiles,f))throw Error(`Unexpected file ${f} in rejected attempt`);
    if(attempt.programSha256||attempt.renderSha256)throw Error('Rejected attempt must not claim hashes');
    continue;
   }
   if(attempt.interrupted!==undefined||attempt.interruptedFiles!==undefined)throw Error('Interrupted attempts cannot claim accepted paint');
   if(record)throw Error(`Stage ${name} accepted more than one attempt`);
   if(attempt.error)throw Error(`Stage ${name} attempt ${a} is accepted but also records an error`);
   const parsed=parseChunk(response.toString('utf8'));
   const code=parsed.code;
   if(attempt.observation!==parsed.observation||attempt.plan!==parsed.plan)throw Error(`Stage ${name} attempt ${a} does not record the response observation/plan`);
   const program=await readFile(path.join(folder,'program.txt'),'utf8');
   const expectedProgram=cumulative(loop.medium,[...chunks,code]);
   if(program!==expectedProgram)throw Error(`Stage ${name} program is not the additive cumulative program`);
   if(lastProgram!==null&&!program.startsWith(lastProgram))throw Error(`Stage ${name} rewrote earlier paint instead of adding to it`);
   if(hash(program)!==attempt.programSha256)throw Error(`Stage ${name} program bytes changed`);
   const png=await readFile(path.join(folder,'render.png'));
   if(hash(png)!==attempt.renderSha256)throw Error(`Stage ${name} render bytes changed`);
   if(attempt.previousRenderSha256!==(previous?previous.renderSha256:null))throw Error(`Stage ${name} breaks the visual-feedback chain`);
   const evidence=pixelEvidence(png,previousPixels(previous));
   if(evidence.contrast<MIN_CONTRAST)throw Error(`Stage ${name} render is blank or near-flat (contrast ${evidence.contrast.toFixed(3)})`);
   if(!attempt.metrics||Math.abs((attempt.metrics.contrast??-1)-evidence.contrast)>1e-9||Math.abs((attempt.metrics.changedFraction??-1)-evidence.changedFraction)>1e-9||Math.abs((attempt.metrics.coverage??-1)-evidence.coverage)>1e-9)throw Error(`Stage ${name} metrics disagree with the actual canvas`);
   if(!previous&&attempt.metrics.changedFraction!==0)throw Error(`Stage ${name} must record no change fraction as the first stage`);
   if(previous&&evidence.changedFraction<loop.minChangedFraction)throw Error(`Stage ${name} changed only ${(evidence.changedFraction*100).toFixed(2)}% of the canvas; the stage did not advance the painting`);
   const expectedFiles=['attempt.json','program.txt','prompt.txt','render.png','response.json'];
   for(const f of files)if(!expectedFiles.includes(f))throw Error(`Unexpected file ${f} in ${name}/attempt-${a}`);
   for(const f of expectedFiles)if(!files.includes(f))throw Error(`Missing ${f} in ${name}/attempt-${a}`);
   record={stage:n,attempt:id,accepted:true,programSha256:attempt.programSha256,renderSha256:attempt.renderSha256,previousRenderSha256:attempt.previousRenderSha256,changedFraction:evidence.changedFraction,contrast:evidence.contrast,coverage:evidence.coverage};
   acceptedAttempt=attempt;previous={renderSha256:attempt.renderSha256,png};previousRender=png;lastProgram=program;
  }
  if(!record)throw Error(`Stage ${name} has no accepted attempt`);
  if(record.attempt!==Math.max(...attempts.map(Number)))throw Error(`Stage ${name} kept a rejected attempt after the accepted one`);
  chunks.push(parseChunk(await readFile(path.join(stageDir(dir,n),`attempt-${record.attempt}`,'response.json'),'utf8')).code);
  notes.push({observation:acceptedAttempt.observation,plan:acceptedAttempt.plan});
  stages.push(record);
 }
 if(used>loop.requestsBudget)throw Error(`Loop used ${used} attempts, over its budget of ${loop.requestsBudget}`);
 if(dirs.length!==loop.stages)throw Error('stages/ holds more directories than the loop declares');
 const report={version:1,id:loop.id,medium:loop.medium,requests:used,stages,final:{renderSha256:previous.renderSha256,contrast:pixelEvidence(previousRender).contrast}};
 if(checkReport)try{
  const stored=JSON.parse(await readFile(path.join(dir,'report.json'),'utf8'));
  if(JSON.stringify(stored)!==JSON.stringify(report))throw Error('Stored report disagrees with the verified artifacts');
 }catch(e){if(e.code!=='ENOENT')throw e;}
 return report;
}

function previousPixels(previous){return previous?decodePng(previous.png):null;}

// ---------- the loop ----------
// The renderer's stderr is mostly a Node stack. Feed the model the one line that names the actual fault.
export function distillError(text){const lines=String(text??'').split('\n').map(l=>l.trim()).filter(Boolean);
 const named=lines.filter(l=>/(?:^|page\.evaluate: )[A-Za-z]*Error: |not found|not defined|Unexpected token|Invalid |unknown/i.test(l));
 const pick=named.at(-1)??lines.at(-1)??'render failed';
 return pick.replace(/^page\.evaluate: /,'').slice(0,400);
}

// Publish attempt files atomically; interrupted temporary bytes are preserved on recovery.
async function publishAttemptFile(folder,file,bytes){
 const temporary=path.join(folder,`.attempt-${randomUUID()}.tmp`);
 await writeFile(temporary,bytes,{flag:'wx'});
 await rename(temporary,path.join(folder,file));
}
const writeAttempt=(folder,record)=>publishAttemptFile(folder,'attempt.json',JSON.stringify(record,null,2)+'\n');
const interruptedArtifact=f=>['program.txt','render.png','failure.txt','interrupted-prompt.txt'].includes(f)||/^\.attempt-[a-f0-9-]{36}\.tmp$/.test(f);
async function recoverAttempt(folder,{loop,chunks,notes,surface,stage,attempt,contextError}){
 let rec;
 try{rec=JSON.parse(await readFile(path.join(folder,'attempt.json'),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(rec&&!rec.pending)return rec;
 const prompt=buildPrompt(loop,chunks,notes,attempt,contextError,surface);
 if(rec&&(rec.stage!==stage||rec.attempt!==attempt||rec.contextError!==contextError||rec.promptSha256!==hash(prompt)))throw Error('Pending attempt differs from recorded loop state');
 let savedPrompt;
 try{savedPrompt=await readFile(path.join(folder,'prompt.txt'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(savedPrompt&&!savedPrompt.equals(Buffer.from(prompt))){
  // Older non-atomic writers may have stopped mid-prompt. Keep their exact bytes;
  // this attempt is rejected, never attributed as a successful model request.
  const partial=path.join(folder,'interrupted-prompt.txt');
  try{if(!(await readFile(partial)).equals(savedPrompt))throw Error('Interrupted prompt archive differs');}
  catch(e){if(e.code!=='ENOENT')throw e;await publishAttemptFile(folder,'interrupted-prompt.txt',savedPrompt);}
 }
 if(!savedPrompt||!savedPrompt.equals(Buffer.from(prompt)))await publishAttemptFile(folder,'prompt.txt',prompt);
 let response;
 try{response=await readFile(path.join(folder,'response.json'));}catch(e){if(e.code!=='ENOENT')throw e;response=Buffer.alloc(0);await writeFile(path.join(folder,'response.json'),response,{flag:'wx'});}
 const interruptedFiles={};
 for(const f of await listFiles(folder)){
  if(['attempt.json','prompt.txt','response.json'].includes(f.name))continue;
  if(f.dir||!interruptedArtifact(f.name))throw Error(`Unexpected interrupted artifact ${f.name}`);
  interruptedFiles[f.name]=hash(await readFile(path.join(folder,f.name)));
 }
 rec={stage,attempt,accepted:false,contextError,error:'Interrupted attempt; any request already sent remains spent.',promptSha256:hash(prompt),responseSha256:hash(response),observation:'',plan:'',interrupted:true,interruptedFiles};
 await writeAttempt(folder,rec);
 return rec;
}

async function resumePoint(dir,loop){
 const done=[],chunks=[],notes=[];let surface=null;
 const dirs=(await listFiles(path.join(dir,'stages'))).filter(f=>f.dir).map(f=>f.name);
 for(let n=1;n<=loop.stages;n++){
  const name=`s${String(n).padStart(2,'0')}`;
  if(!dirs.includes(name))break;
  const attempts=(await listFiles(stageDir(dir,n))).filter(f=>f.dir).map(f=>f.name);
  const accepted=[];let contextError=null;
  for(const [i,a] of attempts.entries()){
   if(a!==`attempt-${i+1}`||i>=MAX_ATTEMPTS)throw Error(`Invalid attempt sequence in ${name}`);
   if(accepted.length)throw Error(`Stage ${name} holds an attempt after accepted paint`);
   const folder=path.join(stageDir(dir,n),a);
   const rec=await recoverAttempt(folder,{loop,chunks,notes,surface,stage:n,attempt:i+1,contextError});
   if(rec.accepted)accepted.push({name:a,dir:folder,record:rec});
   else contextError=rec.error??null;
  }
  if(accepted.length!==1)break;
  const item=accepted[0],parsed=parseChunk(await readFile(path.join(item.dir,'response.json'),'utf8'));
  chunks.push(parsed.code);notes.push({observation:parsed.observation,plan:parsed.plan});
  surface=surfaceEvidence(await readFile(path.join(item.dir,'render.png')));
  done.push({stage:n,attempts:attempts.length,...item});
 }
 return done;
}

export async function runLoop({dir,produce,render=null,onStage=()=>{}}){
 const loop=validateLoopFile(JSON.parse(await readFile(path.join(dir,'loop.json'),'utf8')));
 const paint=render??((medium,program)=>renderMedium(medium,program,{instrumentDir:path.join(dir,'instrument')}));
 // The manifest pins the guide by hash only; the prompt needs the text itself.
 const withGuide={...loop,guide:await readFile(path.join(dir,'guide.txt'),'utf8')};
 const done=await resumePoint(dir,withGuide),chunks=[],notes=[];
 let previousRender=null,surface=null;
 for(const item of done){
  const response=await readFile(path.join(item.dir,'response.json'),'utf8'),parsed=parseChunk(response);
  chunks.push(parsed.code);notes.push({observation:parsed.observation,plan:parsed.plan});previousRender=await readFile(path.join(item.dir,'render.png'));
  surface=surfaceEvidence(previousRender);
 }
 const photo=await readFile(path.join(dir,'sources',loop.subject.id+'.jpg'));
 if(chunks.length===loop.stages)return finish(dir);
 if(done.reduce((n,d)=>n+d.attempts,0)>=loop.requestsBudget)throw Error('Request budget already spent before the next stage');
 // Every attempt already on disk counts against the budget, including a crashed stage's retries.
 let spent=0;
 for(const folder of (await listFiles(path.join(dir,'stages'))).filter(f=>f.dir))spent+=(await listFiles(path.join(dir,'stages',folder.name))).filter(f=>f.dir).length;
 for(let stage=chunks.length;stage<loop.stages;stage++){
  const name=`s${String(stage+1).padStart(2,'0')}`;
  await mkdir(stageDir(dir,stage+1),{recursive:true});
  const prior=(await listFiles(stageDir(dir,stage+1))).filter(f=>f.dir).map(f=>Number(f.name.replace(/^attempt-/,''))).sort((a,b)=>a-b);
  if(prior.length){
   const last=JSON.parse(await readFile(path.join(stageDir(dir,stage+1),`attempt-${prior.at(-1)}`,'attempt.json'),'utf8'));
   if(last.accepted)throw Error(`Stage ${name} already holds accepted paint that resume did not read`);
  }
  const first=(prior.at(-1)??0)+1;
  if(first>MAX_ATTEMPTS)throw Error(`Stage ${name} already used its ${MAX_ATTEMPTS} attempts`);
  let contextError=prior.length?JSON.parse(await readFile(path.join(stageDir(dir,stage+1),`attempt-${prior.at(-1)}`,'attempt.json'),'utf8')).error??null:null;
  let kept=false;
  for(let attempt=first;attempt<=MAX_ATTEMPTS&&!kept;attempt++){
   if(spent>=loop.requestsBudget)throw Error(`Stage ${name} needs attempt ${attempt} but the loop budget of ${loop.requestsBudget} is spent`);
   const prompt=buildPrompt(withGuide,chunks,notes,attempt,contextError,surface);
   const folder=path.join(stageDir(dir,stage+1),`attempt-${attempt}`);
   await mkdir(folder,{recursive:true});
   await publishAttemptFile(folder,'prompt.txt',prompt);
   await writeAttempt(folder,{stage:stage+1,attempt,accepted:false,pending:true,contextError,promptSha256:hash(prompt)});
   const reject=async(error,responseText,{failure=false}={})=>{
    spent++;
    if(failure)await writeFile(path.join(folder,'failure.txt'),error,{flag:'wx'});
    await writeAttempt(folder,{stage:stage+1,attempt,accepted:false,contextError,error,promptSha256:hash(prompt),responseSha256:responseText?hash(responseText):hash(''),observation:'',plan:''});
    contextError=error;
   };
   let responseText;
   try{responseText=await produce({prompt,images:[{bytes:photo,mimeType:'image/jpeg'},...(previousRender?[{bytes:previousRender,mimeType:'image/png'}]:[])],stage:stage+1,attempt,loop});}
   catch(e){const full=(e.stderr??e.message??String(e));await writeFile(path.join(folder,'response.json'),Buffer.alloc(0),{flag:'wx'});await reject(distillError(full),null,{failure:true});throw Error(`Stage ${name} attempt ${attempt} produced no response: ${distillError(full)}`);}
   await writeFile(path.join(folder,'response.json'),responseText,{flag:'wx'});
   let parsed;
   try{parsed=parseChunk(responseText.toString('utf8'));}catch(e){await reject(e.message.slice(-3000),responseText);continue;}
   const program=cumulative(loop.medium,[...chunks,parsed.code]);
   let result,evidence;
   try{result=await paint(loop.medium,program);evidence=pixelEvidence(result.png,previousRender?decodePng(previousRender):null);}catch(e){const full=(e.stderr??e.message??String(e));
    await writeFile(path.join(folder,'failure.txt'),full.slice(-6000),{flag:'wx'});
    await reject(distillError(full),responseText);
    continue;}
   const rejection=evidence.contrast<MIN_CONTRAST?`render is blank or near-flat (contrast ${evidence.contrast.toFixed(3)})`
    :(previousRender&&evidence.changedFraction<loop.minChangedFraction?`stage changed only ${(evidence.changedFraction*100).toFixed(2)}% of the canvas, under the ${(loop.minChangedFraction*100).toFixed(2)}% floor`:null);
   if(rejection){await reject(rejection,responseText,{failure:true});continue;}
   await writeFile(path.join(folder,'program.txt'),program,{flag:'wx'});
   await writeFile(path.join(folder,'render.png'),result.png,{flag:'wx'});
   await writeAttempt(folder,{stage:stage+1,attempt,accepted:true,contextError,promptSha256:hash(prompt),responseSha256:hash(responseText),observation:parsed.observation,plan:parsed.plan,programSha256:hash(program),renderSha256:hash(result.png),previousRenderSha256:previousRender?hash(previousRender):null,metrics:{contrast:evidence.contrast,changedFraction:previousRender?evidence.changedFraction:0,coverage:evidence.coverage}});
   spent++;kept=true;
   chunks.push(parsed.code);notes.push({observation:parsed.observation,plan:parsed.plan});previousRender=result.png;
   surface=surfaceEvidence(result.png);
   onStage({stage:stage+1,attempt,renderSha256:hash(result.png),changedFraction:evidence.changedFraction});
  }
  if(!kept)throw Error(`Stage ${name} exhausted its repair budget: ${contextError}`);
 }
 return finish(dir);
}

async function finish(dir){
 // Reports are derived: a truncated/stale report must not invalidate verified paint.
 const report=await verifyLoop(dir,{checkReport:false});
 // A sibling temporary file cannot appear as an unpinned entry inside the run.
 const temporary=`${path.resolve(dir)}.report-${randomUUID()}.tmp`;
 await writeFile(temporary,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 await rename(temporary,path.join(dir,'report.json'));
 return report;
}

// ---------- cli ----------
// --plan/--setup/--verify/--report are offline. --run and --resume are the only paths that spend model calls.
if(import.meta.url===`file://${process.argv[1]}`){
 const args=process.argv.slice(2),flag=args[0],target=args[1],opt=n=>{const i=args.indexOf('--'+n);return i<0?null:args[i+1];};
 const root=opt('root')??new URL('../../../local/paint-brussels/loops',import.meta.url).pathname;
 // The painter toolchain is copied into the run directory, so the loop is reproducible from itself alone.
 const toolchain=async medium=>{
  const sources={'ink-wash':[['brush.js',new URL('../vendor/brush.js',import.meta.url)],['brush-container.mjs',new URL('./brush-container.mjs',import.meta.url)]],
   oils:[['easel',new URL('../../../local/paint-brussels/medium-runtime/easel',import.meta.url)]]}[medium];
  const out={};
  for(const [name,url] of sources){const file=fileURLToPath(url);const {mode}=await stat(file);out[name]={bytes:await readFile(file),mode:mode&0o777};}
  return out;
 };
 // A spec file, or a preset name that reuses the proven prompts.
 const specFrom=async()=>{
  if(target&&target.endsWith('.json'))return JSON.parse(await readFile(target,'utf8'));
  const medium=target??'ink-wash';
  const engineGuide=medium==='oils'?await readFile(opt('engine-guide')??new URL('../../../local/paint-brussels/medium-runtime/claude-paint/notes/easel_guide.md',import.meta.url),'utf8'):null;
  return loopSpec({medium,subjectId:opt('subject')??'ackermans',stages:Number(opt('stages')??3),engineGuide});
 };
 try{
 if(flag==='--list'){
  const rows=[];
  for(const entry of (await listFiles(root)).filter(f=>f.dir)){
   const loopFile=path.join(root,entry.name,'loop.json');
   let loop;try{loop=JSON.parse(await readFile(loopFile,'utf8'));}catch{continue;}
   let report=null;try{report=JSON.parse(await readFile(path.join(root,entry.name,'report.json'),'utf8'));}catch{}
   rows.push({id:loop.id,medium:loop.medium,stages:loop.stages,done:report?report.stages.length:0,requests:report?report.requests:0,
    coverage:report?report.stages.at(-1).coverage:null,contrast:report?report.final.contrast:null});
  }
  if(!rows.length){console.log(`no loops under ${root}`);}
  else{
   console.log('id                            medium    stages done requests coverage contrast');
   for(const r of rows)console.log(`${r.id}  ${r.medium.padEnd(9)} ${String(r.stages).padStart(6)} ${String(r.done).padStart(4)} ${String(r.requests).padStart(8)} ${(r.coverage===null?'-':(r.coverage*100).toFixed(1)+'%').padStart(8)} ${(r.contrast===null?'-':r.contrast.toFixed(1)).padStart(8)}`);
  }
 }else if(flag==='--verify'||flag==='--report'){
  const report=await verifyLoop(target);
  console.log(JSON.stringify(flag==='--report'?report:{ok:true,id:report.id,requests:report.requests,stages:report.stages.length,final:report.final},null,2));
 }else if(flag==='--plan'){
  const spec=await specFrom();
  validateSpec(spec);
  const loop={...spec,guideSha256:hash(spec.guide)};
  let chunks=[],notes=[];
  for(let s=0;s<spec.stages;s++){console.log(`--- stage ${s+1}/${spec.stages}\n${buildPrompt(loop,chunks,notes,1,null,s?{coverage:0.6,contrast:30}:null)}`);chunks=[...chunks,`// synthetic stage ${s+1}`];notes=[...notes,{observation:'synthetic preview',plan:'synthetic preview'}];}
  console.log(`plan ok: ${spec.stages} stages, ${spec.medium}, budget ${spec.requestsBudget}, no model calls`);
 }else if(flag==='--setup'||flag==='--run'){
  const spec=await specFrom(),photo=await readFile(opt('photo')??(()=>{throw Error('--photo is required');})());
  const client=flag==='--run'?await modelClient():null;
  const {dir}=await setupLoop({root,spec,photo,instrument:await toolchain(spec.medium),painter:client?{model:{provider:client.provider,id:client.model}}:null});
  console.log('LOOP',dir);
  if(!client){console.log('setup ok: no model calls. Run it with --resume',dir);}
  else{
   try{
    const report=await runLoop({dir,produce:async({prompt,images})=>Buffer.from((await client.complete(prompt,images,{maxTokens:10000})).text),onStage:s=>console.log('stage',s.stage,'attempt',s.attempt,'changed',(s.changedFraction*100).toFixed(2)+'%')});
    console.log(JSON.stringify({ok:true,dir,requests:report.requests,final:report.final},null,2));
   }finally{await client.close();}
  }
 }else if(flag==='--resume'){
  const client=await modelClient();
  try{const report=await runLoop({dir:target,produce:async({prompt,images})=>Buffer.from((await client.complete(prompt,images,{maxTokens:10000})).text),onStage:s=>console.log('stage',s.stage,'attempt',s.attempt,'changed',(s.changedFraction*100).toFixed(2)+'%')});
   console.log(JSON.stringify({ok:true,dir:target,requests:report.requests,final:report.final},null,2));
  }finally{await client.close();}
 }else{
  console.log(`usage:
  node medium/loop.mjs --list                               offline: every loop with its measured outcome
  node medium/loop.mjs --plan   <spec.json|ink-wash|oils>   offline: print every prompt, no calls
                                                            oils also reads --engine-guide (default: local easel guide)
  node medium/loop.mjs --setup  <spec.json|preset> --photo <jpg>  offline: create the pinned run directory
  node medium/loop.mjs --verify <loop-dir>                  offline: re-check artifacts and pixels
  node medium/loop.mjs --report <loop-dir>                  offline: print the verified report
  node medium/loop.mjs --run    <spec.json|preset> --photo <jpg>  spend calls: set up, paint, verify
  node medium/loop.mjs --resume <loop-dir>                  spend calls: continue an interrupted loop`);
  process.exitCode=2;
 }
 }catch(e){console.error(JSON.stringify({ok:false,error:e.message}));process.exitCode=1;}
}
