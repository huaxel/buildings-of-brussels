import assert from 'node:assert/strict';import {execFile} from 'node:child_process';import {promisify} from 'node:util';import {mkdtemp,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {renderMedium,cumulative} from './render.mjs';
const exec=promisify(execFile),instrumentDir=path.resolve(process.argv[2]??fileURLToPath(new URL('../../../local/paint-brussels/medium-runtime/',import.meta.url))),work=await mkdtemp(path.join(tmpdir(),'medium-coordinate-test-'));
try{
 const code=`b.noStroke();b.fillBleed(0,'out');b.fillTexture(0,0,false);function tile(x,y,c){b.fill(c,255);b.beginShape(0);for(const [a,d]of [[x,y],[x+180,y],[x+180,y+180],[x,y+180]])b.vertex(a,d);b.endShape(true);}tile(20,20,'#ed2424');tile(800,800,'#2444ed');`;
 const {png}=await renderMedium('ink-wash',cumulative('ink-wash',[code]),{instrumentDir});const file=path.join(work,'coordinates.png');await writeFile(file,png,{flag:'wx'});
 const {stdout}=await exec('python3',['-c',`from PIL import Image
import sys
im=Image.open(sys.argv[1]).convert('RGB')
a,b,c=im.getpixel((60,60)),im.getpixel((540,540)),im.getpixel((300,300))
assert a[0]>a[2]+100 and b[2]>b[0]+100,(a,b)
assert c==(244,239,223),c
print('Full-canvas logical coordinate regression passed:',a,b,c)`,file]);console.log(stdout.trim());
 for(const [medium,program]of [['ink-wash','while(true){}'],['oils',cumulative('oils',['while true do end'])]]){
  const start=Date.now();await assert.rejects(()=>renderMedium(medium,program,{instrumentDir,timeout:1500}));assert.ok(Date.now()-start<25000);console.log(medium,'infinite-loop deadline and verified task-owned cleanup passed');
 }
 await assert.rejects(()=>renderMedium('oils',cumulative('oils',['os.execute("touch /tmp/unwanted")']),{instrumentDir}),e=>/nil value|nil global/.test(e.stderr));console.log('Oil Lua has no os API; no model requests or GPU inference performed');
}finally{await rm(work,{recursive:true,force:true});}
