import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {RENDER_IMAGE} from '../pool/render-program.mjs';
const exec=promisify(execFile),here=fileURLToPath(new URL('.',import.meta.url));
export const hash=b=>createHash('sha256').update(b).digest('hex');
export const OIL_COMMIT='4bbbbec35c5e26c94fa85ace3100060814ff24b1';
export const MAX_CHUNKS=3;
export function cumulative(medium,chunks){
 if(!['ink-wash','oils'].includes(medium)||!Array.isArray(chunks)||chunks.length<1||chunks.length>MAX_CHUNKS||chunks.some(c=>typeof c!=='string'||!c.trim()||Buffer.byteLength(c)>24000))throw Error('Invalid medium/chunk budget');
 return medium==='oils'?`--@ engine 9\n--@ sketch\n--@ drain\n--@ full-palette-refuses\n${chunks.map((c,i)=>`--@ chunk ${i+1}\n${c}`).join('\n')}`:chunks.map((c,i)=>`// Stage ${i+1}\n${c}`).join('\n');
}
export function parseChunk(text){
 if(typeof text!=='string'||Buffer.byteLength(text)>40000)throw Error('Response exceeds budget');
 const r=JSON.parse(text.trim().replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,''));
 if(!r||typeof r.code!=='string'||!r.code.trim()||Buffer.byteLength(r.code)>24000||typeof r.observation!=='string'||!r.observation.trim()||r.observation.length>2400||typeof r.plan!=='string'||!r.plan.trim()||r.plan.length>2400)throw Error('Expected bounded code, observation and plan');
 return {code:r.code,observation:r.observation,plan:r.plan};
}
export async function renderMedium(medium,program,{instrumentDir=here,timeout=120000,size=600}={}){
 if(!['ink-wash','oils'].includes(medium)||typeof program!=='string'||Buffer.byteLength(program)>80000)throw Error('Invalid medium/program');
 if(!Number.isInteger(size)||size<300||size>2000)throw Error('Invalid render size');
 const work=await mkdtemp(path.join(tmpdir(),'brussels-medium-')),name=`brussels-paint-${randomUUID()}`,unit=`${name}.scope`;
 try{
  await writeFile(path.join(work,'program.txt'),program,{flag:'wx'});
  let command,args;
  const common=['--user','--scope','--quiet','--collect','--expand-environment=no',`--unit=${name}`,'-p','MemoryMax=1536M','-p','MemorySwapMax=0','-p','TasksMax=256','-p','CPUQuota=200%'];
  if(medium==='ink-wash'){
   const mounts=[['brush-container.mjs','/app/brush-container.mjs'],['brush.js','/app/brush.js']].flatMap(([a,b])=>['-v',`${path.resolve(instrumentDir,a)}:${b}:ro`]);
   const pargs=['run','--name',name,'--rm','--pull=never','--http-proxy=false','--network=none','--read-only','--memory=1536m','--memory-swap=1536m','--cpus=2','--pids-limit=256','--tmpfs','/tmp:rw,nosuid,size=512m','--cap-drop=all','--security-opt=no-new-privileges','--env','HOME=/tmp','--env',`BRUSSELS_SIZE=${size}`,...mounts,'-v',`${fileURLToPath(new URL('../node_modules/',import.meta.url))}:/node_modules:ro`,'-v',`${work}:/input:ro`,RENDER_IMAGE,'node','/app/brush-container.mjs'];
   command='systemd-run';args=[...common,'-p','Delegate=yes',process.execPath,fileURLToPath(new URL('../pool/scope-launch.mjs',import.meta.url)),name,JSON.stringify(pargs)];
  }else{
   command='systemd-run';args=[...common,'bwrap','--unshare-all','--die-with-parent','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--symlink','usr/bin','/bin','--proc','/proc','--dev','/dev','--tmpfs','/tmp','--ro-bind',path.resolve(instrumentDir,'easel'),'/easel','--ro-bind',work,'/input','--chdir','/tmp','--clearenv','--setenv','PATH','/usr/bin:/bin','--setenv','HOME','/tmp','--setenv','EASEL_ROOT','/tmp','--setenv','RAYON_NUM_THREADS','2','/bin/bash','-ec','/easel run /input/program.txt --out /tmp/output.png --gallery 1>&2; test -f /tmp/output.png; test "$(stat -c %s /tmp/output.png)" -le 4000000; base64 -w0 /tmp/output.png'];
  }
  const {stdout,stderr}=await exec(command,args,{timeout,maxBuffer:8*1024*1024,killSignal:'SIGKILL'});
  const encoded=medium==='oils'?stdout.trim():JSON.parse(stdout.trim().split('\n').at(-1)).png;
  const png=Buffer.from(encoded??'','base64');
  if(!encoded||png.toString('base64')!==encoded||png.length>4000000||png.length<24||!png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))||png.readUInt32BE(16)!==size||png.readUInt32BE(20)!==size)throw Error('Invalid medium PNG');
  return {png,metadata:{medium,programSha256:hash(program),renderSha256:hash(png),width:size,height:size,network:'none',gpu:'none; CPU/software rendering',referencePixelsMounted:false,stderr:stderr.slice(-3000)}};
 }finally{
  if(medium==='ink-wash')await exec('podman',['rm','--force','--ignore',name],{timeout:10000}).catch(()=>{});
  await exec('systemctl',['--user','stop',unit],{timeout:10000}).catch(()=>{});
  let cleanupFailure=null;
  try{
   let {stdout}=await exec('systemctl',['--user','show',unit,'--property=ActiveState','--value'],{timeout:10000});
   if(!['inactive','failed'].includes(stdout.trim())){
    await exec('systemctl',['--user','kill','--kill-whom=all','--signal=SIGKILL',unit],{timeout:10000});
    ({stdout}=await exec('systemctl',['--user','show',unit,'--property=ActiveState','--value'],{timeout:10000}));
    if(!['inactive','failed'].includes(stdout.trim()))throw Error('Task-owned scope remains active');
   }
  }catch(e){cleanupFailure=`Scope cleanup verification failed: ${e.message}`;}
  if(medium==='ink-wash')try{await exec('podman',['container','exists',name],{timeout:10000});cleanupFailure='Task-owned container remains after cleanup';}catch(e){if(e.code!==1)cleanupFailure=`Container cleanup verification failed: ${e.message}`;}
  if(cleanupFailure)throw Error(`${cleanupFailure}; retained input directory ${work}`);
  await rm(work,{recursive:true,force:true});
 }
}
