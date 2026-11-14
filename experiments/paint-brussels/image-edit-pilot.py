#!/usr/bin/env python3
"""Local AMD Qwen pilot; model outputs remain raster derivatives, never fake JS."""
import argparse, datetime, hashlib, json, os, shutil, signal, subprocess, time
from pathlib import Path
from PIL import Image
BASE=Path(__file__).resolve().parents[2]/'local/paint-brussels'
RUNTIME=BASE/'image-edit-runtime'
PROMPT=('Paint a convincing opaque gouache study of this specific building on matte paper. Preserve its recognisable silhouette, perspective, floor count, openings and architectural gestures. Construct the building with loaded brush marks, uneven pigment coverage and warm/cool layers rather than crisp flat vector polygons. Use selective bristle breaks and softly merged or ragged paint edges; leave a few architectural accents sharp. Establish believable volume with window recesses, contact shadows and existing light/shadow masses grounded in the photographic lighting, not invented theatrical sun. Keep the atmosphere and colour relationships specific to the scene. Texture must belong to paint and paper, not a global noise or scratch overlay. No new objects, lettering, signatures or watermarks. Avoid both photorealism and a clean vector illustration.')

def sha(p):
    with Path(p).open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def load(p):return json.loads(Path(p).read_text())
def put(p,v):
    with Path(p).open('x') as f:json.dump(v,f,indent=2);f.write('\n')
    Path(p).chmod(0o600)
def prepare():
    parent_id=load(BASE/'pools/current.json')['id'];parent=load(BASE/'pools'/parent_id/'manifest.json')
    if parent['experiment'].get('substudy')!='material-painter-transfer-v1':raise ValueError('Expected reviewed transfer gallery')
    if len(parent['sources'])!=3:raise ValueError('Expected three subjects')
    root=BASE/'image-edit'/f'run-{int(time.time()*1000)}';root.mkdir(parents=True,mode=0o700);(root/'inputs').mkdir();(root/'cases').mkdir()
    sources=[];cases=[]
    for i,s in enumerate(parent['sources']):
        c=next(c for c in parent['candidates'] if c.get('treatmentId')=='material-edge-economy' and c['sourceId']==s['id'] and c['status']=='ready')
        origin=BASE/'pools'/parent_id/'candidates'/c['id']/f'r{c["revision"]}'
        photo=BASE/'pools'/parent_id/'sources'/(s['id']+'.jpg')
        assert sha(photo)==s['sha256'] and sha(origin/'render.png')==c['renderSha256'] and sha(origin/'program.js')==c['programSha256']
        for src,dst in [(photo,root/'inputs'/(s['id']+'.jpg')),(origin/'render.png',root/'inputs'/(s['id']+'-code.png'))]:shutil.copyfile(src,dst);dst.chmod(0o400)
        sources.append({'source':s,'code':c,'origin':{'poolId':parent_id,'candidateId':c['id'],'revision':c['revision']}})
        for route in ['code-qwen','photo-qwen']:
            prefix=('Image1 is a code-painted composition to finish; image2 is the original photograph, supplied only to ground the lighting, materials and architectural identity. Keep image1 composition and improve its paint surface and depth. ' if route=='code-qwen' else 'Image1 is the original photograph. Interpret it directly as a painting. ')
            cases.append({'id':s['id']+'-'+route,'sourceId':s['id'],'route':route,'seed':74011+i,'prompt':'<lora:lightning-8step:1.0> '+prefix+PROMPT,'inputs':[s['id']+'-code.png',s['id']+'.jpg'] if route=='code-qwen' else [s['id']+'.jpg']})
    pins=load(RUNTIME/'pins.json')
    if load(RUNTIME/'download-success.json').get('verified')!=len(pins):raise ValueError('Unverified runtime assets')
    for a in pins:
        if sha(RUNTIME/a['name'])!=a['sha256']:raise ValueError('Runtime asset changed '+a['name'])
    plan={'version':1,'parentPoolId':parent_id,'sources':sources,'cases':cases,'assetPins':pins,'settings':{'width':768,'height':768,'steps':8,'cfgScale':1.0,'sampler':'euler','flowShift':3,'lora':'lightning-8step','loraScale':1.0,'zeroCondT':True,'device':'Vulkan0','paramsBackend':'disk','gpuBudgetGiB':12,'memoryMaxGiB':28,'swapMaxGiB':8,'threads':8},'runtimeCommit':'465adf389f252e401257f44efb0ea49da8e4e80b','runtimeZipSha256':next(a['sha256'] for a in pins if a['name']=='runtime.zip'),'maxSeconds':2700,'maxSuccessfulEdits':6,'protocol':'Practical pipeline comparison, NOT a controlled model benchmark. Code+Qwen sees code and photo; direct Qwen sees photo. Same material/light brief, model, sampler, seed per subject and resolution. Eight-step Lightning LoRA and Q4 quantization are recorded limitations. No style adoption or training. Only code arm is JS-editable/exactly replayable; edited rasters have separate recipes and immutable cached outputs.'}
    put(root/'plan.json',plan);print(root,flush=True);return root

def command(root,case,out):
    s=load(root/'plan.json')['settings'];unit='paint-qwen-'+str(int(time.time()))+'-'+str(os.getpid())
    cli=['/models/bin/sd-cli','--diffusion-model','/models/qwen-edit-q4.gguf','--llm','/models/qwen-vl-q4.gguf','--llm_vision','/models/qwen-vl-vision-q8.gguf','--vae','/models/qwen-vae.safetensors','--lora-model-dir','/models','--lora-apply-mode','at_runtime','--backend','diffusion=Vulkan0,te=Vulkan0,vae=CPU','--params-backend','disk','--max-vram','Vulkan0=12','--mmap','--diffusion-fa','--vae-tiling','-t','8','--cfg-scale','1','--sampling-method','euler','--flow-shift','3','--model-args','qwen_image_zero_cond_t=true','--steps',str(s['steps']),'-W',str(s['width']),'-H',str(s['height']),'--seed',str(case['seed']),'-p',case['prompt'],'-o','/work/render.png']
    for image in case['inputs']:cli+=['-r','/inputs/'+image]
    return ['systemd-run','--user','--scope','--unit='+unit,'-p','MemoryHigh=24G','-p','MemoryMax=28G','-p','MemorySwapMax=8G','-p','TasksMax=96','-p','CPUQuota=800%','/usr/bin/env','-i','PATH=/usr/bin:/bin','HOME=/tmp','bwrap','--unshare-all','--die-with-parent','--new-session','--ro-bind','/usr','/usr','--ro-bind','/lib','/lib','--ro-bind','/lib64','/lib64','--ro-bind','/bin','/bin','--ro-bind','/sys','/sys','--proc','/proc','--dev','/dev','--dev-bind','/dev/dri','/dev/dri','--tmpfs','/tmp','--dir','/etc','--ro-bind','/etc/ld.so.cache','/etc/ld.so.cache','--ro-bind',str(RUNTIME),'/models','--ro-bind',str(root/'inputs'),'/inputs','--bind',str(out),'/work','--chdir','/work','--setenv','HOME','/tmp','--setenv','XDG_CACHE_HOME','/work/cache']+cli

def run(root,limit,allow_exclusive_local=False):
    available=next(int(l.split()[1])*1024 for l in Path('/proc/meminfo').read_text().splitlines() if l.startswith('MemAvailable:'))
    if not allow_exclusive_local or available<32*1024**3:raise RuntimeError('Local pilot quarantined after global OOM: explicit exclusive-local approval and at least32GiB available are required; process/GPU limits alone were insufficient')
    root=Path(root).resolve();plan=load(root/'plan.json');clock=root/'clock.json'
    if not clock.exists():put(clock,{'startedAt':time.time(),'deadline':time.time()+plan['maxSeconds']})
    done=0
    for case in plan['cases']:
        dest=root/'cases'/case['id'];dest.mkdir(exist_ok=True)
        if (dest/'result.json').exists():
            old=load(dest/'result.json');assert sha(dest/'render.png')==old['renderSha256'];continue
        if done>=limit:break
        remaining=load(clock)['deadline']-time.time()
        if remaining<30:raise TimeoutError('Overall local inference budget exhausted')
        attempts=list(dest.glob('attempt-*'));attempt=dest/f'attempt-{len(attempts)}';attempt.mkdir();args=command(root,case,attempt)
        recipe={'version':1,'kind':'image-edit-v1','route':case['route'],'sourceId':case['sourceId'],'prompt':case['prompt'],'seed':case['seed'],'settings':plan['settings'],'runtimeCommit':plan['runtimeCommit'],'assetPins':plan['assetPins'],'inputs':[{'file':f,'sha256':sha(root/'inputs'/f)} for f in case['inputs']]}
        recipe_bytes=(json.dumps(recipe,sort_keys=True,separators=(',',':'))+'\n').encode()
        (attempt/'recipe.json').write_bytes(recipe_bytes);put(attempt/'command.json',args);started=time.time();print('START',case['id'],flush=True)
        with (attempt/'native.log').open('w') as log:
            try:p=subprocess.run(args,stdout=log,stderr=subprocess.STDOUT,timeout=min(900,remaining),check=False)
            except BaseException as error:
                unit=next(v.split('=',1)[1] for v in args if v.startswith('--unit='))
                subprocess.run(['systemctl','--user','stop',unit+'.scope'],timeout=25,check=False,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
                put(attempt/'failure.json',{'error':type(error).__name__,'seconds':time.time()-started});raise
        if p.returncode or not (attempt/'render.png').exists():
            put(attempt/'failure.json',{'error':'Native edit failed','exitCode':p.returncode,'seconds':time.time()-started});raise RuntimeError('Native edit failed: '+str(attempt/'native.log'))
        with Image.open(attempt/'render.png') as im:im.load();assert im.size==(plan['settings']['width'],plan['settings']['height'])
        for f in ['recipe.json','render.png']:shutil.copyfile(attempt/f,dest/f)
        result={'status':'ready','sourceId':case['sourceId'],'route':case['route'],'renderSha256':sha(dest/'render.png'),'recipeSha256':sha(dest/'recipe.json'),'elapsedSeconds':time.time()-started,'attempt':attempt.name,'replayGuarantee':'cached raster and input/recipe hashes only; NOT JS replay or promised cross-hardware image-model determinism'}
        put(dest/'result.json',result);print('READY',case['id'],round(result['elapsedSeconds'],1),'seconds',flush=True);done+=1
    results=[load(root/'cases'/c['id']/'result.json') for c in plan['cases'] if (root/'cases'/c['id']/'result.json').exists()]
    if len(results)==6 and not (root/'success.json').exists():put(root/'success.json',{'status':'complete','results':results,'completedAt':datetime.datetime.now(datetime.timezone.utc).isoformat()})
    print('FINISHED',len(results),'/6',flush=True)

if __name__=='__main__':
    def interrupted(signum,frame):raise InterruptedError('Pilot interrupted')
    signal.signal(signal.SIGTERM,interrupted)
    p=argparse.ArgumentParser();p.add_argument('action',choices=['prepare','run']);p.add_argument('root',nargs='?');p.add_argument('--limit',type=int,default=6);p.add_argument('--allow-exclusive-local',action='store_true');a=p.parse_args()
    if a.action=='prepare':prepare()
    else:run(a.root,a.limit,a.allow_exclusive_local)
