import {cumulative,hash} from './render.mjs';

// Reject duplicate outputs before committing studies or spending selection/refinement calls.
export async function renderAuditions(studies,render){
 const rendered=[],programs=new Set(),images=new Set();
 for(const s of studies){
  const program=cumulative('ink-wash',[s.code]),programSha256=hash(program);
  if(programs.has(programSha256))throw Error('Auditions must have distinct programs');
  const image=await render(program),renderSha256=hash(image.png);
  if(images.has(renderSha256))throw Error('Auditions must have distinct renders');
  programs.add(programSha256);images.add(renderSha256);rendered.push({s,program,image});
 }
 return rendered;
}
