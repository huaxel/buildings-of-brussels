import test from 'node:test';
import {execFile,spawn} from 'node:child_process';
import {once} from 'node:events';
import {promisify} from 'node:util';import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile,cp,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync,crc32} from 'node:zlib';
import {setupLoop,runLoop,verifyLoop,buildPrompt,validateSpec,decodePng,pixelEvidence,MAX_ATTEMPTS} from './medium/loop.mjs';
import {cumulative,hash} from './medium/render.mjs';

const TEST_CWD=fileURLToPath(new URL('.',import.meta.url));
const JPEG=Buffer.concat([Buffer.from([255,216,255,224]),Buffer.alloc(64,7),Buffer.from([255,217])]);
const INSTRUMENT={'brush.js':Buffer.from('// pinned brush engine fixture\n'),'brush-container.mjs':Buffer.from('// pinned container fixture\n')};
const setup=(root,over={})=>setupLoop({root,spec:spec(over),photo:JPEG,instrument:INSTRUMENT});
const chunk=(type,body)=>{const head=Buffer.alloc(8);head.writeUInt32BE(body.length,0);head.write(type,4,'latin1');const crc=Buffer.alloc(4);crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type,'latin1'),body]))>>>0,0);return Buffer.concat([head,body,crc]);};
function encodePng(width,height,pixels,channels=3){
 const stride=width*channels,raw=Buffer.alloc((stride+1)*height);
 for(let y=0;y<height;y++){raw[y*(stride+1)]=0;pixels.copy(raw,y*(stride+1)+1,y*stride,(y+1)*stride);}
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width,0);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=channels===4?6:2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
// A 600px canvas whose painted area grows per stage, so each stage visibly advances.
function canvas(stage,blank=false){
 const px=Buffer.alloc(600*600*3);
 for(let y=0;y<600;y++)for(let x=0;x<600;x++){const i=(y*600+x)*3,band=Math.floor(y/75);px[i]=(blank?90:x*120/600+band*10);px[i+1]=(blank?90:y*120/600);px[i+2]=(blank?90:60+band*20);}
 if(!blank)for(let s=1;s<=stage;s++)for(let y=s*60;y<Math.min(600,s*60+40);y++)for(let x=0;x<600;x++){const i=(y*600+x)*3;px[i]=(s*37)%256;px[i+1]=(200-s*11)%256;px[i+2]=40+s*20;}
 return encodePng(600,600,px);
}
const renderer=blank=>async(_medium,program)=>{
 const stage=(program.match(/^\/\/ Stage \d+$/gm)??[]).length;
 if(!stage)throw Error('program has no stages');
 return {png:canvas(stage,blank),metadata:{programSha256:hash(program)}};
};
const reply=code=>JSON.stringify({observation:'The actual canvas shows the frontage partly built.',plan:'Add the next decisive marks only.',code});
const producer=(codes,{failFirst=false}={})=>async({stage,attempt})=>{
 if(failFirst&&stage===1&&attempt===1)return Buffer.from('not json at all');
 return Buffer.from(codes[stage-1]??`b.line(1,1,2,2)`);
};
const spec=over=>({subject:{id:'ackermans'},medium:'ink-wash',stages:3,brief:'Paint the actual Ets. Ackermans warehouse from the photograph.',
 guide:'The medium is standalone p5.brush. Global b is the engine. Return ONLY JSON {observation,plan,code}.',
 directives:['Broad masses and silhouette.','Facade rhythm and depth.','Only the corrections that matter.'],
 minChangedFraction:0.01,requestsBudget:4,painter:{id:'quiet-ink',voice:'Selective architectural ink with breathing paper.'},...over});
const tmp=async()=>mkdtemp(path.join(tmpdir(),'painter-loop-test-'));
async function goodLoop(over,loopOver){
 const root=await tmp();const {dir}=await setup(root,over);
 const codes=[reply('b.line(1,1,2,2)'),reply('b.line(3,3,4,4)'),reply('b.line(5,5,6,6)')];
 await runLoop({dir,produce:producer(codes),render:renderer(false)});
 return {root,dir};
}

test('a loop accepts only complete, additive, visibly advancing stages',async()=>{
 const {root,dir}=await goodLoop();
 try{
  const report=await verifyLoop(dir);
  assert.equal(report.stages.length,3);assert.equal(report.requests,3);
  assert.equal(report.stages[0].changedFraction,0);
  for(const later of report.stages.slice(1))assert.ok(later.changedFraction>=0.01,`stage changed ${later.changedFraction}`);
  assert.match(report.final.renderSha256,/^[a-f0-9]{64}$/);
  assert.equal(hash(await readFile(path.join(dir,'sources','ackermans.jpg'))),JSON.parse(await readFile(path.join(dir,'loop.json'))).subject.sha256);
  const stored=JSON.parse(await readFile(path.join(dir,'report.json')));
  assert.deepEqual(stored,report);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('verification rejects tampering, non-additive paint, stalled or blank stages',async()=>{
 const {root,dir}=await goodLoop();
 const cases={
  'photograph swapped':async d=>writeFile(path.join(d,'sources','ackermans.jpg'),Buffer.concat([JPEG,Buffer.from([0])])),
  'render edited':async d=>writeFile(path.join(d,'stages/s02/attempt-1/render.png'),canvas(2).fill(1,40,60)),
  'stage 2 redraws instead of adding':async d=>{
   const code=JSON.parse(await readFile(path.join(d,'stages/s02/attempt-1/response.json'),'utf8')).code;
   const program=cumulative('ink-wash',[code]);
   await writeFile(path.join(d,'stages/s02/attempt-1/program.txt'),program);
   const rec=JSON.parse(await readFile(path.join(d,'stages/s02/attempt-1/attempt.json')));
   await writeFile(path.join(d,'stages/s02/attempt-1/attempt.json'),JSON.stringify({...rec,programSha256:hash(program)}));
  },
  'stage stalls with an identical canvas':async d=>{
   const first=await readFile(path.join(d,'stages/s01/attempt-1/render.png'));
   await writeFile(path.join(d,'stages/s02/attempt-1/render.png'),first);
   const rec=JSON.parse(await readFile(path.join(d,'stages/s02/attempt-1/attempt.json')));
   await writeFile(path.join(d,'stages/s02/attempt-1/attempt.json'),JSON.stringify({...rec,renderSha256:hash(first)}));
  },
  'blank canvas accepted':async d=>{
   const blank=canvas(2,true);
   await writeFile(path.join(d,'stages/s03/attempt-1/render.png'),blank);
   const rec=JSON.parse(await readFile(path.join(d,'stages/s03/attempt-1/attempt.json')));
   await writeFile(path.join(d,'stages/s03/attempt-1/attempt.json'),JSON.stringify({...rec,renderSha256:hash(blank)}));
  },
  'response no longer matches its record':async d=>{
   await writeFile(path.join(d,'stages/s02/attempt-1/response.json'),reply('b.line(9,9,9,9)'));
  },
  'feedback chain broken':async d=>{
   const rec=JSON.parse(await readFile(path.join(d,'stages/s03/attempt-1/attempt.json')));
   await writeFile(path.join(d,'stages/s03/attempt-1/attempt.json'),JSON.stringify({...rec,previousRenderSha256:hash('other')}));
  },
  'stray artifact':async d=>writeFile(path.join(d,'stages/s02/attempt-1/notes.md'),'unsupported'),
  'recorded metrics inflated':async d=>{
   const f=path.join(d,'stages/s02/attempt-1/attempt.json'),rec=JSON.parse(await readFile(f));
   await writeFile(f,JSON.stringify({...rec,metrics:{...rec.metrics,changedFraction:0.9}}));
  },
  'recorded coverage inflated':async d=>{
   const f=path.join(d,'stages/s02/attempt-1/attempt.json'),rec=JSON.parse(await readFile(f));
   await writeFile(f,JSON.stringify({...rec,metrics:{...rec.metrics,coverage:0.99}}));
  },
  'pinned instrument edited':async d=>writeFile(path.join(d,'instrument','brush.js'),'// a different engine'),
  'unpinned instrument added':async d=>writeFile(path.join(d,'instrument','extra.js'),'// surprise'),
  'stage directory missing':async d=>rm(path.join(d,'stages/s03'),{recursive:true,force:true}),
  'guide rewritten after the fact':async d=>writeFile(path.join(d,'guide.txt'),'a different medium guide'),
  'policy weakened':async d=>{const p=path.join(d,'loop.json'),l=JSON.parse(await readFile(p));await writeFile(p,JSON.stringify({...l,policy:{...l.policy,training:true}}));},
  'stored report rewritten':async d=>{const p=path.join(d,'report.json'),r=JSON.parse(await readFile(p));await writeFile(p,JSON.stringify({...r,requests:1}));},
 };
 for(const [name,mutate] of Object.entries(cases)){
  const copy=path.join(root,'case-'+name.replace(/\W+/g,'-'));await cp(dir,copy,{recursive:true});
  await mutate(copy);
  await assert.rejects(()=>verifyLoop(copy),undefined,`verifyLoop accepted: ${name}`);
 }
 await rm(root,{recursive:true,force:true});
});

test('a rejected attempt is preserved but never counted as paint',async()=>{
 const root=await tmp();const {dir}=await setup(root);
 try{
  const codes=[reply('b.line(1,1,2,2)'),reply('b.line(3,3,4,4)'),reply('b.line(5,5,6,6)')];
  await runLoop({dir,produce:producer(codes,{failFirst:true}),render:renderer(false)});
  const rejected=JSON.parse(await readFile(path.join(dir,'stages/s01/attempt-1/attempt.json')));
  assert.equal(rejected.accepted,false);assert.match(rejected.error,/json/i);
  assert.equal(rejected.programSha256,undefined);
  const png=await readFile(path.join(dir,'stages/s01/attempt-2/render.png'));
  const prompt=await readFile(path.join(dir,'stages/s01/attempt-2/prompt.txt'),'utf8');
  assert.match(prompt,/Previous attempted chunk FAILED/);
  assert.match(prompt,/STAGE 1\/3/);
  const report=await verifyLoop(dir);
  assert.equal(report.requests,4);assert.equal(report.stages[0].attempt,2);assert.equal(report.stages[0].renderSha256,hash(png));
  const copy=path.join(root,'without-the-failure');await cp(dir,copy,{recursive:true});
  await rm(path.join(copy,'stages/s01/attempt-1'),{recursive:true,force:true});
  await assert.rejects(()=>verifyLoop(copy),/deleted failures/,'a dropped failure must not verify');
 }finally{await rm(root,{recursive:true,force:true});}
});

test('a painter that never advances the canvas stops the loop inside its budget',async()=>{
 const root=await tmp();const {dir}=await setup(root,{stages:2,requestsBudget:2,directives:['Masses.','Finish.']});
 try{
  const codes=[reply('b.line(1,1,2,2)'),reply('b.line(3,3,4,4)')];
  await assert.rejects(()=>runLoop({dir,produce:producer(codes),render:renderer(true)}),/exhausted its repair budget|blank/);
  const attempts=(await readFile(path.join(dir,'stages/s01/attempt-1/attempt.json'),'utf8'));
  assert.equal(JSON.parse(attempts).accepted,false);
  await assert.rejects(()=>verifyLoop(dir));
  const n=(await import('node:fs/promises')).readdir;
  assert.equal((await n(path.join(dir,'stages/s01'))).length,Math.min(MAX_ATTEMPTS,2));
 }finally{await rm(root,{recursive:true,force:true});}
});

test('resuming re-reads accepted paint instead of repeating paid stages',async()=>{
 const root=await tmp();const {dir}=await setup(root,{stages:2,requestsBudget:3,directives:['Masses.','Finish.']});
 try{
  const codes=[reply('b.line(1,1,2,2)'),reply('b.line(3,3,4,4)')];
  let calls=0;
  const counted=async args=>{calls++;return producer(codes)(args);};
  await runLoop({dir,produce:counted,render:renderer(false)});
  assert.equal(calls,2);
  await runLoop({dir,produce:counted,render:renderer(false)});
  assert.equal(calls,2,'a finished loop should not call the model again');
 }finally{await rm(root,{recursive:true,force:true});}
});

test('prompts are a pure function of the loop state, so drift is detectable',async()=>{
 const root=await tmp();const {dir,loop}=await setup(root);
 try{
  // The manifest pins the guide by hash; the prompt builder needs its text.
  const prompt=buildPrompt({...loop,guide:'MEDIUM GUIDE'},[],[],1,null);
  assert.match(prompt,/blank/);assert.match(prompt,/MEDIUM GUIDE/);assert.match(prompt,/STAGE 1\/3/);
  assert.throws(()=>buildPrompt(loop,[],[],1,null),/medium guide text/,'a prompt built without the guide is refused');
  const later=buildPrompt({...loop,guide:'MEDIUM GUIDE'},['b.line(1,1,2,2)'], [{observation:'o',plan:'p'}],1,null,{coverage:0.332,contrast:25.434294579665263,box:{x0:0,y0:0,x1:603,y1:610}});
  assert.match(later,/IMAGE 2 is your ACTUAL current canvas/);
  assert.match(later,/Earlier accepted code/);
  assert.match(later,/MEASURED CANVAS/);
  assert.match(later,/33\.2% of the sheet carries paint, 66\.8% is untouched paper/);
  assert.match(later,/paint currently lies within logical x 0\.\.603 and y 0\.\.610 of the 0\.\.1000 sheet/);
  assert.match(later,/luminance deviation 25\.4\/255/);
  assert.notEqual(hash(prompt),hash(later));
  const guarded={...loop,guide:'MEDIUM GUIDE'};
  assert.throws(()=>buildPrompt(guarded,['b.line(1,1,2,2)'],[{observation:'o',plan:'p'}],1,null,null),/measured canvas/);
  const surface={coverage:0.5,contrast:20,box:{x0:0,y0:0,x1:500,y1:500}};
  assert.equal(hash(buildPrompt(guarded,['x'],[],1,null,surface)),hash(buildPrompt(guarded,['x'],[],1,null,surface)),'same measurements give the same prompt');
  assert.ok(prompt.indexOf('MEDIUM GUIDE')<prompt.indexOf('STAGE 1'),'the guide precedes the stage instruction');
 }finally{await rm(root,{recursive:true,force:true});}
});

test('setup rejects specs that could hide unverified work',async()=>{
 for(const bad of [spec({medium:'watercolour'}),spec({stages:3,directives:['a','b']}),spec({requestsBudget:1}),spec({requestsBudget:99}),
  spec({minChangedFraction:1.5}),spec({brief:''}),spec({painter:{id:'Bad Id',voice:'x'}}),{...spec(),extra:1},
  spec({stages:0,directives:[]})])assert.throws(()=>validateSpec(bad));
 const root=await tmp();
 await assert.rejects(()=>setupLoop({root:path.join(root,'x'),spec:spec(),photo:Buffer.from('not a jpeg'),instrument:INSTRUMENT}));
 await assert.rejects(()=>setupLoop({root:path.join(root,'y'),spec:spec(),photo:JPEG,instrument:{'brush.js':INSTRUMENT['brush.js']}}),/Missing required instrument/);
 await assert.rejects(()=>setupLoop({root:path.join(root,'z'),spec:spec(),photo:JPEG,instrument:{...INSTRUMENT,'../escape':Buffer.from('x')}}),/Invalid instrument/);
 try{
  const {dir}=await setup(root);
  const loop=JSON.parse(await readFile(path.join(dir,'loop.json')));
  assert.equal(loop.policy.additiveStages,true);
  assert.equal(loop.subject.sha256,hash(JPEG));
 }
 finally{await rm(root,{recursive:true,force:true});}
});

test('pixel evidence measures real canvas change, not file bytes',async()=>{
 const a=canvas(1),b=canvas(2);
 const first=pixelEvidence(a);assert.equal(first.changedFraction,0);assert.ok(first.contrast>1,`contrast ${first.contrast}`);
 const second=pixelEvidence(b,decodePng(a));
 assert.ok(second.changedFraction>=0.01&&second.changedFraction<1,`changed ${second.changedFraction}`);
 assert.throws(()=>pixelEvidence(encodePng(100,100,Buffer.alloc(30000))));
 assert.throws(()=>pixelEvidence(Buffer.from('nope')));
 assert.ok(pixelEvidence(canvas(1,true)).contrast<1,'a flat canvas is blank');
});

test('the offline cli proves a run without spending a model call',async()=>{
 const root=await tmp(),specFile=path.join(root,'spec.json');
 await writeFile(specFile,JSON.stringify(spec()));
 const run=(...a)=>promisify(execFile)(process.execPath,['medium/loop.mjs',...a],{cwd:TEST_CWD,maxBuffer:8*1024*1024});
 try{
  const plan=await run('--plan',specFile);
  assert.match(plan.stdout,/--- stage 1\/3/);assert.match(plan.stdout,/--- stage 3\/3/);
  assert.match(plan.stdout,/plan ok: 3 stages, ink-wash, budget 4, no model calls/);
  const {dir}=await setup(root);
  const codes=[reply('b.line(1,1,2,2)'),reply('b.line(3,3,4,4)'),reply('b.line(5,5,6,6)')];
  await runLoop({dir,produce:producer(codes),render:renderer(false)});
  const verify=JSON.parse((await run('--verify',dir)).stdout);
  assert.deepEqual([verify.ok,verify.stages,verify.requests],[true,3,3]);
  await writeFile(path.join(dir,'stages/s02/attempt-1/render.png'),canvas(1));
  await assert.rejects(()=>run('--verify',dir));
 }finally{await rm(root,{recursive:true,force:true});}
});

test('the request budget stops a loop before it spends past its approval',async()=>{
 const root=await tmp();const {dir}=await setup(root,{stages:2,requestsBudget:2,directives:['Masses.','Finish.']});
 try{
  const codes=[reply('b.line(1,1,2,2)'),reply('b.line(3,3,4,4)')];
  await assert.rejects(()=>runLoop({dir,produce:producer(codes,{failFirst:true}),render:renderer(false)}),/budget of 2 is spent/);
  const first=JSON.parse(await readFile(path.join(dir,'stages/s01/attempt-1/attempt.json')));
  assert.equal(first.accepted,false);
  assert.equal(JSON.parse(await readFile(path.join(dir,'stages/s01/attempt-2/attempt.json'))).accepted,true);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('resuming counts spent attempts, so a crash cannot buy extra requests',async()=>{
 const root=await tmp();const {dir}=await setup(root,{stages:3,requestsBudget:4});
 const codes=[reply('b.line(1,1,2,2)'),reply('b.line(3,3,4,4)'),reply('b.line(5,5,6,6)')];
 try{
  let calls=0;
  const flaky=async args=>{
   calls++;
   if(calls===1)return Buffer.from('not json');
   if(calls===3)throw Error('transport dropped');
   return producer(codes)(args);
  };
  await assert.rejects(()=>runLoop({dir,produce:flaky,render:renderer(false)}),/no response/);
  const report=await runLoop({dir,produce:producer(codes),render:renderer(false)}).catch(e=>e.message);
  assert.match(String(report),/budget of 4 is spent/,'the third stage must need a new approval');
  const stage1=JSON.parse(await readFile(path.join(dir,'stages/s01/attempt-2/attempt.json')));
  assert.equal(stage1.accepted,true);
  assert.equal(JSON.parse(await readFile(path.join(dir,'stages/s02/attempt-2/attempt.json'))).accepted,true);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('the report states how much of the sheet carries paint without judging it',async()=>{
 const {root,dir}=await goodLoop();
 try{
  const report=await verifyLoop(dir);
  for(const stage of report.stages)assert.ok(stage.coverage>0.9,`coverage ${stage.coverage}`);
  assert.equal(typeof report.final.contrast,'number');
 }finally{await rm(root,{recursive:true,force:true});}
 // A sparse painter is recorded honestly and is not a verification failure: composition is the owner's call.
 const sparse=async(_medium,program)=>{
  const stage=(program.match(/^\/\/ Stage \d+$/gm)??[]).length;
  const px=Buffer.alloc(600*600*3,0);
  for(let y=0;y<600;y++)for(let x=0;x<600;x++){const i=(y*600+x)*3;px[i]=244;px[i+1]=239;px[i+2]=223;}
  for(let s=1;s<=stage;s++)for(let y=s*70;y<s*70+55;y++)for(let x=0;x<70;x++){const i=(y*600+x)*3;px[i]=(s*40)%256;px[i+1]=60;px[i+2]=90;}
  return {png:encodePng(600,600,px),metadata:{}};
 };
 const sparseRoot=await tmp();
 try{
  const {dir:sparseDir}=await setup(sparseRoot,{stages:2,requestsBudget:2,directives:['Masses.','Finish.']});
  await runLoop({dir:sparseDir,produce:producer([reply('b.line(1,1,2,2)'),reply('b.line(3,3,4,4)')]),render:sparse});
  const report=await verifyLoop(sparseDir);
  assert.ok(report.stages.every(s=>s.coverage<0.15),JSON.stringify(report.stages.map(s=>s.coverage)));
 }finally{await rm(sparseRoot,{recursive:true,force:true});}
});

test('the measured surface reports where paint actually lies, and verification derives it the same way',async()=>{
 const {root,dir}=await goodLoop();
 try{
  const {surfaceEvidence}=await import('./medium/loop.mjs');
  const surface=surfaceEvidence(canvas(2)),e=pixelEvidence(canvas(2));
  assert.equal(surface.coverage,e.coverage);assert.equal(surface.contrast,e.contrast);
  assert.equal(surface.box.x0,0);assert.ok(surface.box.x1>=990,`x1 ${surface.box.x1}`);
  assert.ok(surface.box.y0>=0&&surface.box.y1<=1000&&surface.box.y1>=990,JSON.stringify(surface.box));
  // Stage 2 was told the extent of stage 1's actual canvas, and verification rebuilt that same sentence.
  const prompt=await readFile(path.join(dir,'stages/s02/attempt-1/prompt.txt'),'utf8');
  const first=surfaceEvidence(await readFile(path.join(dir,'stages/s01/attempt-1/render.png')));
  assert.match(prompt,/MEASURED CANVAS/);
  assert.ok(prompt.includes(`logical x ${first.box.x0}..${first.box.x1} and y ${first.box.y0}..${first.box.y1}`),'stage 2 saw the measured extent');
  assert.equal(prompt.includes('undefined'),false);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('presets carry the corrections real runs forced, and the cli can list their outcomes',async()=>{
 const {PAINT_COMMON,INK_GUIDE,STAGE_DIRECTIVES,loopSpec}=await import('./medium/prompts.mjs');
 // The three prompt facts that each cost a real attempt, kept where a preset cannot lose them.
 assert.match(PAINT_COMMON,/never multiply by 0\.6/);
 assert.match(INK_GUIDE,/prefixed with b/);
 assert.match(INK_GUIDE,/cpencil/);
 assert.equal(STAGE_DIRECTIVES.length,3);
 const spec=loopSpec({medium:'ink-wash',stages:2});
 assert.equal(validateSpec(spec),spec);
 assert.equal(spec.directives.length,2);
 assert.throws(()=>loopSpec({medium:'watercolour'}));
 assert.throws(()=>loopSpec({medium:'ink-wash',stages:4}));
 assert.throws(()=>loopSpec({medium:'ink-wash',stages:0}));
 assert.throws(()=>loopSpec({medium:'oils'}),/engine guide/,'an oils preset cannot silently drop the engine guide');
 const oils=loopSpec({medium:'oils',stages:3,engineGuide:'# Easel engine guide\nbrush{width=40}'});
 assert.ok(oils.guide.includes('claude-paint')&&oils.guide.includes('Easel engine guide'));
 assert.equal(validateSpec(oils),oils);

 const root=await tmp(),run=(...a)=>promisify(execFile)(process.execPath,['medium/loop.mjs',...a],{cwd:TEST_CWD,maxBuffer:8*1024*1024});
 try{
  const plan=await run('--plan','ink-wash','--stages','2');
  assert.match(plan.stdout,/STAGE 1\/2/);assert.match(plan.stdout,/STAGE 2\/2/);
  assert.match(plan.stdout,/plan ok: 2 stages, ink-wash/);
  const empty=await run('--list','--root',root);
  assert.match(empty.stdout,/no loops under/);
  const {dir}=await setup(root,{stages:2,requestsBudget:2,directives:['Masses.','Finish.']});
  await runLoop({dir,produce:producer([reply('b.line(1,1,2,2)'),reply('b.line(3,3,4,4)')]),render:renderer(false)});
  const listed=await run('--list','--root',root);
  assert.match(listed.stdout,/ink-wash\s+2\s+2\s+2\s+\d+\.\d%/,'the finished loop is listed with its measured coverage');
  assert.match(listed.stdout,/loop-\d{13}-[a-f0-9]{8}/);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('an executable instrument keeps its mode, because a stripped bit breaks the oils engine',async()=>{
 const root=await tmp();
 try{
  const {dir}=await setupLoop({root,spec:spec(),photo:JPEG,instrument:{...INSTRUMENT,easel:{bytes:Buffer.from('#!/bin/sh\nexit 0\n'),mode:0o755}}});
  const {stat}=await import('node:fs/promises');
  assert.equal((await stat(path.join(dir,'instrument','easel'))).mode&0o777,0o755,'the engine stays executable');
  assert.equal((await stat(path.join(dir,'instrument','brush.js'))).mode&0o777,0o644,'plain data is not executable');
  await assert.rejects(()=>setupLoop({root:path.join(root,'b'),spec:spec(),photo:JPEG,instrument:{...INSTRUMENT,easel:{bytes:Buffer.from('x'),mode:0o7777}}}),/Invalid instrument mode/);
  await verifyLoop(dir).then(()=>{throw Error('an empty loop must not verify');},()=>{});
 }finally{await rm(root,{recursive:true,force:true});}
});

test('every historical prompt shape stays verifiable, so old loops never rot',async()=>{
 const {TEMPLATES,LATEST_TEMPLATE,buildWith,matchTemplate}=await import('./medium/prompt-templates.mjs');
 const loop={painter:{id:'p',voice:'v'},guide:'GUIDE',brief:'BRIEF',stages:2,directives:['one','two'],promptTemplate:LATEST_TEMPLATE};
 const state={guide:'GUIDE'};
 const surface={coverage:0.5,contrast:20,box:{x0:0,y0:0,x1:500,y1:500}};
 const stage1=buildWith(LATEST_TEMPLATE,{loop,chunks:[],notes:[],attempt:1,error:null,surface:null});
 assert.ok(stage1.indexOf('BRIEF')<stage1.indexOf('GUIDE'),'the task precedes a long engine guide');
 const stage2=buildWith(LATEST_TEMPLATE,{loop,chunks:['b.line(1,1,2,2)'],notes:[],attempt:1,error:null,surface});
 assert.match(stage2,/MEASURED CANVAS/);
 // Later stages distinguish the shapes; the match must rebuild the identical prompt, whatever version it picks.
 const later={chunks:['b.line(1,1,2,2)'],notes:[],attempt:1,error:null,surface};
 for(const version of Object.keys(TEMPLATES).map(Number)){
  const built=buildWith(version,{...later,loop});
  const found=matchTemplate({...loop,promptTemplate:undefined},{...later,...state},built);
  assert.equal(buildWith(found.version,{...later,loop:{...loop,guide:found.guide}}),built,`v${version} is recognised`);
 }
 assert.equal(matchTemplate({...loop,promptTemplate:undefined},{...later,...state},buildWith(1,{...later,loop})).version,1,'a prompt without the measurement is v1');
 assert.equal(matchTemplate({...loop,promptTemplate:undefined},{...later,...state},buildWith(4,{...later,loop})).version,4,'the task-first shape is v4');
 // A loop that pins its template refuses a prompt from another shape.
 const v1shape=buildWith(1,{loop,chunks:[],notes:[],attempt:1,error:null,surface:null});
 assert.throws(()=>matchTemplate({...loop,promptTemplate:4},{chunks:[],notes:[],attempt:1,error:null,surface:null},v1shape),/pinned template/);
 assert.throws(()=>matchTemplate({...loop,promptTemplate:undefined},{chunks:[],notes:[],attempt:1,error:null,surface:null},'a prompt from nowhere'),/any recorded template/);
 assert.throws(()=>buildWith(99,{loop,chunks:[],notes:[],attempt:1}));
 // Later stages cannot be built without a measurement, in any version.
 assert.throws(()=>buildWith(1,{loop,chunks:['x'],notes:[],attempt:1,error:null,surface:null}),/measured canvas/);
});

test('PNG inflation is capped before scanline validation and forged dimensions are rejected',()=>{
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(600);hdr.writeUInt32BE(600,4);hdr[8]=8;hdr[9]=2;
 const bomb=Buffer.concat([PNG_SIGNATURE(),chunk('IHDR',hdr),chunk('IDAT',deflateSync(Buffer.alloc(2_000_000))),chunk('IEND',Buffer.alloc(0))]);
 assert.ok(bomb.length<4000000);
 assert.throws(()=>decodePng(bomb),e=>e.code==='ERR_BUFFER_TOO_LARGE','inflation must stop at the exact 600px scanline budget');
 hdr.writeUInt32BE(0xffffffff,0);
 const forged=Buffer.concat([PNG_SIGNATURE(),chunk('IHDR',hdr),chunk('IDAT',deflateSync(Buffer.alloc(1))),chunk('IEND',Buffer.alloc(0))]);
 assert.throws(()=>decodePng(forged),/600x600/);
});
function PNG_SIGNATURE(){return Buffer.from([137,80,78,71,13,10,26,10]);}

test('stage limits reject impossible custom specs before any request',async()=>{
 const root=await tmp();
 try{
  for(const stages of [4,5,6]){
   const s=spec({stages,requestsBudget:stages,directives:Array(stages).fill('Paint')});
   assert.throws(()=>validateSpec(s),/stages out of range/);
   await assert.rejects(()=>setupLoop({root,spec:s,photo:JPEG,instrument:INSTRUMENT}),/stages out of range/);
  }
 }finally{await rm(root,{recursive:true,force:true});}
});

test('a transport failure resumes and verifies without losing or refunding the failed request',async()=>{
 const root=await tmp();
 try{
  const {dir}=await setup(root,{stages:1,requestsBudget:2,directives:['Paint']});
  await assert.rejects(()=>runLoop({dir,produce:async()=>{throw Error('transport dropped');},render:renderer(false)}),/no response/);
  assert.equal((await readFile(path.join(dir,'stages/s01/attempt-1/response.json'))).length,0);
  const report=await runLoop({dir,produce:producer([reply('b.line(1,1,2,2)')]),render:renderer(false)});
  assert.equal(report.requests,2);assert.equal(report.stages[0].attempt,2);
  assert.deepEqual(await verifyLoop(dir),report);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('interrupted initialization, production and rendering preserve partial bytes and count as spent',async()=>{
 for(const point of ['directory','prompt','pending','response','render']){
  const root=await tmp();
  try{
   const s=spec({stages:1,requestsBudget:2,directives:['Paint']}),{dir,loop}=await setup(root,s);
   const folder=path.join(dir,'stages/s01/attempt-1');await mkdir(folder,{recursive:true});
   const prompt=buildPrompt({...loop,guide:s.guide},[],[],1,null),code=reply('b.line(9,9,8,8)');
   if(point!=='directory')await writeFile(path.join(folder,'prompt.txt'),prompt);
   if(['pending','response','render'].includes(point))await writeFile(path.join(folder,'attempt.json'),JSON.stringify({stage:1,attempt:1,accepted:false,pending:true,contextError:null,promptSha256:hash(prompt)}));
   if(['response','render'].includes(point))await writeFile(path.join(folder,'response.json'),code);
   if(point==='render'){
    await writeFile(path.join(folder,'program.txt'),'partial program');
    await writeFile(path.join(folder,'render.png'),Buffer.from('partial PNG'));
    await writeFile(path.join(folder,'.attempt-00000000-0000-0000-0000-000000000000.tmp'),'partial record');
   }
   let calls=0;
   const report=await runLoop({dir,produce:async()=>{calls++;return Buffer.from(code);},render:renderer(false)});
   assert.equal(calls,1,point);assert.equal(report.requests,2,point);
   assert.equal(JSON.parse(await readFile(path.join(folder,'attempt.json'))).interrupted,true);
   if(['response','render'].includes(point))assert.equal(await readFile(path.join(folder,'response.json'),'utf8'),code);
   if(point==='render'){
    assert.equal(await readFile(path.join(folder,'program.txt'),'utf8'),'partial program');
    await writeFile(path.join(folder,'render.png'),'changed partial PNG');
    await assert.rejects(()=>verifyLoop(dir),/Interrupted attempt artifacts changed/);
   }else assert.deepEqual(await verifyLoop(dir),report);
  }finally{await rm(root,{recursive:true,force:true});}
 }
});

test('an interrupted request cannot be refunded past the approved total',async()=>{
 const root=await tmp();
 try{
  const {dir}=await setup(root,{stages:1,requestsBudget:1,directives:['Paint']});
  await mkdir(path.join(dir,'stages/s01/attempt-1'),{recursive:true});
  let calls=0;
  await assert.rejects(()=>runLoop({dir,produce:async()=>{calls++;return Buffer.from(reply('b.line(1,1,2,2)'));},render:renderer(false)}),/budget of 1 is spent/);
  assert.equal(calls,0);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('a truncated legacy prompt is preserved byte-for-byte while recovery records a spent rejection',async()=>{
 const root=await tmp();
 try{
  const {dir}=await setup(root,{stages:1,requestsBudget:2,directives:['Paint']});
  const folder=path.join(dir,'stages/s01/attempt-1');await mkdir(folder,{recursive:true});
  const partial=Buffer.from([0x53,0x54,0x41,0x47,0x45,0xe2,0x80]); // Include a truncated UTF-8 sequence.
  await writeFile(path.join(folder,'prompt.txt'),partial);
  const report=await runLoop({dir,produce:producer([reply('b.line(1,1,2,2)')]),render:renderer(false)});
  assert.equal(report.requests,2);assert.deepEqual(await readFile(path.join(folder,'interrupted-prompt.txt')),partial);
  assert.deepEqual(await verifyLoop(dir),report);
  await writeFile(path.join(folder,'interrupted-prompt.txt'),'changed');
  await assert.rejects(()=>verifyLoop(dir),/Interrupted attempt artifacts changed/);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('resume regenerates a truncated derived report without repeating accepted work',async()=>{
 const {root,dir}=await goodLoop();
 try{
  await writeFile(path.join(dir,'report.json'),'{"version":');
  await assert.rejects(()=>verifyLoop(dir));
  let calls=0;
  const report=await runLoop({dir,produce:async()=>{calls++;throw Error('must not call');},render:renderer(false)});
  assert.equal(calls,0);assert.equal(report.requests,3);
  assert.deepEqual(JSON.parse(await readFile(path.join(dir,'report.json'))),report);
  assert.deepEqual(await verifyLoop(dir),report);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('SIGKILL during a producer or renderer resumes as a spent interruption',async()=>{
 for(const phase of ['producer','renderer']){
  const root=await tmp();let child;
  try{
   const {dir}=await setup(root,{stages:1,requestsBudget:2,directives:['Paint']});
   const moduleUrl=new URL('./medium/loop.mjs',import.meta.url).href;
   const script=`import {runLoop} from ${JSON.stringify(moduleUrl)};
    setInterval(()=>{},1000);
    const blocked=async()=>{process.stdout.write('BLOCKED\\n');await new Promise(()=>{});};
    await runLoop({dir:${JSON.stringify(dir)},produce:${phase==='producer'?'blocked':`async()=>Buffer.from(${JSON.stringify(reply('b.line(1,1,2,2)'))})`},render:blocked});`;
   child=spawn(process.execPath,['--input-type=module','-e',script],{stdio:['ignore','pipe','pipe']});
   const exited=once(child,'exit');let stderr='';child.stderr.on('data',b=>stderr+=b);
   await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('Child did not reach '+phase+': '+stderr)),10000);
    child.once('error',e=>{clearTimeout(timeout);reject(e);});
    child.once('exit',()=>{clearTimeout(timeout);reject(Error('Child exited early: '+stderr));});
    let output='';child.stdout.on('data',b=>{output+=b;if(output.includes('BLOCKED')){clearTimeout(timeout);resolve();}});
   });
   child.kill('SIGKILL');await exited;
   const report=await runLoop({dir,produce:producer([reply('b.line(3,3,4,4)')]),render:renderer(false)});
   assert.equal(report.requests,2,phase);assert.equal(report.stages[0].attempt,2,phase);
   assert.deepEqual(await verifyLoop(dir),report);
  }finally{if(child&&child.exitCode===null&&child.signalCode===null){child.kill('SIGKILL');await once(child,'exit');}await rm(root,{recursive:true,force:true});}
 }
});
