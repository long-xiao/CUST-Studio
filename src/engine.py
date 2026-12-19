"""Local CUST Small x4 worker. GUI owns all Tk objects."""
import hashlib, io, json, os, time, sys, threading, math
from pathlib import Path
from PIL import Image, ImageOps
FROZEN = getattr(sys, 'frozen', False)
HOME = Path(sys.executable if FROZEN else __file__).resolve().parent
WEIGHT = 'cust_small_x4.pth'
SHA = '0c7f4fe58b6819e2f1e23b8af293d2bde734f9e7327ec6bf5739f16b41cfab29'
CONFIG = dict(dim=30, upscaling_factor=4, patch_size=[12,14,16,18]*2, window_size=8, group_size=10)
LIMIT = 4096 * 2160
class Stopped(Exception): pass

def read_image(path):
    with Image.open(path, formats=['PNG','JPEG','WEBP','BMP']) as raw:
        w,h=raw.size
        if w*h>LIMIT or max(w,h)>8192:
            raise ValueError('输入超过 8,847,360 像素或单边超过 8192 px，请先裁剪')
        if getattr(raw,'is_animated',False): raise ValueError('请先导出静态单帧')
        im=ImageOps.exif_transpose(raw)
        if 'A' in im.getbands() or 'transparency' in im.info:
            rgba=im.convert('RGBA')
            im=Image.new('RGB',rgba.size,'white')
            im.paste(rgba,mask=rgba.getchannel('A'))
        im=im.convert('RGB')
        im.info.clear()
        return im

def degrade(im,quality):
    if not quality: return im
    buf=io.BytesIO()
    im.save(buf,'JPEG',quality=quality,subsampling=0)
    buf.seek(0)
    with Image.open(buf) as j: return j.convert('RGB')

def unique_png(folder, stem, image):
    for i in range(10000):
        path=folder/(stem+('' if not i else '_'+str(i))+'.png')
        try: f=path.open('xb')
        except FileExistsError: continue
        try:
            with f: image.save(f,'PNG',compress_level=3)
        except Exception:
            path.unlink(missing_ok=True)
            raise
        return path
    raise FileExistsError('同名文件过多')

class Engine:
    def __init__(self):
        self.model=None
        self.device=None

    def load(self,choice):
        import torch
        from cust_net import CUSTNet
        gpu=torch.cuda.is_available()
        if choice=='cuda' and not gpu: raise RuntimeError('CUDA 不可用，请检查驱动或选择 CPU')
        device=('cuda' if gpu else 'cpu') if choice=='auto' else choice
        if self.model is None:
            weight=HOME/'models'/WEIGHT
            if not weight.is_file(): raise FileNotFoundError('缺少 models/'+WEIGHT+'，请查看 README')
            b=weight.read_bytes()
            if hashlib.sha256(b).hexdigest()!=SHA: raise ValueError('权重 SHA-256 不符，已拒绝加载')
            torch.manual_seed(0)
            torch.set_num_threads(min(8,os.cpu_count() or 1))
            torch.backends.cudnn.benchmark=False
            torch.backends.cudnn.allow_tf32=False
            torch.backends.cuda.matmul.allow_tf32=False
            model=CUSTNet(**CONFIG)
            model.load_state_dict(torch.load(io.BytesIO(b),map_location='cpu',weights_only=True)['params'],strict=True)
            self.model=model.eval()
        if self.device!=device:
            self.device=None
            self.model.to(device)
            self.device=device
            if device=='cpu' and gpu: torch.cuda.empty_cache()
        self.name=torch.cuda.get_device_name(0) if device=='cuda' else 'CPU'
        self.torch=torch.__version__
        return self.name

    def patch(self,part):
        import numpy as np, torch
        a=np.array(part)
        h,w=a.shape[:2]
        # Reflect padding in the network needs both axes >40. Keep all real pixels.
        if min(w,h)<48: a=np.pad(a,((0,max(0,48-h)),(0,max(0,48-w)),(0,0)),mode='edge')
        with torch.inference_mode():
            t=torch.from_numpy(a).permute(2,0,1)[None].contiguous().float().to(self.device)/255
            out=self.model(t)[0,:,:4*h,:4*w]
            if not torch.isfinite(out).all(): raise RuntimeError('输出含非有限值')
            return Image.fromarray(out.clamp(0,1).mul(255).round().byte().permute(1,2,0).cpu().numpy())

    def upscale(self,im,tile,stop,progress):
        w,h=im.size
        if not tile and w*h>1024**2: raise ValueError('整图模式限 1,048,576 像素，请选择分块')
        step=tile or max(w,h)
        n=math.ceil(w/step)*math.ceil(h/step)
        if n==1:
            out=self.patch(im)
            progress(1,1)
            return out
        result=Image.new('RGB',(w*4,h*4))
        i=0
        for y in range(0,h,step):
            for x in range(0,w,step):
                if stop.is_set(): raise Stopped()
                r,b=min(x+step,w),min(y+step,h)
                left,top=max(0,x-40),max(0,y-40)
                # Include neighboring context on all available sides, then discard it.
                area=im.crop((left,top,min(w,r+40),min(h,b+40)))
                pred=self.patch(area)
                center=pred.crop(((x-left)*4,(y-top)*4,(r-left)*4,(b-top)*4))
                result.paste(center,(x*4,y*4))
                i+=1
                progress(i,n)
        return result

    def run(self,paths,dest,choice,tile,q,stop,emit):
        import datetime
        dest.mkdir(parents=True,exist_ok=True)
        stamp=datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
        log=dest/('CUST-'+stamp+'.jsonl')
        with log.open('x',encoding='utf8') as f:
            for idx,path in enumerate(paths):
                if stop.is_set(): break
                rec=dict(index=idx+1,input=path.name,tile=tile,halo=40,jpeg=q,device=self.name,
                         torch=self.torch,weights_sha256=SHA,version='1.0.0',scale=4)
                try:
                    t=time.perf_counter()
                    im=degrade(read_image(path),q)
                    rec['size']=im.size
                    sr=self.upscale(im,tile,stop,lambda i,n:emit('progress',idx,i,n))
                    if stop.is_set(): raise Stopped()
                    out=unique_png(dest,path.stem+('_Q'+str(q) if q else '')+'_CUSTx4',sr)
                    rec.update(output=out.name,output_size=sr.size,seconds=round(time.perf_counter()-t,3))
                    # Keep only a bounded preview in RAM, not the batch of full outputs.
                    sr.thumbnail((2048,2048),Image.Resampling.LANCZOS)
                    emit('result',idx,im,sr,out,rec)
                except Stopped:
                    rec['cancelled']=True
                except Exception as e:
                    rec['error']=str(e)
                    emit('error',idx,str(e))
                f.write(json.dumps(rec,ensure_ascii=False)+'\n')
                f.flush()
        return log
