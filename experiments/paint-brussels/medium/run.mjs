import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import path from 'node:path';import {fileURLToPath} from 'node:url';import {randomUUID} from 'node:crypto';
import {modelClient} from '../pool/model-client.mjs';import {validatePool} from '../pool/contract.mjs';
import {renderMedium,cumulative,parseChunk,hash,OIL_COMMIT} from './render.mjs';
import {PAINT_COMMON,INK_GUIDE,OIL_MEDIUM,STAGE_DIRECTIVES,oilGuidePrompt} from './prompts.mjs';
const base=fileURLToPath(new URL('../../../local/paint-brussels/',import.meta.url)),pools=path.join(base,'pools');
const source=JSON.parse(await readFile(new URL('../pool/plan.json',import.meta.url))).subjects.find(s=>s.id==='ackermans');
const photo=await readFile(path.join(base,'batch/detail-references',source.id+'.jpg'));if(hash(photo)!==source.sha256)throw Error('Reference bytes changed');
const id=`pool-${Date.now()}-${randomUUID().slice(0,8)}`,dir=path.join(pools,id),instrument=path.join(dir,'instrument');
await mkdir(instrument,{recursive:true});await mkdir(path.join(dir,'sources'));await mkdir(path.join(dir,'candidates'));
await writeFile(path.join(dir,'sources',source.id+'.jpg'),photo,{flag:'wx'});
for(const [from,to]of [[new URL('../vendor/brush.js',import.meta.url),'brush.js'],[new URL('./brush-container.mjs',import.meta.url),'brush-container.mjs'],[new URL('./render.mjs',import.meta.url),'medium-render.mjs'],[path.join(base,'medium-runtime/easel'),'easel']])await copyFile(from,path.join(instrument,to));
const oilGuide=await readFile(path.join(base,'medium-runtime/claude-paint/notes/easel_guide.md'),'utf8');
await writeFile(path.join(instrument,'easel_guide.md'),oilGuide,{flag:'wx'});
const styles=[{id:'ink-wash',name:'Ink and wash · p5.brush',voice:['Selective architectural ink; translucent colour, breathing paper and decisive washes.'],versions:[]},{id:'oils',name:'Oils · claude-paint',voice:['Mass, light and material through loaded brushes and mixed pigments; not a texture overlay.'],versions:[]}];
const state={version:1,id,status:'draft',reviewMode:'shortlist',pairingVersion:2,createdAt:new Date().toISOString(),sources:[source],candidates:[],requests:0,requestBudget:8,experiment:{study:'painting-medium-loop-v1',showPersonaNames:true,styles,expectedRenders:6,operatorCount:2,referenceCount:0,geometryPolicy:'photo-to-canvas',sourcePolicy:'familiar photograph; not held-out',oilCommit:OIL_COMMIT,stages:['masses','structure','selective finish'],noTraining:true},instrumentFiles:{}};
for(const f of ['brush.js','brush-container.mjs','medium-render.mjs','easel','easel_guide.md'])state.instrumentFiles[f]=hash(await readFile(path.join(instrument,f)));
const save=()=>writeFile(path.join(dir,'draft.json'),JSON.stringify(state,null,2)+'\n');await save();console.log('MEDIUM POOL',id);
const client=await modelClient();state.model={provider:client.provider,id:client.model};await save();
const common=PAINT_COMMON;
const ink=INK_GUIDE;
try{
 for(const medium of ['ink-wash','oils']){
  const chunks=[],notes=[];let last=null,repairs=0;
  for(let stage=0;stage<3;stage++){
   const target=path.join(dir,'candidates',`${source.id}-${medium}-${stage}`,'r0');await mkdir(target,{recursive:true});
   let error=null,accepted=false;
   for(let attempt=0;attempt<2&&!accepted;attempt++){
    if(attempt&&repairs++>=1)throw Error('Per-medium repair budget exhausted');
    if(state.requests>=state.requestBudget)throw Error('Request budget exhausted');
    const prompt=`${common}\n\n${medium==='ink-wash'?ink:oilGuidePrompt(oilGuide)}\n\nSTAGE ${stage+1}/3: ${STAGE_DIRECTIVES[stage]}\nEarlier accepted code (do not repeat):\n${chunks.join('\n')}\nEarlier observations: ${JSON.stringify(notes)}\n${last?'IMAGE 1 is the photograph; IMAGE 2 is your ACTUAL current canvas.':'IMAGE 1 is the photograph. The canvas is still blank.'}${error?'\nPrevious attempted chunk FAILED and was NOT kept. Repair that chunk, preserving earlier accepted stages. Actual error: '+error:''}`;
    await writeFile(path.join(target,`prompt-${attempt}.txt`),prompt,{flag:'wx'});state.requests++;await save();
    const response=await client.complete(prompt,[{bytes:photo,mimeType:'image/jpeg'},...(last?[{bytes:last,mimeType:'image/png'}]:[])],{maxTokens:10000});
    await writeFile(path.join(target,`response-${attempt}.json`),JSON.stringify(response,null,2),{flag:'wx'});
    try{
     const parsed=parseChunk(response.text),program=cumulative(medium,[...chunks,parsed.code]);await writeFile(path.join(target,`attempt-${attempt}.txt`),program,{flag:'wx'});
     const result=await renderMedium(medium,program,{instrumentDir:instrument});
     await writeFile(path.join(target,medium==='oils'?'program.lua':'program.js'),program,{flag:'wx'});await writeFile(path.join(target,'render.png'),result.png,{flag:'wx'});await writeFile(path.join(target,'stage.json'),JSON.stringify({...parsed,metadata:result.metadata,visualFeedback:!!last,attempt},null,2),{flag:'wx'});
     chunks.push(parsed.code);notes.push({observation:parsed.observation,plan:parsed.plan});last=result.png;
     state.candidates.push({id:`${source.id}-${medium}-${stage}`,sourceId:source.id,status:'ready',revision:0,title:`${styles.find(s=>s.id===medium).name} · stage ${stage+1}`,styleId:medium,variant:stage,renderKind:'medium-program-v1',medium,programSha256:hash(program),renderSha256:hash(last),operatorSha256:state.instrumentFiles['medium-render.mjs'],visualFeedback:stage>0,previousRenderSha256:stage?state.candidates.filter(c=>c.medium===medium).at(-1).renderSha256:null});await save();console.log(medium,'stage',stage+1,'ready');accepted=true;
    }catch(e){error=(e.stderr??e.message).slice(-3000);await writeFile(path.join(target,`failure-${attempt}.txt`),error,{flag:'wx'});console.error(medium,stage+1,error);}
   }
   if(!accepted)throw Error('Stage failed; preserved incomplete experiment, not activated');
  }
 }
 state.status='complete';validatePool(state);await writeFile(path.join(dir,'manifest.json'),JSON.stringify(state,null,2)+'\n',{flag:'wx'});await writeFile(path.join(base,'medium-runtime/latest.json'),JSON.stringify({id})+'\n');console.log('COMPLETE',id,'not activated');
}finally{await client.close();}
