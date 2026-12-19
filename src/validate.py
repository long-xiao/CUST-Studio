from pathlib import Path
import sys, json, math, threading, statistics, time
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root))
from engine import *
import numpy as np

def run(tmp):
    tmp.mkdir(parents=True,exist_ok=False)
    e=Engine()
    r={}
    r['device']=e.load('auto')
    r['torch']=e.torch
    ref=read_image(HOME/'samples/portrait.png')
    g=e.patch(ref)
    r['portrait_raw_sha256']=hashlib.sha256(g.tobytes()).hexdigest()
    golden=HOME.parent.parent/'results'/'CUST.png'
    if golden.exists():
        r['first_run_identical']=g.tobytes()==Image.open(golden).tobytes()
        assert r['first_run_identical']
    def measure(a,b):
        assert a.size==b.size
        d=np.array(a,dtype=np.float32)-np.array(b,dtype=np.float32)
        return dict(mae=float(np.abs(d).mean()),max_error=int(np.abs(d).max()),changed_pixels=int((d!=0).any(2).sum()))
    street=read_image(HOME/'samples/street.png')
    mountain=read_image(HOME/'samples/mountain.png')
    assert street.size==(128,128)
    slide=Image.new('RGB',(371,235))
    for j in range(2):
        for i,src in enumerate([street,mountain,ref]):
            slide.paste(src,(128*i,128*j))
    stop=threading.Event()
    def task(im,tile):return e.upscale(im,tile,stop,lambda *a:None)
    whole=task(slide,0)
    tiled=task(slide,160)
    r['tile160_vs_whole_371x235']=measure(tiled,whole)
    assert tiled.size==(1484,940)
    r['single_tile_vs_whole']=measure(task(slide,480),whole)
    assert not r['single_tile_vs_whole']['max_error']
    small=Image.new('RGBA',(7,11),(0,0,0,0))
    small.save(tmp/'透明.png')
    tiny=read_image(tmp/'透明.png')
    assert tiny.getpixel((0,0))==(255,255,255) and task(tiny,320).size==(28,44)
    bad=tmp/'broken.png';bad.write_bytes(b'notpng')
    keep=tmp/'street_Q50_CUSTx4.png'; keep.write_bytes(b'keep')
    events=[]
    e.run([bad,HOME/'samples/street.png'],tmp,'auto',320,50,stop,lambda *a:events.append(a[0]))
    assert keep.read_bytes()==b'keep' and events==['error','progress','result']
    assert (tmp/'street_Q50_CUSTx4_1.png').is_file()
    r['batch_collision_and_error']=True
    try:
        e.upscale(slide,160,stop,lambda *a:stop.set())
        raise AssertionError()
    except Stopped:r['cancel']=True
    stop.clear()
    if e.device=='cuda':
        import torch
        torch.cuda.reset_peak_memory_stats()
        start=time.perf_counter()
        hd=task(slide.resize((1920,1080)),320)
        assert hd.size==(7680,4320)
        r['hd']={'seconds':round(time.perf_counter()-start,3),'peak_MiB':round(torch.cuda.max_memory_allocated()/2**20,1),'size':hd.size}
        del hd
        e.load('cpu')
        r['cpu_vs_cuda_portrait']=measure(e.patch(ref),g)
    print(json.dumps(r,indent=2))
    (tmp/'validation.json').write_text(json.dumps(r,indent=2),encoding='utf8')
if __name__=='__main__':run(Path(sys.argv[1]))
