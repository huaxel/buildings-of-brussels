import {renderMedium,cumulative,hash} from './render.mjs';
export const SWATCHES=[24,96,192].map((bristles,i)=>({id:`flat-${bristles}`,column:i,bristles,kind:'flat',width:100,stiffness:.75,pressure:.85,load:.9}));
export function materialSheetProgram(){
 return cumulative('oils',[`canvas{size=150,aspect=1,linen=20,seed=1701,ground={{pile={{"lead white",6},{"yellow ochre",1}},um=80,apply="knife"}}}
red=pile{{"red earth",4},{"yellow ochre",1},{"raw umber",0.6}}
blue=pile{{"cobalt blue",2},{"lead white",3},{"raw umber",0.6}}
for i,n in ipairs({24,96,192}) do
 local x=25+(i-1)*325
 local b=brush{kind="flat",width=100,bristles=n,stiffness=.75}
 b:load(red,.9);b:stroke({{x+25,150},{x+260,150}},{pressure=.85,ramps={.02,.02}})
 for y=340,440,50 do b:reload(red,.9);b:stroke({{x+25,y},{x+260,y}},{pressure=.85,ramps={.02,.02}}) end
 for y=640,740,50 do b:reload(red,.9);b:stroke({{x+25,y},{x+260,y}},{pressure=.85,ramps={.02,.02}}) end
 local c=brush{kind="flat",width=45,bristles=n,stiffness=.75}
 c:load(blue,.9);c:stroke({{x+110,590},{x+110,795}},{pressure=.85,ramps={.02,.02}})
end`]);
}
export async function makeMaterialSheet(instrumentDir){const program=materialSheetProgram(),rendered=await renderMedium('oils',program,{instrumentDir});return {...rendered,program,programSha256:hash(program),swatches:SWATCHES,protocol:'Columns change ONLY bristle count: 24,96,192. Each row shares pigment recipe, brush width, stiffness, pressure, load and stroke path relative to its column. Rows: single stroke, overlapping coverage, wet crossing. Position and deterministic canvas grain differ; no aesthetic score inferred.'};}

export const HANDLING_RECIPES=[
 {id:'direct-flat',label:'Direct stiff flat',kind:'flat',bristles:24,stiffness:.75,lay:1,modifier:''},
 {id:'fluid-flat',label:'Same flat + medium 0.35',kind:'flat',bristles:24,stiffness:.75,lay:1,modifier:'medium=0.35'},
 {id:'lean-flat',label:'Same flat + turps 0.5',kind:'flat',bristles:24,stiffness:.75,lay:1,modifier:'turps=0.5'},
 {id:'soft-filbert',label:'Softer filbert',kind:'filbert',bristles:24,stiffness:.35,lay:1,modifier:''},
 {id:'knife-plane',label:'Knife plane',kind:'knife',modifier:''},
 {id:'loaded-flat',label:'Loaded flat (lay 4)',kind:'flat',bristles:24,stiffness:.75,lay:4,modifier:''}
].map((r,i)=>({...r,column:i%3,row:Math.floor(i/3),width:95,pressure:.85,load:.9}));
export function handlingSheetProgram(){
 const chunks=[`canvas{size=150,aspect=1,linen=20,seed=1701,ground={{pile={{"lead white",6},{"yellow ochre",1}},um=80,apply="knife"}}}`];
 for(const [i,r]of HANDLING_RECIPES.entries()){
  const x=25+r.column*325,y=50+r.row*490,mod=r.modifier?','+r.modifier:'';
  chunks.push(`-- ${r.id}, column ${r.column+1}, row ${r.row+1}
local red=pile{{"red earth",4},{"yellow ochre",1},{"raw umber",0.6}${mod}}
local blue=pile{{"cobalt blue",2},{"lead white",3},{"raw umber",0.6}${mod}}
${r.kind==='knife'?`local b=knife{width=95}
for yy=${y+70},${y+170},50 do b:load(red,.9);b:lay({{${x+25},yy},{${x+260},yy}},{pressure={.85,.85}}) end
local c=knife{width=35};c:load(blue,.9);c:lay({{${x+110},${y+20}},{${x+110},${y+220}}},{pressure={.85,.85}})`:`local b=brush{kind="${r.kind}",width=95,bristles=24,stiffness=${r.stiffness},lay=${r.lay}}
for yy=${y+70},${y+170},50 do b:reload(red,.9);b:stroke({{${x+25},yy},{${x+260},yy}},{pressure=.85,ramps={.02,.02}}) end
local c=brush{kind="${r.kind}",width=35,bristles=24,stiffness=${r.stiffness},lay=${r.lay}};c:load(blue,.9);c:stroke({{${x+110},${y+20}},{${x+110},${y+220}}},{pressure=.85,ramps={.02,.02}})`}`);
 }
 chunks.push('wait(180)');return cumulative('oils',[chunks.join('\n')]);
}
export async function makeHandlingSheet(instrumentDir){const program=handlingSheetProgram(),rendered=await renderMedium('oils',program,{instrumentDir});return {...rendered,program,programSha256:hash(program),recipes:HANDLING_RECIPES,protocol:'Two rows, three columns; exact recipe names in row-major order. Same pigments, canvas, base paths, pressure/load and gallery lighting. Recipes intentionally vary one handling choice relative to direct-flat, except soft-filbert which changes shape AND stiffness. Width/footprint differs by tool. Diagnostic observations, not a beauty metric. Fluid versus direct and lean versus direct share all brush options. Wet crossing illustrates mixing. All receive final wait(180).'};}
