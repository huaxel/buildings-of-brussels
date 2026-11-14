import {readFile,writeFile,mkdir,copyFile,rename,open,unlink,access} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {modelClient} from '../pool/model-client.mjs';
import {validatePool,pairPlan,POOL_ID,ID,HASH} from '../pool/contract.mjs';
import {createReviewStore} from '../pool/review-store.mjs';
import {renderMedium,parseChunk,hash} from './render.mjs';

const here=fileURLToPath(new URL('.',import.meta.url));
const local=fileURLToPath(new URL('../../../local/paint-brussels/',import.meta.url));
const readJSON=async file=>JSON.parse(await readFile(file,'utf8'));
const put=(file,value)=>writeFile(file,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});
const CONDITIONS=[{id:'quiet-masses',direction:'Give broad, quiet paint masses priority. Keep identifying architectural features, with restrained material accents.'},
 {id:'selective-detail',direction:'Within the same gentle handling, give a few source-specific material or ornament relationships more attention. Keep secondary surfaces quiet.'}];

export function validatePilotPlan(plan) {
 if(plan?.version!==1||!Array.isArray(plan.subjects)||plan.subjects.length!==20)throw Error('Pilot requires exactly 20 photographs');
 const posts=new Set(),buildings=new Set();
 for(const s of plan.subjects) {
  if(!/^\d{9,16}$/.test(s.postId)||posts.has(s.postId)||typeof s.buildingId!=='string'||!ID.test(s.buildingId)||buildings.has(s.buildingId)||!['development','evaluation'].includes(s.role)||typeof s.reason!=='string'||!s.reason.trim())throw Error('Each photograph needs a distinct building, post and explicit role');
  if(!s.source||!HASH.test(s.source.sha256)||!['workshop-cache','instagram-archive'].includes(s.source.kind)||typeof s.source.file!=='string'||!(s.source.kind==='workshop-cache'?/^[a-z0-9-]+\.jpg$/:/^(?:\d{6}\/)?\d{14,18}\.jpg$/).test(s.source.file))throw Error('Expected a pinned local JPEG source');
  posts.add(s.postId);buildings.add(s.buildingId);
 }
 if(plan.subjects.filter(s=>s.role==='development').length!==12||plan.subjects.filter(s=>s.role==='evaluation').length!==8)throw Error('Expected 12 development and 8 evaluation buildings');
 return plan;
}

export async function preparePilot({root=local,planFile=path.join(here,'pilot-plan.json'),archiveRoot=process.env.BRUSSELS_PHOTO_ARCHIVE??'/home/juan/datastore/three-ages/media/posts'}={}) {
 const plan=validatePilotPlan(await readJSON(planFile)),catalog=await readJSON(path.join(root,'archive/catalog.json'));
 const id=`pool-${Date.now()}-${randomUUID().slice(0,8)}`,dir=path.join(root,'pools',id);
 await mkdir(path.join(dir,'instrument'),{recursive:true});
 for(const folder of ['sources','candidates','policy'])await mkdir(path.join(dir,folder));
 const files=[['brush.js',new URL('../vendor/brush.js',import.meta.url)],['brush-container.mjs',path.join(here,'brush-container.mjs')],
  ['medium-render.mjs',path.join(here,'render.mjs')],['pilot-materials.js',path.join(here,'pilot-materials.js')],['pilot-brief.txt',path.join(here,'pilot-brief.txt')]];
 const instrumentFiles={};
 for(const [name,from] of files){await copyFile(from,path.join(dir,'instrument',name));instrumentFiles[name]=hash(await readFile(path.join(dir,'instrument',name)));}
 const study=path.join(root,'studies/mon-reve-f-gouache-2026-11-11'),style=await readFile(path.join(study,'soft-05.png'));
 if(hash(style)!=='c17766dcff050816d936d94491bf8f10730125531d3bdf70920e7a368b27fb78')throw Error('F working reference changed');
 await writeFile(path.join(dir,'policy/f-study.png'),style,{flag:'wx'});
 const sources=[];
 for(const selected of plan.subjects) {
  const item=catalog.items.find(s=>s.id===selected.postId);
  if(!item)throw Error('Photograph absent from owner catalog: '+selected.postId);
  const source={id:'s-'+item.id,title:item.title.slice(0,160),post:item.post,catalogImage:item.image,origin:selected.source,buildingId:selected.buildingId,role:selected.role,reason:selected.reason};
  const bytes=await readFile(path.join(selected.source.kind==='workshop-cache'?path.join(root,'batch/detail-references'):archiveRoot,selected.source.file));source.sha256=hash(bytes);
  if(source.sha256!==selected.source.sha256||bytes.length>10_000_000||bytes[0]!==255||bytes[1]!==216)throw Error('Pinned original JPEG changed: '+source.id);
  if(sources.some(s=>s.sha256===source.sha256))throw Error('Duplicate photograph bytes');
  await writeFile(path.join(dir,'sources',source.id+'.jpg'),bytes,{flag:'wx'});sources.push(source);
 }
 const policy={version:1,frozenAt:new Date().toISOString(),styleReferenceSha256:hash(style),instrumentFiles,
  conditions:CONDITIONS,feedbackOrigin:'Owner conversation about F; a provisional direction, not trained weights or per-image approval',
  evaluation:'Building-group withholding within this pilot. No human evaluation choices or notes enter generation. No claim of foundation-model novelty. Evaluation buildings are excluded from training exports.',
  sourcePlan:plan,noTraining:true};
 await put(path.join(dir,'policy/frozen.json'),policy);
 const state={version:1,id,status:'draft',pairingVersion:2,createdAt:new Date().toISOString(),sources,candidates:[],requests:0,requestBudget:80,instrumentFiles,
  experiment:{study:'gentle-architecture-pilot-v1',policySha256:hash(await readFile(path.join(dir,'policy/frozen.json'))),developmentBuildings:12,evaluationBuildings:8,noTraining:true,expectedRenders:40},audit:[]};
 await put(path.join(dir,'draft.json'),state);console.log('PREPARED',id,dir);return {id,dir};
}

export async function runPilot({id,root=local,client,render=renderMedium,limit=40,concurrency=2}={}) {
 if(!POOL_ID.test(id)||!Number.isInteger(limit)||limit<1||limit>40||![1,2].includes(concurrency))throw Error('Invalid pilot run limits');
 const dir=path.join(root,'pools',id),instrument=path.join(dir,'instrument');
 try{await access(path.join(dir,'manifest.json'));throw Error('Completed pools are immutable');}catch(e){if(e.code!=='ENOENT')throw e;}
 const lock=await open(path.join(dir,'run.lock'),'wx',0o600);await lock.writeFile(String(process.pid));
 let state,queue=Promise.resolve();
 const save=()=>{queue=queue.then(async()=>{await writeFile(path.join(dir,'draft.tmp'),JSON.stringify(state,null,2)+'\n');await rename(path.join(dir,'draft.tmp'),path.join(dir,'draft.json'));});return queue;};
 try {
  state=await readJSON(path.join(dir,'draft.json'));
  if(state.id!==id||state.experiment?.study!=='gentle-architecture-pilot-v1')throw Error('Not a painting pilot');
  const policyBytes=await readFile(path.join(dir,'policy/frozen.json'));
  if(hash(policyBytes)!==state.experiment.policySha256)throw Error('Frozen pilot policy changed');
  const policy=JSON.parse(policyBytes),plan=validatePilotPlan(policy.sourcePlan);
  if(state.sources.length!==20||state.sources.some(s=>!plan.subjects.some(p=>p.postId===s.id.slice(2)&&p.buildingId===s.buildingId&&p.role===s.role)))throw Error('Pilot split changed');
  for(const [file,sha]of Object.entries(policy.instrumentFiles))if(hash(await readFile(path.join(instrument,file)))!==sha||state.instrumentFiles[file]!==sha)throw Error('Frozen instrument changed');
  if(hash(await readFile(path.join(here,'render.mjs')))!==policy.instrumentFiles['medium-render.mjs'])throw Error('Renderer changed; start a fresh pilot');
  const style=await readFile(path.join(dir,'policy/f-study.png'));
  if(hash(style)!==policy.styleReferenceSha256)throw Error('Style reference changed');
  for(const s of state.sources)if(hash(await readFile(path.join(dir,'sources',s.id+'.jpg')))!==s.sha256)throw Error('Source photograph changed');
  if(state.model&&(state.model.id!==client.model||state.model.provider!==client.provider))throw Error('Resume requires the original model');
  state.model={id:client.model,provider:client.provider};await save();
  const brief=await readFile(path.join(instrument,'pilot-brief.txt'),'utf8'),materials=await readFile(path.join(instrument,'pilot-materials.js'),'utf8');
  const tasks=state.sources.flatMap(source=>policy.conditions.map(condition=>({source,condition,id:`${source.id}-${condition.id}`}))).slice(0,limit);
  async function candidate(task) {
   if(state.candidates.some(c=>c.id===task.id))return;
   const photo=await readFile(path.join(dir,'sources',task.source.id+'.jpg'));let previous=null,previousRecord=null;
   for(let revision=0;revision<2;revision++) {
    const target=path.join(dir,'candidates',task.id,'r'+revision);await mkdir(target,{recursive:true});
    const prior=state.audit.find(a=>a.candidateId===task.id&&a.revision===revision);
    if(prior) {
     let record;try{record=await readJSON(path.join(target,'record.json'));}catch(e){if(e.code!=='ENOENT')throw e;}
     if(record?.status==='ready') {
      const png=await readFile(path.join(target,'render.png')),program=await readFile(path.join(target,'program.js'),'utf8');
      if(hash(png)!==record.renderSha256||hash(program)!==record.programSha256)throw Error('Saved candidate changed');
      previous={png,program:program.slice(materials.length+1),revision};previousRecord=record;
     }else if(!record){await put(path.join(target,'record.json'),{status:'failed',revision,error:'Interrupted request; reserved budget retained and request not repeated',feedbackOrigin:'none'});}
     continue;
    }
    if(state.requests>=state.requestBudget)throw Error('Pilot request budget exhausted');
    const prompt=`${brief}\nSUBJECT: ${task.source.title}\nTREATMENT: ${task.condition.direction}\n${revision===0?'FIRST PAINTING. Image 1 is the target photograph; image 2 is the F handling reference.':previous?'VISUAL REVISION. Image 1 is the target photograph; image 2 is the F handling reference; image 3 is your actual previous painting. Inspect it, then fix the largest loss of identity or harsh, repeated mark-making. Return the complete painting code, not an additive patch. This is self-critique, not human approval.\nPrevious complete painting code:\n'+previous.program:'REPAIR: the first attempt failed. Return a complete painting from the photograph. Failure: '+(previousRecord?.error??'Interrupted attempt')}\nFrozen instrument API implementation (already installed; do not repeat):\n${materials}`;
    const audit={sequence:++state.requests,candidateId:task.id,sourceId:task.source.id,role:task.source.role,revision,policySha256:state.experiment.policySha256,promptSha256:hash(prompt),imageSha256:[task.source.sha256,policy.styleReferenceSha256,...(previous?[hash(previous.png)]:[])],status:'requested'};
    state.audit.push(audit);await writeFile(path.join(target,'prompt.txt'),prompt,{flag:'wx'});await save();
    console.log(task.id,'r'+revision,'request',audit.sequence+'/80');
    const record={revision,request:audit.sequence,feedbackOrigin:previous?'model-self-critique':revision?'execution-repair':'initial',previousRenderSha256:previous?hash(previous.png):null};
    try {
     const response=await client.complete(prompt,[{bytes:photo,mimeType:'image/jpeg'},{bytes:style,mimeType:'image/png'},...(previous?[{bytes:previous.png,mimeType:'image/png'}]:[])],{maxTokens:8500});
     await put(path.join(target,'response.json'),response);
     const parsed=parseChunk(response.text),program=materials+'\n'+parsed.code;
     await writeFile(path.join(target,'program.js'),program,{flag:'wx'});
     const result=await render('ink-wash',program,{instrumentDir:instrument});
     await writeFile(path.join(target,'render.png'),result.png,{flag:'wx'});
     Object.assign(record,{status:'ready',observation:parsed.observation,plan:parsed.plan,programSha256:hash(program),renderSha256:hash(result.png),render:result.metadata});
     previous={png:result.png,program:parsed.code,revision};previousRecord=record;
    }catch(error){Object.assign(record,{status:'failed',error:String(error.stderr??error.message).slice(-1800)});previousRecord=previousRecord??record;}
    await put(path.join(target,'record.json'),record);audit.status=record.status;await save();
   }
   if(previous) {
    const record=await readJSON(path.join(dir,'candidates',task.id,'r'+previous.revision,'record.json'));
    state.candidates.push({id:task.id,sourceId:task.source.id,status:'ready',revision:previous.revision,title:(task.source.title+' · '+task.condition.id).slice(0,120),styleId:task.condition.id,variant:0,renderKind:'medium-program-v1',medium:'ink-wash',programSha256:record.programSha256,renderSha256:record.renderSha256,operatorSha256:state.instrumentFiles['medium-render.mjs'],visualFeedback:record.feedbackOrigin==='model-self-critique',previousRenderSha256:record.previousRenderSha256});
   }else state.candidates.push({id:task.id,sourceId:task.source.id,status:'failed'});
   await save();console.log('FINISHED',task.id,previous?'ready':'failed');
  }
  let next=0,stopped=false;
  const results=await Promise.allSettled(Array.from({length:concurrency},async()=>{
   try{while(!stopped&&next<tasks.length)await candidate(tasks[next++]);}catch(error){stopped=true;throw error;}
  }));await queue;
  const failed=results.find(r=>r.status==='rejected');if(failed)throw failed.reason;
  if(state.candidates.length===40) {
   state.candidates.sort((a,b)=>a.id.localeCompare(b.id));state.status='complete';state.completedAt=new Date().toISOString();
   state.visualFeedbackCandidates=state.candidates.filter(c=>c.visualFeedback).length;validatePool(state);
   await put(path.join(dir,'manifest.json'),state);console.log('COMPLETE',id,pairPlan(state).length,'reviewable pairs; current round not replaced');
  }else console.log('PARTIAL',id,state.candidates.length,'/40 candidates; resume with run',id);
  return state;
 }finally{await queue.catch(()=>{});await lock.close();await unlink(path.join(dir,'run.lock'));}
}

export async function exportPilot({id,root=local,reviewRoot=path.join(root,'reviews'),output}={}) {
 if(!POOL_ID.test(id))throw Error('Invalid pool ID');
 const dir=path.join(root,'pools',id),pool=validatePool(await readJSON(path.join(dir,'manifest.json')));
 if(pool.experiment?.study!=='gentle-architecture-pilot-v1')throw Error('Not a painting pilot');
 const policyBytes=await readFile(path.join(dir,'policy/frozen.json'));
 if(hash(policyBytes)!==pool.experiment.policySha256)throw Error('Frozen pilot policy changed');
 const plan=validatePilotPlan(JSON.parse(policyBytes).sourcePlan);
 if(pool.sources.length!==20||pool.sources.some(s=>!plan.subjects.some(p=>p.postId===s.id.slice(2)&&p.buildingId===s.buildingId&&p.role===s.role)))throw Error('Pilot split changed');
 const receipts=await createReviewStore({root:reviewRoot,poolRoot:path.join(root,'pools')}).list(id);
 const rows={development:[],evaluation:[]};
 for(const pair of pairPlan(pool)) {
  const judgments=receipts.filter(r=>r.event.pairId===pair.id);if(!judgments.length)continue;
  const source=pool.sources.find(s=>s.id===pair.sourceId),trajectories=[];
  for(const c of [pair.a,pair.b]) {
   const revisions=[];
   for(let r=0;r<2;r++) {
    const folder=path.join(dir,'candidates',c.id,'r'+r),record=await readJSON(path.join(folder,'record.json'));
    if(record.status==='ready')for(const [file,key]of [['program.js','programSha256'],['render.png','renderSha256']])if(hash(await readFile(path.join(folder,file)))!==record[key])throw Error('Training artifact changed');
    revisions.push({folder:path.relative(dir,folder),...record});
   }
   trajectories.push({candidateId:c.id,activeRevision:c.revision,revisions});
  }
  rows[source.role].push({version:1,poolId:id,source,policySha256:pool.experiment.policySha256,trainingEligible:source.role==='development',trajectories,
   judgments:judgments.map(r=>({event:r.event,receiptSha256:r.sha256,receivedAt:r.receivedAt})),labelPolicy:'Explicit human taste and fidelity are separate; edits/ties/neither/pass retained; model self-critique is not owner feedback'});
 }
 await mkdir(output,{recursive:false});
 for(const role of ['development','evaluation'])await writeFile(path.join(output,role+'.jsonl'),rows[role].map(r=>JSON.stringify(r)+'\n').join(''),{flag:'wx',mode:0o600});
 await put(path.join(output,'summary.json'),{poolId:id,development:rows.development.length,evaluation:rows.evaluation.length,noTrainingPerformed:true});
 return {development:rows.development.length,evaluation:rows.evaluation.length};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const [command,arg,value]=process.argv.slice(2);
 if(command==='prepare'&&!arg)await preparePilot();
 else if(command==='run'&&POOL_ID.test(arg)) {
  const client=await modelClient();try{await runPilot({id:arg,client,limit:value===undefined?40:Number(value)});}finally{await client.close();}
 }else if(command==='export'&&POOL_ID.test(arg)&&value)console.log(await exportPilot({id:arg,output:path.resolve(value)}));
 else throw Error('Usage: pilot.mjs prepare | run POOL_ID [CANDIDATE_LIMIT] | export POOL_ID NEW_OUTPUT_DIRECTORY');
}
