import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {validatePilotPlan,runPilot,exportPilot} from './medium/pilot.mjs';
import {hash} from './medium/render.mjs';
import {pairPlan,reference} from './pool/contract.mjs';
import {createReviewStore} from './pool/review-store.mjs';

const plan=()=>({version:1,subjects:Array.from({length:20},(_,i)=>({postId:String(160000000000+i),buildingId:'building-'+i,role:i<12?'development':'evaluation',reason:'Synthetic architectural diversity fixture',source:{kind:'workshop-cache',file:'source-'+i+'.jpg',sha256:hash('synthetic photograph '+(160000000000+i))}}))});
async function fixture(t) {
 const root=await mkdtemp(path.join(os.tmpdir(),'brussels-pilot-test-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const id='pool-1794519999999-aabbccdd',dir=path.join(root,'pools',id);
 for(const folder of ['sources','candidates','instrument','policy'])await mkdir(path.join(dir,folder),{recursive:true});
 const instrumentFiles={};
 for(const file of ['brush.js','brush-container.mjs','medium-render.mjs','pilot-materials.js','pilot-brief.txt']) {
  const bytes=file==='medium-render.mjs'?await readFile(new URL('./medium/render.mjs',import.meta.url)):Buffer.from('synthetic '+file);
  await writeFile(path.join(dir,'instrument',file),bytes);instrumentFiles[file]=hash(bytes);
 }
 const style=Buffer.from('synthetic style reference');await writeFile(path.join(dir,'policy/f-study.png'),style);
 const p=plan(),sources=[];
 for(const s of p.subjects) {
  const bytes=Buffer.from('synthetic photograph '+s.postId),id='s-'+s.postId;
  sources.push({id,title:s.buildingId,post:'https://buildingsofbrussels.tumblr.com/post/'+s.postId,sha256:hash(bytes),buildingId:s.buildingId,role:s.role});
  await writeFile(path.join(dir,'sources',id+'.jpg'),bytes);
 }
 const policy={sourcePlan:p,instrumentFiles,styleReferenceSha256:hash(style),conditions:[{id:'quiet-masses',direction:'quiet'},{id:'selective-detail',direction:'detail'}]};
 const policyBytes=JSON.stringify(policy);await writeFile(path.join(dir,'policy/frozen.json'),policyBytes);
 const state={version:1,id,status:'draft',pairingVersion:2,sources,candidates:[],requests:0,requestBudget:80,instrumentFiles,audit:[],experiment:{study:'gentle-architecture-pilot-v1',policySha256:hash(policyBytes)}};
 await writeFile(path.join(dir,'draft.json'),JSON.stringify(state));
 let calls=0;
 const client={model:'synthetic-model',provider:'synthetic',complete:async()=>({text:JSON.stringify({observation:'Synthetic observation',plan:'Synthetic plan',code:'var mark='+ ++calls+';'}),usage:{}})};
 const render=async(_medium,program)=>({png:Buffer.from('synthetic render '+program),metadata:{synthetic:true}});
 return {root,id,dir,client,render,calls:()=>calls};
}

test('pilot split is by 20 distinct buildings, not carousel frame or photograph count alone',()=>{
 assert.equal(validatePilotPlan(plan()).subjects.length,20);
 for(const change of [p=>p.subjects.pop(),p=>p.subjects[19].buildingId=p.subjects[0].buildingId,p=>p.subjects[18].postId=p.subjects[2].postId,p=>p.subjects[12].role='development',p=>p.subjects[0].postId='../private']) {
  const p=plan();change(p);assert.throws(()=>validatePilotPlan(p));
 }
});

test('pilot resumes without repeating requests, keeps failed revisions, and reuses exact paired review/export contracts',async t=>{
 const f=await fixture(t),render=async(m,p,o)=>{if(p.endsWith('var mark=2;'))throw Error('Synthetic failed revision');return f.render(m,p,o);};
 const partial=await runPilot({...f,render,limit:2,concurrency:1});assert.equal(partial.requests,4);assert.equal(partial.candidates.length,2);assert.equal(partial.candidates[0].revision,0);
 const finished=await runPilot({...f,render});assert.equal(f.calls(),80);assert.equal(finished.requests,80);assert.equal(finished.candidates.length,40);assert.equal(pairPlan(finished).length,20);
 await assert.rejects(runPilot({...f}),/immutable/);
 const pairs=pairPlan(finished),store=createReviewStore({root:path.join(f.root,'reviews'),poolRoot:path.join(f.root,'pools')});
 for(const index of [0,12]) {
  const pair=pairs[index],source=finished.sources.find(s=>s.id===pair.sourceId);
  const event={version:1,id:'synthetic-'+index,at:'2026-11-12T21:00:00Z',poolId:f.id,pairId:pair.id,sourceId:source.id,sourceSha256:source.sha256,a:reference(pair.a),b:reference(pair.b),preference:'a',fidelity:'b',note:'Synthetic critique, not a real human rating'};
  await store.append(event);
  if(index===0)await store.append({...event,id:'synthetic-edit',at:'2026-11-12T21:01:00Z',preference:'neither',fidelity:'unsure'});
 }
 const output=path.join(f.root,'export');assert.deepEqual(await exportPilot({...f,output}),{development:1,evaluation:1});
 const dev=JSON.parse(await readFile(path.join(output,'development.jsonl'),'utf8')),evaluation=JSON.parse(await readFile(path.join(output,'evaluation.jsonl'),'utf8'));
 assert.equal(dev.judgments.length,2);assert.equal(dev.judgments[0].event.preference,'a');assert.equal(dev.judgments[0].event.fidelity,'b');assert.equal(dev.judgments[1].event.preference,'neither');
 assert.equal(dev.trainingEligible,true);assert.equal(evaluation.trainingEligible,false);
 assert.ok(dev.trajectories.some(c=>c.revisions.some(r=>r.status==='failed')));
 assert.ok(dev.trajectories.some(c=>c.revisions.some(r=>r.feedbackOrigin==='model-self-critique')));
 await assert.rejects(exportPilot({...f,output}),/EEXIST/);
 const manifest=JSON.parse(await readFile(path.join(f.dir,'manifest.json'),'utf8'));manifest.sources[12].role='development';await writeFile(path.join(f.dir,'manifest.json'),JSON.stringify(manifest));
 await assert.rejects(exportPilot({...f,output:path.join(f.root,'leaky-export')}),/split changed/);
});

test('changed frozen photograph or policy fails before any model requests',async t=>{
 const f=await fixture(t);await writeFile(path.join(f.dir,'sources/s-160000000000.jpg'),'changed');
 await assert.rejects(runPilot({...f}),/photograph changed/);assert.equal(f.calls(),0);
 const other=await fixture(t);await writeFile(path.join(other.dir,'policy/frozen.json'),'{}');
 await assert.rejects(runPilot({...other}),/policy changed/);assert.equal(other.calls(),0);
});

test('an interrupted reserved request is not repeated or removed from the budget on resume',async t=>{
 const f=await fixture(t),draft=JSON.parse(await readFile(path.join(f.dir,'draft.json'),'utf8'));
 const candidateId='s-160000000000-quiet-masses';
 draft.requests=1;draft.audit.push({sequence:1,candidateId,revision:0,status:'requested'});
 await writeFile(path.join(f.dir,'draft.json'),JSON.stringify(draft));
 await mkdir(path.join(f.dir,'candidates',candidateId,'r0'),{recursive:true});
 const resumed=await runPilot({...f,limit:1,concurrency:1});
 assert.equal(f.calls(),1);assert.equal(resumed.requests,2);assert.equal(resumed.candidates[0].revision,1);
 const interrupted=JSON.parse(await readFile(path.join(f.dir,'candidates',candidateId,'r0/record.json'),'utf8'));
 assert.equal(interrupted.status,'failed');assert.match(interrupted.error,/Interrupted request/);
});
