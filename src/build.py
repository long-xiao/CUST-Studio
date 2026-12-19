"""Run from source folder. No installs or network access."""
import os,sys,subprocess,shutil,hashlib
from pathlib import Path
here=Path(__file__).resolve().parent
os.chdir(here)
base=here.parent
project=base.parent
scratch=base/'temp'
scratch.mkdir(exist_ok=True)
for name in ['TMP','TEMP','PYINSTALLER_CONFIG_DIR','TORCH_HOME','CUDA_CACHE_PATH','XDG_CACHE_HOME']:
    os.environ[name]=str(scratch)
os.environ['PYTHONDONTWRITEBYTECODE']='1'
os.environ['PYTHONNOUSERSITE']='1'
libs=[str(p) for p in [project/'runtime',project/'deps'] if p.is_dir()]
os.environ['PYTHONPATH']=os.pathsep.join(libs)
name='CUST Studio'
target=base/'dist'/name
if target.exists():raise SystemExit('Existing package, choose a fresh parent folder before building')
weight=here/'models/cust_small_x4.pth'
if not weight.is_file() or hashlib.sha256(weight.read_bytes()).hexdigest()!='0c7f4fe58b6819e2f1e23b8af293d2bde734f9e7327ec6bf5739f16b41cfab29':
    raise SystemExit('Expected original Small x4 weights in models/')
cmd=[sys.executable,'-B','-m','PyInstaller','--onedir','--windowed','--noupx','--name',name,
     '--workpath',str(base/'work'),'--distpath',str(base/'dist'),'--specpath',str(base/'work'),
     '--exclude-module','matplotlib','--exclude-module','scipy','--exclude-module','pandas',
     '--exclude-module','torchvision','--exclude-module','IPython','--exclude-module','pytest',
     '--exclude-module','tensorflow','--exclude-module','cv2','--exclude-module','notebook',
     '--collect-submodules','einops','--copy-metadata','torch','--copy-metadata','einops',str(here/'studio.py')]
subprocess.run(cmd,check=True)
for key in ['samples','docs','models']:
    shutil.copytree(here/key,target/key)
for key in ['README.md','README.html','CUST-LICENSE.txt','THIRD_PARTY.md']:
    if (here/key).exists():shutil.copy2(here/key,target/key)
web=here/'research'
if not web.exists():web=project/'stage16'/'site'
if (web/'index.html').is_file():shutil.copytree(web,target/'research')
print('DONE',target,flush=True)
