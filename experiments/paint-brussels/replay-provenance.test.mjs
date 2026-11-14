import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {verifyTriptychPrograms,verifyRepairResponse} from './medium/replay-provenance.mjs';
import {cumulative,hash} from './medium/render.mjs';
import {compileRepair} from './medium/repair-commands.mjs';
const json=v=>JSON.stringify(v,null,2)+'\n';
async function put(dir,file,bytes){const target=path.join(dir,file);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,bytes);}
const stage=(id,n)=>({title:`${id} stage ${n}`,observation:'Actual canvas',plan:'Group masses',composition:{focalRelationship:'Human scale',geometryAnchors:['Roof','Door'],omissions:['Cars'],edgeHierarchy:'Selective',compositionReason:'Specific massing'},decisions:[{choice:'Reserve paper',expectedEffect:'Air',observedEffect:'Not yet observed'}],code:`var ${id}${n}=1;`});
async function triptych(dir){
 const pool={sources:[{id:'one'},{id:'two'},{id:'three'}],candidates:[],experiment:{requestAudit:[],workingNotebook:[]}};
 // Failed attempts are preserved but never mistaken for the successful painting.
 pool.experiment.requestAudit.push({sequence:1,kind:'paint',failure:'Bad code'});
 for(const s of pool.sources){const chunks=[],notes=[];for(let n=0;n<3;n++){
  const r=stage(s.id,n),response=json({text:json(r)}),sequence=pool.experiment.requestAudit.length+1,c={id:`${s.id}-${n}`,sourceId:s.id,variant:n,revision:0,title:r.title,composition:r.composition};
  chunks.push(r.code);const program=cumulative('ink-wash',chunks);c.programSha256=hash(program);pool.candidates.push(c);
  pool.experiment.requestAudit.push({sequence,kind:'paint',sourceId:s.id,stage:n,resultCandidateId:c.id,responseSha256:hash(response)});
  const request=`requests/${String(sequence).padStart(2,'0')}`,folder=`candidates/${c.id}/r0`;
  await put(dir,request+'/response.json',response);await put(dir,request+'/attempt.js',program);
  await put(dir,folder+'/program.js',program);const {code,...note}=r;notes.push(note);await put(dir,folder+'/stage.json',json({...note,metadata:{},request:sequence}));
 }const final=notes.at(-1);pool.experiment.workingNotebook.push({sourceId:s.id,title:final.title,composition:final.composition,decisions:notes.flatMap(n=>n.decisions),selfCritique:final.observation});}return pool;
}

test('triptych replay reconstructs every additive stage from its successful response',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'triptych-provenance-'));
 try{
  const pool=await triptych(dir);await verifyTriptychPrograms(pool,{dir});
  const audit=pool.experiment.requestAudit.find(a=>a.resultCandidateId==='one-0'),file=`requests/${String(audit.sequence).padStart(2,'0')}/response.json`,changed=json({text:json({...stage('one',0),code:'var substituted=2;'})});
  // Even a freshly hash-pinned, syntactically valid response must generate the saved program.
  await put(dir,file,changed);audit.responseSha256=hash(changed);
  await assert.rejects(()=>verifyTriptychPrograms(pool,{dir}),/program differs from actual model response/);
 }finally{await rm(dir,{recursive:true,force:true});}
});

test('triptych candidate composition and saved stage notebook must match the model',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'triptych-notebook-'));
 try{
  const pool=await triptych(dir),c=pool.candidates[0];
  c.composition={...c.composition,compositionReason:'An invented rationale'};
  await assert.rejects(()=>verifyTriptychPrograms(pool,{dir}),/candidate decisions differ/);
  c.composition=stage('one',0).composition;
  const notebook=structuredClone(pool.experiment.workingNotebook);
  pool.experiment.workingNotebook[0].selfCritique='Invented success claim';
  await assert.rejects(()=>verifyTriptychPrograms(pool,{dir}),/working notebook differs/);
  pool.experiment.workingNotebook=notebook;
  const file='candidates/one-0/r0/stage.json',note=JSON.parse(await readFile(path.join(dir,file)));note.plan='A substituted plan';await put(dir,file,json(note));
  await assert.rejects(()=>verifyTriptychPrograms(pool,{dir}),/stage notebook differs/);
 }finally{await rm(dir,{recursive:true,force:true});}
});

const commands=()=>({observation:'Curved entrance',diagnosis:'Earlier marks remain',plan:'Paint over the halo',strokes:[{pile:'warm',kind:'flat',width:12,load:.95,pressure:.85,stiffness:.75,bristles:24,points:[[310,646],[400,646]]}]});
const base='--@ engine 9\n--@ sketch\n--@ drain\n--@ full-palette-refuses\n--@ chunk 1\ncanvas{}\n--@ chunk 2\n-- second\n--@ chunk 3\n-- third\n';
async function repair(dir){
 const cmd=commands(),{observation,diagnosis,plan}=cmd,program=compileRepair(base,cmd),pool={candidates:[{id:'before',revision:0,styleId:'before-repair'},{id:'after',revision:0,styleId:'after-repair',commandsSha256:hash(json(cmd)),programSha256:hash(program)}],experiment:{acceptedAttempt:1,repairNotebook:{observation,diagnosis,plan}}};
 await put(dir,'attempts/1/response.json',json({text:json(cmd)}));
 for(const folder of ['attempts/1','candidates/after/r0']){await put(dir,folder+'/commands.json',json(cmd));await put(dir,folder+'/program.lua',program);}
 await put(dir,'candidates/before/r0/program.lua',base);return pool;
}
test('repair replay binds accepted raw response, normalized commands and notebook',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'repair-provenance-'));
 try{
  const pool=await repair(dir);await verifyRepairResponse(pool,{dir});
  pool.experiment.repairNotebook.plan='Not the returned plan';
  await assert.rejects(()=>verifyRepairResponse(pool,{dir}),/notebook differs/);
  pool.experiment.repairNotebook.plan=commands().plan;
  // Replace both saved command/program copies and their manifest hashes, but not the raw response.
  const other=commands();other.strokes[0].width=14;const program=compileRepair(base,other);
  for(const folder of ['attempts/1','candidates/after/r0']){await put(dir,folder+'/commands.json',json(other));await put(dir,folder+'/program.lua',program);}
  pool.candidates[1].commandsSha256=hash(json(other));pool.candidates[1].programSha256=hash(program);
  await assert.rejects(()=>verifyRepairResponse(pool,{dir}),/commands differ from actual model response/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
