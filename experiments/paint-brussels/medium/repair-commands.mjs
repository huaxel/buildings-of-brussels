export const REPAIR_BOX=Object.freeze({x:305,y:640,w:100,h:106});
// Two-pixel envelope covers physical antialiasing/relief around the clipped patch.
export const PIXEL_ENVELOPE=Object.freeze([181,382,245,450]);
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const only=(v,fields)=>object(v)&&Object.keys(v).every(k=>fields.includes(k));
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
export function validateRepair(value){
 if(!only(value,['observation','diagnosis','plan','strokes'])||!['observation','diagnosis','plan'].every(k=>typeof value[k]==='string'&&value[k].trim()&&value[k].length<=2000)||!Array.isArray(value.strokes)||value.strokes.length<1||value.strokes.length>160)throw Error('Expected bounded observation/diagnosis/plan and 1..160 strokes');
 const r=REPAIR_BOX;
 for(const s of value.strokes){
  if(!only(s,['pile','kind','width','load','pressure','stiffness','bristles','points','clip'])||!['warm','brick','band','dark','stone','light'].includes(s.pile)||!['flat','filbert'].includes(s.kind)||!finite(s.width,1,30)||!finite(s.load,.1,1)||!finite(s.pressure,.1,1)||!finite(s.stiffness,0,1)||![24,48].includes(s.bristles)||!Array.isArray(s.points)||s.points.length!==2||s.points.some(p=>!Array.isArray(p)||p.length!==2||!finite(p[0],r.x,r.x+r.w)||!finite(p[1],r.y,r.y+r.h)))throw Error('Invalid bounded straight stroke');
  if(s.clip!==undefined&&(!only(s.clip,['x','y','w','h'])||!finite(s.clip.x,r.x,r.x+r.w)||!finite(s.clip.y,r.y,r.y+r.h)||!finite(s.clip.w,1,r.w)||!finite(s.clip.h,1,r.h)||s.clip.x+s.clip.w>r.x+r.w||s.clip.y+s.clip.h>r.y+r.h))throw Error('Stroke clip must remain inside the repair box');
 }
 return value;
}
export function parseRepair(text){if(typeof text!=='string'||new TextEncoder().encode(text).length>50000)throw Error('Repair response exceeds budget');return validateRepair(JSON.parse(text.trim().replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,'')));}
export function compileRepair(base,value){
 validateRepair(value);if(typeof base!=='string'||!base.startsWith('--@ engine 9\n--@ sketch\n')||!/^--@ chunk 3$/m.test(base)||/^--@ chunk [4-9]/m.test(base)||new TextEncoder().encode(base).length>45000)throw Error('Expected a bounded, unchanged three-stage oil base');
 const r=REPAIR_BOX,lines=[base,'\n--@ chunk 4','local repairMask=rect('+[r.x,r.y,r.w,r.h].join(',')+')'];
 if(value.strokes.some(s=>s.pile==='warm'))lines.push('local repairWarm=pile{{"red earth",5},{"yellow ochre",3},{"lead white",1}}');
 for(const s of value.strokes){const mask=s.clip?`repairMask*rect(${[s.clip.x,s.clip.y,s.clip.w,s.clip.h].join(',')})`:'repairMask';lines.push(`do local b=brush{kind="${s.kind}",width=${s.width},bristles=${s.bristles},stiffness=${s.stiffness},lay=1}; b:load(${s.pile==='warm'?'repairWarm':s.pile},${s.load}); b:stroke({${s.points.map(p=>'{'+p.join(',')+'}').join(',')}},{pressure=${s.pressure},ramps={0,0},clip=${mask}}) end`);}
 const result=lines.join('\n')+'\n';if(new TextEncoder().encode(result).length>80000)throw Error('Compiled repair exceeds render budget');return result;
}
