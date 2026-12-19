"""Produce a second tree. Skip only identical top-level DLLs already packaged in torch/lib."""
from pathlib import Path
import hashlib,shutil,sys
root=Path(__file__).resolve().parent.parent
def digest(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').digest()
raw=root/'dist'/'CUST Studio'
final=root/'release'/'CUST Studio'
if final.exists():raise SystemExit('Choose a fresh release directory')
core=raw/'_internal'
def ignore(d,names):
    if Path(d)!=core:return []
    drops=[]
    for p in sorted(core.glob('*.dll')):
        twin=core/'torch'/'lib'/p.name
        if twin.is_file() and p.stat().st_size==twin.stat().st_size and digest(p)==digest(twin):
            drops.append(p.name)
            print('Already present in torch/lib',p.name,p.stat().st_size)
    return drops
shutil.copytree(raw,final,ignore=ignore)
print('Bytes',sum(f.stat().st_size for f in final.rglob('*') if f.is_file()))
