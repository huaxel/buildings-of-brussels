// Prompt templates are part of the verification contract, so each historical shape stays in code.
// A loop records which version built it; a loop written before versions existed must match exactly one.
export const TEMPLATES={
 // v1: no measured canvas block.
 1:({loop,chunks,notes,error})=>parts([voice(loop),loop.guide,`SUBJECT BRIEF\n${loop.brief}`,stageLine(loop,chunks),images(chunks),
  ...(chunks.length?[earlier(chunks),observations(notes)]:[]),...(error?[repair(error)]:[])]),
 // v2: coverage and contrast, before the extent was measured.
 2:({loop,chunks,notes,error,surface})=>parts([voice(loop),loop.guide,`SUBJECT BRIEF\n${loop.brief}`,stageLine(loop,chunks),images(chunks),
  ...(chunks.length?[earlier(chunks),observations(notes),measured(surface,false)]:[]),...(error?[repair(error)]:[])]),
 // v3: adds the measured extent in logical coordinates.
 3:({loop,chunks,notes,error,surface})=>parts([voice(loop),loop.guide,`SUBJECT BRIEF\n${loop.brief}`,stageLine(loop,chunks),images(chunks),
  ...(chunks.length?[earlier(chunks),observations(notes),measured(surface,true)]:[]),...(error?[repair(error)]:[])]),
 // v5: the proven run.mjs layout exactly (brief, guide, STAGE, earlier code, observations, image),
 //     with the measured canvas inserted before the image line. v4's versioning stays for old loops.
 6:({loop,chunks,notes,error,surface})=>{
  if(typeof loop.guide!=='string'||!loop.guide.trim())throw Error('The prompt needs the medium guide text, not a hash');
  return template5({loop,chunks,notes,error,surface});
 },
 // v4: the task comes before a long engine guide; the oils guide is 61 KB and drowned the instruction.
 4:({loop,chunks,notes,error,surface})=>parts([voice(loop),`SUBJECT BRIEF\n${loop.brief}`,loop.guide,stageLine(loop,chunks),images(chunks),
  ...(chunks.length?[earlier(chunks),observations(notes),measured(surface,true)]:[]),...(error?[repair(error)]:[])]),
 5:template5,
};
function template5({loop,chunks,notes,error,surface}){
  const head=`${loop.brief}\n\n${loop.guide}\n\nSTAGE ${chunks.length+1}/${loop.stages}: ${loop.directives[chunks.length]}`;
  const tail=[`Earlier accepted code (do not repeat):\n${chunks.join('\n')}`,`Earlier observations: ${JSON.stringify(notes)}`,
   ...(chunks.length&&surface?[measured(surface,true)]:[]),
   chunks.length?provenImages.chunk:provenImages.blank,
   ...(error?[repair(error)]:[])].join('\n');
  return `${head}\n${tail}`;
}

export const LATEST_TEMPLATE=6;
export const GUIDE_TEMPLATES=[6];

const parts=list=>list.join('\n\n')+'\n';
const voice=loop=>`You are painting as ${loop.painter.id}: ${loop.painter.voice}`;
const stageLine=(loop,chunks)=>`STAGE ${chunks.length+1}/${loop.stages}: ${loop.directives[chunks.length]}`;
const images=chunks=>chunks.length
 ?'IMAGE 1 is the photograph; IMAGE 2 is your ACTUAL current canvas.\nADD paint to the existing canvas. Earlier accepted stages stay byte-identical: no undo, no clearing, no re-initialising.'
 :'IMAGE 1 is the photograph. The canvas is still blank.\nEXISTING CANVAS: none.';
const earlier=chunks=>`Earlier accepted code (do not repeat):\n${chunks.join('\n')}`;
const observations=notes=>`Earlier observations: ${JSON.stringify(notes)}`;
const repair=error=>`Previous attempted chunk FAILED and was NOT kept. Repair that chunk only. Actual error: ${error}`;
function measured(surface,withExtent){
 if(!withExtent)return `MEASURED CANVAS, computed from the actual render rather than from your impression: ${(surface.coverage*100).toFixed(1)}% of the sheet carries paint, ${((1-surface.coverage)*100).toFixed(1)}% is untouched paper, mean absolute luminance deviation ${surface.contrast.toFixed(1)}/255. The measurement says nothing about where or how to paint.`;
 const box=surface.box?`, paint currently lies within logical x ${surface.box.x0}..${surface.box.x1} and y ${surface.box.y0}..${surface.box.y1} of the 0..1000 sheet`:'';
 return `MEASURED CANVAS, computed from the actual render rather than from your impression: ${(surface.coverage*100).toFixed(1)}% of the sheet carries paint, ${((1-surface.coverage)*100).toFixed(1)}% is untouched paper${box}, mean absolute luminance deviation ${surface.contrast.toFixed(1)}/255. The measurement says nothing about where or how to paint.`;
}

export function buildWith(version,state){
 const template=TEMPLATES[version];
 if(!template)throw Error(`Unknown prompt template ${version}`);
 if(state.chunks.length&&!state.surface)throw Error('Later stages need the measured canvas');
 return template(state);
}

// Which template reproduces this exact prompt? A pinned loop may only match its own.
export function matchTemplate(loop,state,prompt){
 const pinned=loop.promptTemplate??null;
 const versions=pinned?[pinned]:Object.keys(TEMPLATES).map(Number);
 // Loops written before v6 were prompted without the guide text at all; their prompts are still valid history.
 const guides=pinned?[GUIDE_TEMPLATES.includes(pinned)?state.guide:'']:[state.guide,''];
 const hits=versions.flatMap(version=>guides.filter(guide=>{
  try{return buildWith(version,{...state,loop:{...loop,guide}})===prompt;}catch{return false;}
 }).map(guide=>({version,guide})));
 if(!hits.length)throw Error(pinned?`Prompt does not match pinned template v${pinned}`:'Prompt does not match any recorded template');
 return hits.at(-1);
}

const provenImages={chunk:'IMAGE 1 is the photograph; IMAGE 2 is your ACTUAL current canvas.',blank:'IMAGE 1 is the photograph. The canvas is still blank.'};
