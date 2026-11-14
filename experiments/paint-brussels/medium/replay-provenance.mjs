import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {parseTriptychStage} from './triptych-contract.mjs';
import {parseRepair,compileRepair} from './repair-commands.mjs';
import {cumulative,hash} from './render.mjs';

// These checks require no renderer or inference. Hash-valid artifacts must also be
// the actual programs/decisions returned by the successful recorded requests.
export async function verifyTriptychPrograms(pool,{dir}){
 const notebook=[];
 for(const source of pool.sources){
  const chunks=[],notes=[];
  const candidates=pool.candidates.filter(c=>c.sourceId===source.id).sort((a,b)=>a.variant-b.variant);
  for(const c of candidates){
   const audit=pool.experiment.requestAudit.find(a=>a.kind==='paint'&&!a.failure&&a.resultCandidateId===c.id);
   if(!audit||audit.stage!==c.variant||audit.sourceId!==c.sourceId)throw Error('Triptych stage has no matching successful response');
   const requestDir=path.join(dir,'requests',String(audit.sequence).padStart(2,'0'));
   const response=await readFile(path.join(requestDir,'response.json'));
   if(hash(response)!==audit.responseSha256)throw Error('Triptych response bytes changed');
   const parsed=parseTriptychStage(JSON.parse(response).text),{code,...note}=parsed;
   chunks.push(code);notes.push(note);
   const program=cumulative('ink-wash',chunks),folder=path.join(dir,'candidates',c.id,`r${c.revision}`);
   if(hash(program)!==c.programSha256||await readFile(path.join(folder,'program.js'),'utf8')!==program||await readFile(path.join(requestDir,'attempt.js'),'utf8')!==program)throw Error('Triptych program differs from actual model response');
   if(c.title!==note.title||!isDeepStrictEqual(c.composition,note.composition))throw Error('Triptych candidate decisions differ from actual model response');
   const stage=JSON.parse(await readFile(path.join(folder,'stage.json')));
   if(stage.request!==audit.sequence||!isDeepStrictEqual(Object.fromEntries(Object.keys(note).map(k=>[k,stage[k]])),note))throw Error('Triptych stage notebook differs from actual model response');
  }
  const final=notes.at(-1);
  notebook.push({sourceId:source.id,title:final.title,composition:final.composition,decisions:notes.flatMap(n=>n.decisions),selfCritique:final.observation});
 }
 if(!isDeepStrictEqual(pool.experiment.workingNotebook,notebook))throw Error('Triptych working notebook differs from actual model responses');
}

export async function verifyRepairResponse(pool,{dir}){
 const e=pool.experiment,before=pool.candidates.find(c=>c.styleId==='before-repair'),after=pool.candidates.find(c=>c.styleId==='after-repair');
 const requestDir=path.join(dir,'attempts',String(e.acceptedAttempt)),folder=path.join(dir,'candidates',after.id,`r${after.revision}`);
 const response=JSON.parse(await readFile(path.join(requestDir,'response.json'))),commands=parseRepair(response.text);
 const bytes=await readFile(path.join(folder,'commands.json'));
 if(hash(bytes)!==after.commandsSha256||!isDeepStrictEqual(parseRepair(bytes.toString('utf8')),commands)||!isDeepStrictEqual(parseRepair(await readFile(path.join(requestDir,'commands.json'),'utf8')),commands))throw Error('Repair commands differ from actual model response');
 const {observation,diagnosis,plan}=commands;
 if(!isDeepStrictEqual(e.repairNotebook,{observation,diagnosis,plan}))throw Error('Repair notebook differs from actual model response');
 const base=await readFile(path.join(dir,'candidates',before.id,`r${before.revision}`,'program.lua'),'utf8'),program=compileRepair(base,commands);
 if(hash(program)!==after.programSha256||await readFile(path.join(folder,'program.lua'),'utf8')!==program||await readFile(path.join(requestDir,'program.lua'),'utf8')!==program)throw Error('Repair program differs from actual model response');
}
