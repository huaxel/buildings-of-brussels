import {validateSkylinePool,SKYLINE_STUDY} from '../medium/skyline-contract.mjs';
import {validateEditorialPool,EDITORIAL_STUDY} from '../medium/editorial-contract.mjs';
import {validateTriptychPool,validateTriptychEvent,canonicalTriptychEvent,TRIPTYCH_STUDY} from '../medium/triptych-contract.mjs';
export const ID=/^[a-z][a-z0-9-]{0,59}$/;
export const POOL_ID=/^pool-\d{13}-[a-f0-9]{8}$/;
export const HASH=/^[a-f0-9]{64}$/;
const validId=v=>typeof v==='string'&&v===v.trim()&&ID.test(v);
const text=(v,n)=>typeof v==='string'&&v.length>0&&v.length<=n;
export function parsePainting(textValue) {
  if(typeof textValue!=='string'||new TextEncoder().encode(textValue).length>100000)throw Error('Response exceeds budget');
  const value=JSON.parse(textValue.trim().replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,''));
  if(!value||!text(value.title,120)||!text(value.intent,500)||!Array.isArray(value.simplifications)||value.simplifications.length>8||value.simplifications.some(s=>!text(s,500)))throw Error('Invalid painting description');
  if(!text(value.program,65536)||new TextEncoder().encode(value.program).length>65536||!/function\s+paint\s*\(\s*p\s*\)/.test(value.program))throw Error('Expected a bounded paint(p) program');
  return {title:value.title,intent:value.intent,simplifications:value.simplifications,program:value.program};
}
export function validatePool(pool) {
  if(pool?.version!==1||!POOL_ID.test(pool.id)||pool.status!=='complete'||!Array.isArray(pool.sources)||!Array.isArray(pool.candidates)||pool.sources.length<1||pool.sources.length>24||pool.candidates.length>144)throw Error('Invalid completed pool');
  if(pool.pairingVersion!==undefined&&![1,2].includes(pool.pairingVersion))throw Error('Unknown pairing version');
  if(pool.reviewMode!==undefined&&!['shortlist','triptych'].includes(pool.reviewMode))throw Error('Unknown review mode');
  const subjects=new Set();
  for(const s of pool.sources) {
    if(!validId(s.id)||subjects.has(s.id)||!text(s.title,160)||!HASH.test(s.sha256))throw Error('Invalid pool source');
    if(pool.reviewMode==='shortlist'&&pool.candidates.some(c=>c?.sourceId===s.id&&c.status==='ready'&&c.renderKind==='structured-v1')&&!HASH.test(s.structureSha256))throw Error('Missing frozen structure fingerprint');
    subjects.add(s.id);
    const u=new URL(s.post);if(u.protocol!=='https:'||u.hostname!=='buildingsofbrussels.tumblr.com'||u.username||u.password)throw Error('Invalid source credit');
  }
  const ids=new Set();
  for(const c of pool.candidates) {
    if(!validId(c.id)||ids.has(c.id)||!subjects.has(c.sourceId)||!['ready','failed'].includes(c.status))throw Error('Invalid pool candidate');ids.add(c.id);
    if(c.status==='ready'&&(![0,1].includes(c.revision)||(c.renderKind==='image-edit-v1'?!HASH.test(c.recipeSha256)||c.programSha256!==undefined:!HASH.test(c.programSha256))||!HASH.test(c.renderSha256)||!text(c.title,120)))throw Error('Invalid candidate provenance');
  }
  if(pool.reviewMode==='shortlist')for(const c of pool.candidates.filter(c=>c.status==='ready')){if(!validId(c.styleId)||![0,1,2].includes(c.variant)||!['structured-v1','free-program-v1','image-edit-v1','medium-program-v1'].includes(c.renderKind)||(c.renderKind!=='image-edit-v1'&&!HASH.test(c.operatorSha256)))throw Error('Invalid painting candidate provenance');if(c.renderKind==='structured-v1'&&(!HASH.test(c.structureSha256)||c.structureSha256!==pool.sources.find(s=>s.id===c.sourceId).structureSha256))throw Error('Invalid structured candidate provenance');if(c.renderKind==='free-program-v1'&&c.structureSha256!==undefined)throw Error('Free paintings must not claim a frozen structure dependency');}
  for(const c of pool.candidates.filter(c=>c.status==='ready'))if(c.personaId!==undefined&&(!validId(c.personaId)||!Number.isSafeInteger(c.personaStyleVersion)||c.personaStyleVersion<0||c.personaStyleVersion>10000||!HASH.test(c.proposalSha256)))throw Error('Invalid persona style provenance');
  for(const c of pool.candidates)if(c.treatmentId!==undefined&&(!validId(c.treatmentId)||c.treatmentId!==c.styleId||!validId(c.personaId)))throw Error('Invalid painting treatment identity');
  for(const c of pool.candidates.filter(c=>c.status==='ready'&&c.renderKind==='image-edit-v1')){const src=pool.sources.find(s=>s.id===c.sourceId);if(pool.reviewMode!=='shortlist'||c.structureSha256!==undefined||c.operatorSha256!==undefined||!['code-qwen','photo-qwen'].includes(c.edit?.route)||!text(c.edit?.model,160)||!Array.isArray(c.edit?.inputSha256)||c.edit.inputSha256.some(h=>!HASH.test(h))||c.edit.inputSha256.length!==(c.edit.route==='code-qwen'?2:1)||c.edit.inputSha256.at(-1)!==src.sha256)throw Error('Invalid image-edit provenance');}
  for(const c of pool.candidates.filter(c=>c.renderKind==='medium-program-v1'))if(!['ink-wash','oils'].includes(c.medium)||c.structureSha256!==undefined||c.recipeSha256!==undefined||c.operatorSha256!==pool.instrumentFiles?.['medium-render.mjs']||!HASH.test(c.operatorSha256))throw Error('Invalid medium program provenance');
  if(pool.experiment?.study==='painting-medium-loop-v1'){
    if(pool.sources.length!==1||pool.candidates.length!==6||!pool.instrumentFiles||!['brush.js','brush-container.mjs','medium-render.mjs','easel','easel_guide.md'].every(f=>HASH.test(pool.instrumentFiles[f])))throw Error('Invalid medium experiment');
    for(const medium of ['ink-wash','oils']){const cs=pool.candidates.filter(c=>c.medium===medium).sort((a,b)=>a.variant-b.variant);if(cs.length!==3||cs.some((c,i)=>c.renderKind!=='medium-program-v1'||c.status!=='ready'||c.styleId!==medium||c.variant!==i||c.visualFeedback!==(i>0)||c.previousRenderSha256!==(i?cs[i-1].renderSha256:null)))throw Error('Invalid painting stage chain');}
  }
  if(['oil-material-study-v1','oil-material-comparison-v1'].includes(pool.experiment?.study)){
    const e=pool.experiment,ms=e.materialStudy,baseline=pool.candidates.find(c=>c.styleId==='oil-direct'),studied=pool.candidates.filter(c=>c.styleId==='oil-studied').sort((a,b)=>a.variant-b.variant),comparison=e.study==='oil-material-comparison-v1';
    if(pool.sources.length!==1||pool.candidates.length!==(comparison?2:4)||!POOL_ID.test(e.parentPoolId)||!ms||!['renderSha256','programSha256','protocolSha256'].every(k=>HASH.test(ms[k]))||!pool.instrumentFiles||!['brush.js','brush-container.mjs','medium-render.mjs','easel','easel_guide.md'].every(f=>HASH.test(pool.instrumentFiles[f]))||!baseline||baseline.origin?.poolId!==e.parentPoolId||baseline.origin?.programSha256!==baseline.programSha256||baseline.origin?.renderSha256!==baseline.renderSha256||pool.candidates.some(c=>c.renderKind!=='medium-program-v1'||c.medium!=='oils'||c.status!=='ready')||studied.length!==(comparison?1:3))throw Error('Invalid material study provenance');
    if(!comparison&&pool.reviewMode!=='shortlist'||comparison&&(pool.reviewMode!==undefined||!POOL_ID.test(e.stagePoolId)||e.stagePoolId===pool.id))throw Error('Invalid material review mode');
    if(comparison&&(studied[0].origin?.poolId!==e.stagePoolId||studied[0].origin?.candidateId!==studied[0].id||studied[0].origin?.programSha256!==studied[0].programSha256||studied[0].origin?.renderSha256!==studied[0].renderSha256||pool.visualFeedbackCandidates!==pool.candidates.filter(c=>c.visualFeedback).length||!e.diagnosticFiles||Object.keys(e.diagnosticFiles).length!==3||!['bristles.png','bristles.lua','bristles.json'].every(f=>HASH.test(e.diagnosticFiles[f]))))throw Error('Invalid derived material lineage');
    for(const [i,c]of studied.entries())if(c.materialStudySha256!==ms.renderSha256||c.variant!==(comparison?2:i)||c.visualFeedback!==((comparison?2:i)>0)||(!comparison&&c.previousRenderSha256!==(i?studied[i-1].renderSha256:null)))throw Error('Invalid material feedback chain');
    if(!Array.isArray(e.materialNotebook)||e.materialNotebook.length!==3||e.materialNotebook.some(n=>!text(n.observation,2400)||!text(n.plan,2400)||!Array.isArray(n.materialChoices)||n.materialChoices.length<1||n.materialChoices.length>6||n.materialChoices.some(c=>!['direct-flat','fluid-flat','lean-flat','soft-filbert','knife-plane','loaded-flat'].includes(c.recipeId)||!text(c.observed,800)||!text(c.use,800))))throw Error('Invalid material notebook');
  }
  if(pool.experiment?.study==='oil-local-repair-v1'){
    const e=pool.experiment,before=pool.candidates.find(c=>c.styleId==='before-repair'),after=pool.candidates.find(c=>c.styleId==='after-repair'),l=e.locality;
    if(pool.reviewMode!==undefined||pool.sources.length!==1||pool.sources[0].id!=='ackermans'||pool.candidates.length!==2||!POOL_ID.test(e.parentPoolId)||!before||!after||pool.candidates.some(c=>c.status!=='ready'||c.renderKind!=='medium-program-v1'||c.medium!=='oils')||before.origin?.poolId!==e.parentPoolId||!validId(before.origin?.candidateId)||before.origin?.programSha256!==before.programSha256||before.origin?.renderSha256!==before.renderSha256||after.previousRenderSha256!==before.renderSha256||after.visualFeedback!==true||!HASH.test(after.commandsSha256)||!HASH.test(after.localitySha256))throw Error('Invalid local repair lineage');
    if(!pool.instrumentFiles||!['brush.js','brush-container.mjs','medium-render.mjs','easel','easel_guide.md','repair-commands.mjs','repair-pixels.py'].every(f=>HASH.test(pool.instrumentFiles[f]))||e.commandCompilerSha256!==pool.instrumentFiles['repair-commands.mjs']||!e.repairBox||Object.keys(e.repairBox).length!==4||e.repairBox.x!==305||e.repairBox.y!==640||e.repairBox.w!==100||e.repairBox.h!==106||JSON.stringify(e.pixelEnvelope)!=='[181,382,245,450]')throw Error('Invalid repair instrument or region');
    if(!l||l.passed!==true||!Number.isSafeInteger(l.changedPixels)||l.changedPixels<20||l.changedPixels>4352||l.outsideChangedPixels!==0||l.maxOutsideChannelDelta!==0||JSON.stringify(l.pixelEnvelope)!==JSON.stringify(e.pixelEnvelope)||![1,2].includes(pool.requests)||pool.requestBudget!==2||![0,1].includes(e.acceptedAttempt)||e.acceptedAttempt>=pool.requests||!e.repairNotebook||!['observation','diagnosis','plan'].every(k=>text(e.repairNotebook[k],2000)))throw Error('Invalid local repair evidence');
    if(!e.inspectionFiles||Object.keys(e.inspectionFiles).length!==4||!['reference-crop.png','canvas-crop.png','after-crop.png','transforms.json'].every(f=>HASH.test(e.inspectionFiles[f])))throw Error('Invalid repair inspection views');
  }
  if(pool.experiment?.study==='qwen-material-pilot-v1')for(const src of pool.sources){const cs=pool.candidates.filter(c=>c.sourceId===src.id&&c.status==='ready'),code=cs.find(c=>c.styleId==='code-only');if(cs.length!==3||!code||code.renderKind!=='free-program-v1'||!['code-qwen','photo-qwen'].every(route=>cs.some(c=>c.styleId===route&&c.renderKind==='image-edit-v1'&&c.edit.route===route))||cs.some(c=>c.edit?.route==='code-qwen'&&c.edit.inputSha256[0]!==code.renderSha256))throw Error('Invalid three-route image-edit comparison');}
  if(pool.experiment?.study===SKYLINE_STUDY)validateSkylinePool(pool);
  if(pool.experiment?.study===EDITORIAL_STUDY)validateEditorialPool(pool);
  if(pool.reviewMode==='triptych'||pool.experiment?.study===TRIPTYCH_STUDY)validateTriptychPool(pool);
  return pool;
}
export function pairPlan(pool) {
  validatePool(pool);const bySource=pool.sources.map((s,sourceIndex)=>{
    const candidates=pool.candidates.filter(c=>c.sourceId===s.id&&c.status==='ready'),pairs=[];
    for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++) {
      if(candidates[i].renderSha256===candidates[j].renderSha256)continue;
      const a=candidates[i],b=candidates[j],flip=(i+j+(pool.pairingVersion===2?sourceIndex:0))%2===0;
      pairs.push({id:`${a.id}--${b.id}`,sourceId:s.id,a:flip?b:a,b:flip?a:b});
    }
    return pairs;
  });
  const result=[];for(let i=0;i<Math.max(0,...bySource.map(p=>p.length));i++)for(const pairs of bySource)if(pairs[i])result.push(pairs[i]);
  return result;
}
export function validateVote(vote,pool) {
  if(pool.reviewMode==='triptych')throw Error('This pool requires a series judgment');
  if(pool.reviewMode==='shortlist')throw Error('This pool requires a shortlist judgment');
  const fields=['version','id','at','poolId','pairId','sourceId','sourceSha256','a','b','preference','fidelity','note'];
  if(!vote||typeof vote!=='object'||Object.keys(vote).some(k=>!fields.includes(k)))throw Error('Unknown preference fields');
  const pair=pairPlan(pool).find(p=>p.id===vote?.pairId);
  const source=pool.sources.find(s=>s.id===pair?.sourceId);
  if(vote?.version!==1||!pair||vote.poolId!==pool.id||vote.sourceId!==pair.sourceId||vote.sourceSha256!==source.sha256||!text(vote.id,80)||!text(vote.at,40)||!Number.isFinite(Date.parse(vote.at))||typeof vote.note!=='string'||vote.note.length>2000)throw Error('Invalid preference record');
  if(!['a','b','tie','neither','skip'].includes(vote.preference)||!['a','b','similar','unsure'].includes(vote.fidelity))throw Error('Invalid preference choice');
  if(vote.preference==='skip'&&vote.fidelity!=='unsure')throw Error('Skipped comparisons cannot contain a fidelity vote');
  for(const side of ['a','b']) {
    const c=pair[side],r=vote[side];
    if(r&&Object.keys(r).some(k=>!['id','revision','programSha256','renderSha256'].includes(k)))throw Error('Unknown candidate reference fields');
    if(!r||r.id!==c.id||r.programSha256!==c.programSha256||r.renderSha256!==c.renderSha256||r.revision!==c.revision)throw Error('Preference points to a different program/render revision');
  }
  return vote;
}
export function reference(candidate) {return candidate.recipeSha256!==undefined?{id:candidate.id,revision:candidate.revision,recipeSha256:candidate.recipeSha256,renderSha256:candidate.renderSha256}:{id:candidate.id,revision:candidate.revision,programSha256:candidate.programSha256,renderSha256:candidate.renderSha256};}
// Call after validateVote: stable key order makes retries independent of JSON field order.
export function canonicalVote(v){return JSON.stringify({version:v.version,id:v.id,at:v.at,poolId:v.poolId,pairId:v.pairId,sourceId:v.sourceId,sourceSha256:v.sourceSha256,a:reference(v.a),b:reference(v.b),preference:v.preference,fidelity:v.fidelity,note:v.note});}
export function galleryCandidates(pool,sourceId){
 validatePool(pool);if(pool.reviewMode!=='shortlist')throw Error('Not a shortlist pool');
 const si=pool.sources.findIndex(s=>s.id===sourceId);if(si<0)throw Error('Unknown shortlist source');
 const ready=pool.candidates.filter(c=>c.sourceId===sourceId&&c.status==='ready'),styles=[...new Set(ready.map(c=>c.styleId))].sort();
 const shift=styles.length?(si*2)%styles.length:0,order=[...styles.slice(shift),...styles.slice(0,shift)];
 return order.flatMap(style=>ready.filter(c=>c.styleId===style).sort((a,b)=>a.variant-b.variant));
}
export function validateShortlist(e,pool){
 const fields=['version','kind','id','at','poolId','sourceId','sourceSha256','candidates','viewed','selected','decision','note'];
 if(!e||e.version!==2||e.kind!=='shortlist'||Object.keys(e).some(k=>!fields.includes(k))||pool.reviewMode!=='shortlist')throw Error('Invalid shortlist event');
 const source=pool.sources.find(s=>s.id===e.sourceId),candidates=galleryCandidates(pool,e.sourceId);
 if(!source||e.poolId!==pool.id||e.sourceSha256!==source.sha256||!text(e.id,80)||!text(e.at,40)||!Number.isFinite(Date.parse(e.at))||typeof e.note!=='string'||e.note.length>2000||!Array.isArray(e.candidates)||e.candidates.length!==candidates.length||e.candidates.length>24)throw Error('Invalid shortlist binding');
 for(let i=0;i<candidates.length;i++){const r=e.candidates[i],c=candidates[i];if(!r||Object.keys(r).some(k=>!(c.renderKind==='image-edit-v1'?['id','revision','recipeSha256','renderSha256']:['id','revision','programSha256','renderSha256']).includes(k))||r.id!==c.id||r.revision!==c.revision||(c.renderKind==='image-edit-v1'?r.recipeSha256!==c.recipeSha256:r.programSha256!==c.programSha256)||r.renderSha256!==c.renderSha256)throw Error('Shortlist references different candidate bytes');}
 if(!Array.isArray(e.selected)||e.selected.length>2||new Set(e.selected).size!==e.selected.length||!['keep','neither','skip'].includes(e.decision)||e.decision==='keep'&&e.selected.length<1||e.decision!=='keep'&&e.selected.length!==0)throw Error('Invalid shortlist choice');
 if(!Array.isArray(e.viewed)||e.viewed.length>candidates.length||new Set(e.viewed).size!==e.viewed.length||e.viewed.some(id=>!candidates.some(c=>c.id===id))||e.selected.some(id=>!e.viewed.includes(id))||e.decision==='neither'&&e.viewed.length===0)throw Error('Invalid shortlist exposure');
 const selected=e.selected.map(id=>candidates.find(c=>c.id===id));if(selected.some(c=>!c)||new Set(selected.map(c=>c.styleId)).size!==selected.length)throw Error('Shortlist must choose distinct available styles');return e;
}
export function validateReviewEvent(e,pool){if(e?.version===3)return validateTriptychEvent(e,pool);if(e?.version===1)return validateVote(e,pool);return validateShortlist(e,pool);}
export function canonicalReviewEvent(e){if(e.version===3)return canonicalTriptychEvent(e);if(e.version===1)return canonicalVote(e);return JSON.stringify({version:e.version,kind:e.kind,id:e.id,at:e.at,poolId:e.poolId,sourceId:e.sourceId,sourceSha256:e.sourceSha256,candidates:e.candidates.map(reference),viewed:[...e.viewed].sort(),selected:[...e.selected].sort(),decision:e.decision,note:e.note});}
