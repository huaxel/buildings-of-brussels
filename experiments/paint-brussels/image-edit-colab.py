"""Executed on a fresh, task-owned Colab L4; inputs.zip contains only six images + plan."""
import os, sys, subprocess, zipfile, hashlib, json, time, traceback
from pathlib import Path
BASE=Path('/content/paint-qwen')
PACKAGES=['diffusers==0.37.0','transformers==4.57.3','accelerate==1.12.0','peft==0.18.0','bitsandbytes==0.49.1']

def require_zero_cond_t(transformer):
    if getattr(transformer,'zero_cond_t',False) is not True:
        raise RuntimeError('Qwen2511 requires implemented zero_cond_t; refuse unsupported library before inference')

def worker():
    import torch, diffusers, transformers, accelerate, peft, bitsandbytes
    from PIL import Image
    from diffusers import QwenImageEditPlusPipeline, QwenImageTransformer2DModel, BitsAndBytesConfig
    from huggingface_hub import hf_hub_download
    def sha(p):
        with Path(p).open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
    def put(p,v):
        with Path(p).open('x') as f:json.dump(v,f,indent=2);f.write('\n')
    plan=json.loads((BASE/'plan.json').read_text());remote=plan['remote'];out=BASE/'outputs';out.mkdir(exist_ok=True)
    assert torch.cuda.is_available();gpu=torch.cuda.get_device_name(0);assert 'L4' in gpu, f'Unexpected accelerator {gpu}'
    env={'gpu':gpu,'torch':torch.__version__,'cuda':torch.version.cuda,'diffusers':diffusers.__version__,'transformers':transformers.__version__,'accelerate':accelerate.__version__,'peft':peft.__version__,'bitsandbytes':bitsandbytes.__version__,'quantization':'transformer NF4, bfloat16 compute; text encoder bfloat16; CPU offload','seedScope':'paired per source; no cross-hardware determinism claim'}
    put(out/'environment.json',env);print('HARDWARE',gpu,'MODEL LOAD START',flush=True)
    quant=BitsAndBytesConfig(load_in_4bit=True,bnb_4bit_quant_type='nf4',bnb_4bit_compute_dtype=torch.bfloat16)
    transformer=QwenImageTransformer2DModel.from_pretrained(remote['model'],subfolder='transformer',revision=remote['revision'],quantization_config=quant,torch_dtype=torch.bfloat16,use_safetensors=True)
    require_zero_cond_t(transformer)
    env['zeroCondTImplemented']=True
    pipe=QwenImageEditPlusPipeline.from_pretrained(remote['model'],revision=remote['revision'],transformer=transformer,torch_dtype=torch.bfloat16,use_safetensors=True)
    lora=hf_hub_download(remote['loraRepo'],remote['loraFile'],revision=remote['loraRevision'])
    assert sha(lora)==remote['loraSha256'];pipe.load_lora_weights(lora,adapter_name='lightning');pipe.set_adapters('lightning',adapter_weights=1.0)
    pipe.enable_model_cpu_offload();pipe.vae.enable_tiling();pipe.set_progress_bar_config(disable=False)
    env['schedulerClass']=type(pipe.scheduler).__name__;env['schedulerConfig']=dict(pipe.scheduler.config)
    (out/'environment.json').write_text(json.dumps(env,indent=2)+'\n')
    print('MODEL READY',flush=True);results=[]
    for case in plan['cases']:
        folder=out/case['id'];folder.mkdir();inputs=[BASE/'inputs'/f for f in case['inputs']]
        input_pins=[{'file':p.name,'sha256':sha(p)} for p in inputs]
        assert all(i['sha256']==plan['inputHashes'][i['file']] for i in input_pins)
        recipe={'version':1,'kind':'image-edit-v1','route':case['route'],'sourceId':case['sourceId'],'prompt':case['prompt'],'seed':case['seed'],'settings':plan['settings'],'remoteModel':remote,'environment':env,'inputs':input_pins,'replayGuarantee':'cached raster and input/recipe hashes; NOT JS replay or promised image-model pixel determinism'}
        (folder/'recipe.json').write_text(json.dumps(recipe,sort_keys=True,separators=(',',':'))+'\n')
        images=[Image.open(p).convert('RGB') for p in inputs];start=time.time();print('START',case['id'],flush=True)
        with torch.inference_mode():
            image=pipe(image=images,prompt=case['prompt'],height=plan['settings']['height'],width=plan['settings']['width'],num_inference_steps=plan['settings']['steps'],true_cfg_scale=1.0,generator=torch.Generator(device='cpu').manual_seed(case['seed'])).images[0]
        assert image.size==(plan['settings']['width'],plan['settings']['height']);image.save(folder/'render.png')
        result={'status':'ready','sourceId':case['sourceId'],'route':case['route'],'renderSha256':sha(folder/'render.png'),'recipeSha256':sha(folder/'recipe.json'),'elapsedSeconds':time.time()-start,'replayGuarantee':recipe['replayGuarantee']}
        put(folder/'result.json',result);results.append(result);print('READY',case['id'],round(result['elapsedSeconds'],1),flush=True);torch.cuda.empty_cache()
    assert len(results)==6;put(out/'success.json',{'status':'complete','results':results,'environment':env});print('SUCCESS SIX EDITS',flush=True)

if __name__=='__main__':
    if '--worker' in sys.argv:worker()
    else:
        BASE.mkdir(exist_ok=True)
        with zipfile.ZipFile('/content/inputs.zip') as z:
            for f in z.namelist():
                p=Path(f);assert not p.is_absolute() and '..' not in p.parts
            z.extractall(BASE)
        try:
            subprocess.run([sys.executable,'-m','pip','install','--disable-pip-version-check','-q',*PACKAGES],check=True)
            subprocess.run([sys.executable,'-u','/content/pilot.py','--worker'],check=True)
        except BaseException as e:
            (BASE/'failure.json').write_text(json.dumps({'type':type(e).__name__,'message':str(e),'traceback':traceback.format_exc()})+'\n');raise
        finally:
            with zipfile.ZipFile('/content/results.zip','w',zipfile.ZIP_DEFLATED) as z:
                for p in BASE.rglob('*'):
                    if p.is_file() and ('outputs' in p.relative_to(BASE).parts or p.name=='failure.json'):z.write(p,p.relative_to(BASE))
