import {triptychPolicyFile,triptychPolicyHash} from '../medium/triptych-contract.mjs';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validatePool,POOL_ID,HASH} from './contract.mjs';

const root=fileURLToPath(new URL('../../../local/paint-brussels/pools/',import.meta.url));
const base=fileURLToPath(new URL('../',import.meta.url));
export async function poolAsset(url,{rootDir=root}={}) {
  const metadata=url.match(/^\/pool\/(pool-\d{13}-[a-f0-9]{8})\.json$/);
  const artifact=url.match(/^\/pool-data\/(pool-\d{13}-[a-f0-9]{8})\//);
  const current=url==='/pool/current.json';if(!current&&!metadata&&!artifact)return null;
  let id=metadata?.[1]??artifact?.[1];
  if(current){let pointer;try{pointer=JSON.parse(await readFile(path.join(rootDir,'current.json'),'utf8'));}catch(e){if(e.code==='ENOENT')return null;throw e;}id=pointer.id;}
  if(typeof id!=='string'||!POOL_ID.test(id))throw Error('Invalid pool pointer');
  const dir=path.join(rootDir,id),manifest=path.join(dir,'manifest.json');
  const pool=validatePool(JSON.parse(await readFile(manifest,'utf8')));
  if(pool.id!==id)throw Error('Pool identity mismatch');
  if(current||metadata)return [path.relative(base,manifest),'application/json'];
  const paths=new Map();
  for(const s of pool.sources){paths.set(`/pool-data/${pool.id}/sources/${s.id}.jpg`,[path.join(dir,'sources',s.id+'.jpg'),'image/jpeg',undefined,s.sha256]);if(pool.reviewMode==='shortlist'&&HASH.test(s.structureSha256??''))paths.set(`/pool-data/${pool.id}/sources/${s.id}.scene.json`,[path.join(dir,'sources',s.id+'.scene.json'),'application/json','attachment',s.structureSha256]);}
  if(pool.experiment?.study==='oil-material-study-v1'){
    const study=pool.experiment.materialStudy;
    for(const [file,type,sha,download] of [['handling.png','image/png',study.renderSha256,undefined],['handling.lua','text/plain; charset=utf-8',study.programSha256,'attachment'],['protocol.json','application/json',study.protocolSha256,'attachment']])paths.set(`/pool-data/${pool.id}/study/${file}`,[path.join(dir,'study',file),type,download,sha]);
  }
  if(pool.experiment?.study==='oil-local-repair-v1')for(const [file,sha]of Object.entries(pool.experiment.inspectionFiles))paths.set(`/pool-data/${pool.id}/inspection/${file}`,[path.join(dir,'inspection',file),file.endsWith('.png')?'image/png':'application/json',file.endsWith('.png')?undefined:'attachment',sha]);
  if(pool.reviewMode==='triptych'){const file=triptychPolicyFile(pool);paths.set(`/pool-data/${pool.id}/artist/${file}`,[path.join(dir,'artist',file),'application/json','attachment',triptychPolicyHash(pool)]);}
  if(pool.experiment?.study==='warm-places-editorial-v1'){
    for(const s of pool.experiment.auditions)for(const [file,type,sha,download]of [['render.png','image/png',s.renderSha256,undefined],['program.js','text/plain; charset=utf-8',s.programSha256,'attachment']])paths.set(`/pool-data/${pool.id}/auditions/${s.id}/${file}`,[path.join(dir,'auditions',s.id,file),type,download,sha]);
    paths.set(`/pool-data/${pool.id}/artist/selection.json`,[path.join(dir,'artist/selection.json'),'application/json','attachment',pool.experiment.selectionSha256]);
  }
  for(const c of pool.candidates.filter(c=>c.status==='ready')) {
    const prefix=`/pool-data/${pool.id}/candidates/${c.id}/r${c.revision}`;
    if(pool.experiment?.study==='oil-local-repair-v1'&&c.commandsSha256){paths.set(prefix+'/commands.json',[path.join(dir,'candidates',c.id,`r${c.revision}`,'commands.json'),'application/json','attachment',c.commandsSha256]);paths.set(prefix+'/locality.json',[path.join(dir,'candidates',c.id,`r${c.revision}`,'locality.json'),'application/json','attachment',c.localitySha256]);}
    paths.set(prefix+'/render.png',[path.join(dir,'candidates',c.id,`r${c.revision}`,'render.png'),'image/png',undefined,c.renderSha256]);
    // Raw program code is download-only plain text, not executable script content.
    if(c.renderKind==='image-edit-v1')paths.set(prefix+'/recipe.json',[path.join(dir,'candidates',c.id,`r${c.revision}`,'recipe.json'),'application/json','attachment',c.recipeSha256]);
    else if(c.renderKind==='medium-program-v1'){const file=c.medium==='oils'?'program.lua':'program.js';paths.set(prefix+'/'+file,[path.join(dir,'candidates',c.id,`r${c.revision}`,file),'text/plain; charset=utf-8','attachment',c.programSha256]);}
    else paths.set(prefix+'/program.js',[path.join(dir,'candidates',c.id,`r${c.revision}`,'program.js'),'text/plain; charset=utf-8','attachment',c.programSha256]);
  }
  const entry=paths.get(url);return entry?[path.relative(base,entry[0]),entry[1],entry[2],entry[3]]:null;
}
