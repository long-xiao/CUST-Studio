"""Verify exported image/map checksums and summary rows. Requires Python 3.9+ only."""
from pathlib import Path
import json, csv, math, hashlib, statistics, base64, struct
base = Path(__file__).resolve().parent
site = base/'site' if (base/'site/index.html').is_file() else base
def read(name):
    return (site/name).read_text(encoding='utf-8-sig')
def table(name):
    return list(csv.DictReader(read(name).splitlines()))
m, v = json.loads(read('manifest.json')), json.loads(read('validation.json'))
h = dict(m['png'])
assert len(h) == 112 and v['total_queries'] == 1835008
for key,r in v['experiments'].items():
    assert r['max_abs_diff'] == 0 and len(r['layers']) == 8
    for block in r['layers']:
        assert block['masked_nonzero'] == 0
        h[f"maps/{key}-{block['layer']}.js"] = block['sha256']
assert len(h) == 224
for file,digest in h.items():
    assert hashlib.sha256((site/file).read_bytes()).hexdigest() == digest, file
print('112 PNG and 112 attention files verified')
q = table('quality.csv')
assert len(q) == 35 and len({r['case'] for r in q}) == 7
for cond in ['none','95','90','75','50']:
    sub = [r for r in q if r['condition']==cond]
    assert len(sub)==len({r['case'] for r in sub})==7
    vals = []
    for r in sub:
        d = float(r['cust_psnr'])-float(r['bc_psnr'])
        assert abs(d-float(r['delta_psnr']))<1e-6
        assert abs(float(r['cust_ssim'])-float(r['bc_ssim'])-float(r['delta_ssim']))<1e-6
        vals.append(d)
    print(cond, round(statistics.mean(vals),6),'dB, lower PSNR:',sum(a<0 for a in vals))
rows=table('layers.csv')
assert len(rows)==len({(r['input'],r['block']) for r in rows})==112
for r in rows:
    k=r['input']+'-'+r['block']
    raw=base64.b64decode(read('maps/'+k+'.js').split("'")[3],validate=True)
    assert len(raw)==16384*22
    total=mass=keys=0
    for idx,words in enumerate(struct.iter_unpack('<11H',raw)):
        y,x=divmod(idx,128)
        py,px=divmod(words[1],160)
        assert py<160
        total+=math.hypot(min(py,254-py)-y,min(px,254-px)-x)
        mass+=sum(words[2::2])
        keys+=words[0]>>8
    for val,col in zip([total,mass*100/65535,keys],list(r)[2:]):
        assert abs(val/16384-float(r[col]))<=0.0005001, (k,col)
print('112 layer summaries independently recomputed from all 1835008 query records')

out=site
pts=json.loads(read("window.json"))["points"]
assert len(pts)==3
assert read('window-data.js').strip()=='const windowTrace='+read('window.json')+'.points;'

buf=base64.b64decode((out/'maps/facade-clean-4.js').read_text().split("'")[3])
for q in pts:
    x,y=q['x'],q['y']
    line=struct.unpack_from('<11H',buf,22*(y*128+x))
    assert q['id']==line[0]%256 and len(q['keys'])==line[0]>>8
    assert len(q['scores'])==100 and q['scores'].index(max(q['scores']))==q['id']
    assert set(map(tuple,q['group']))=={(a,b) for b in range(80) for a in range(80) if buf[22*(b*128+a)]==q['id']}
    assert len(set(k[3] for k in q['keys']))==len(q['keys'])
    for j,(a,b,w,slot) in enumerate(q['keys'][:5]):
        assert b*160+a==line[1+2*j] and abs(w-line[2+2*j]/65535)<1/65535

    assert abs(sum(k[2] for k in q['keys'])-1)<2e-6
print('3 lesson points, group memberships, scores, top five and attention sums verified')
assert not (site/'model.js').exists() and not list((site/'benchmark').glob('*.png'))
data=json.loads(read('benchmark/results.js').strip().removeprefix('const custStandard=').removesuffix(';'))
for key,fn,n in [('images','images',19),('means','summary',2)]:
    rows=table('benchmark/CUST-'+fn+'.csv')
    assert len(rows)==4*n
    assert [r for r in rows if r['setting']=='run1' and r['branch']=='params']==data[key]
assert len(data['hashes'])==57
for r in data['images']:
    name=r['image']
    x,y=data['crops'][name]
    assert 4<=x<=int(r['sr_w'])-164 and 4<=y<=int(r['sr_h'])-164
    for metric,key in [('psnr','psnr_y_db'),('ssim','ssim_y')]:
        gain=float(r[key])-float(r['bc_'+metric])
        assert gain>0 and abs(gain-float(r['gain_'+metric]))<1e-10
for row in data['means']:
    group=[r for r in data['images'] if r['dataset']==row['dataset']]
    assert len(group)==int(row['n'])
    for k,col in [('psnr','psnr_y_db'),('ssim','ssim_y'),('bc_psnr','bc_psnr'),('bc_ssim','bc_ssim')]:
        avg=statistics.mean(float(i[col]) for i in group)
        assert abs(avg-float(row[k]))<1e-10
        if not k.startswith('bc_'):
            assert abs(avg-float(row['paper_'+k])-float(row['delta_'+k]))<1e-10
import re,zipfile
html=read('index.html')
for f in re.findall(r'(?:src|href)="([^"]+)"',html):
    if f.startswith('#'): assert 'id="'+f[1:]+'"' in html, f
    elif not f.startswith(('https:','http:','data:')): assert (site/f).is_file(),f
report=read('benchmark/CUST-benchmark.html')
for page in [html,report]:
    assert page.count('id="langSwitch"')==1
for name in ['locale.css','locale.js']:
    assert '"../'+name+'"' in report
assert 'Switch to English' in read('locale.js') and '切换到中文' in read('locale.js')
print('Verified language assets in home and report')

sweep=json.loads(read('scores.js').split('const sweep=')[1].strip().rstrip(';'))
original=table('quality.csv')
assert len(sweep)==len(original)==35
for a,b in zip(sweep, original):
    assert a[0]==b['case'] and a[1]=={'none':'clean','90':'jpeg'}.get(b['condition'],'q'+b['condition'])
    assert abs(float(b['delta_psnr'])-a[6])<1e-7
for row in table('jpeg-summary.csv'):
    gains=[float(x['delta_psnr']) for x in original if x['condition']==row['condition']]
    assert len(gains)==7 and abs(statistics.mean(gains)-float(row['mean_db']))<1e-8
    assert abs(statistics.median(gains)-float(row['median_db']))<1e-8
    assert sum(x>0 for x in gains)==int(row['wins'])
assert html.count('data-node=')==5 and html.count('data-b=')==8 and html.count('data-stat=')==3
assert 'selectedImage' in report and 'v10.js' in html
print('Verified all 35 JPEG gains, V10 controls')
# V11
hashes=json.loads(read('lab/hashes.json'))
assert len(hashes)==360
for file,digest in hashes.items():
    raw=(site/'lab'/file).read_bytes()
    assert hashlib.sha256(raw).hexdigest()==digest,file
    if file.endswith('.png'):assert struct.unpack('>II',raw[16:24])==(160,160)
metrics,stats=table('lab/metrics.csv'),table('lab/summary.csv')
assert len(metrics)==650 and len(stats)==24
web=json.loads(read('lab/data.js').strip().removeprefix('const labData=').removesuffix(';'))
assert stats==web['stats']
assert [{k:v for k,v in r.items() if k not in ['sha256','instrumented_ms','dataset']} for r in metrics if r['dataset']=='Seven']==web['images']
assert all(r['filename'] in hashes and r['filename'][:-4]+'-err.png' in hashes and r['case']+'-ref.png' in hashes for r in web['images'])
def close(x,y):assert abs(float(x)-float(y))<1e-10,(x,y)
def mean(rs,key):return statistics.mean(float(r[key]) for r in rs)
for ds,n in [('Seven',7),('Set5',5),('Set14',14)]:
    sub=[r for r in metrics if r['dataset']==ds]
    orig={r['case']:r for r in sub if r['mode']=='original'}
    assert len(orig)==n and len(sub)==25*n
    if ds!='Seven':
        assert {k:r['sha256'] for k,r in orig.items()}=={r['image']:r['output_sha256'] for r in data['images'] if r['dataset']==ds}
    for r in sub:
        o=orig[r['case']]
        for a,b in [('psnr_y','d_psnr'),('ssim_y','d_ssim')]:close(float(r[a])-float(o[a]),r[b])
    for mode,seeds in [('uniform',['0']),('shuffle',list(map(str,range(2026,2031))))]:
        for scope in ['all','1','4','8']:
            def matches(r):return r['dataset']==ds and r['mode']==mode and r['scope']==scope
            s,=filter(matches,stats)
            g=list(filter(matches,sub))
            assert int(s['n_images'])==n and int(s['n_seeds'])==len(seeds)
            assert len(g)==n*len(seeds) and {(r['case'],r['seed']) for r in g}=={(c,k) for c in orig for k in seeds}
            vals=[mean([r for r in g if r['case']==c],'d_psnr') for c in orig]
            avgs=[mean([r for r in g if r['seed']==k],'d_psnr') for k in seeds]
            close(s['mean_db'],statistics.mean(vals))
            close(s['median_db'],statistics.median(vals))
            close(s['mean_ssim_delta'],mean(g,'d_ssim'))
            assert int(s['lower'])==sum(v<0 for v in vals)
            close(s['seed_mean_min'],min(avgs))
            close(s['seed_mean_max'],max(avgs))
            if len(avgs)>1:close(s['seed_mean_sd'],statistics.stdev(avgs))
            else:assert s['seed_mean_sd']==''
print('Verified V11 reported metrics, 357 crops/maps, 650 scores and 24 summaries')
paired=json.loads(read('paired-data.js').removeprefix('const custPaired=').rstrip(';\n'))
assert set(paired)=={'Seven','Set5','Set14'}
pair_count=0
for ds,group in paired.items():
    assert set(group)=={r['case'] for r in metrics if r['dataset']==ds}
    for case,blocks in group.items():
        assert len(blocks)==4
        for scope,values in zip(('all','1','4','8'),blocks):
            actual={int(r['seed']):float(r['d_psnr']) for r in metrics if (r['dataset'],r['case'],r['scope'])==(ds,case,scope)}
            assert values==[actual[k] for k in [0,2026,2027,2028,2029,2030]]
            pair_count+=1
    for idx in range(4):
        n=sum(c[idx][0]<statistics.mean(c[idx][1:]) for c in group.values())
        if ds=='Set14':assert n==[14,11,11,13][idx]
assert pair_count==104
order=['whole','architecture','method','trace','benchmark','intervention','quality','results','try','resources']
parts=[html.index('id="'+name+'"') for name in order]
assert parts==sorted(parts)
assert len(re.findall(r' id="([^"]+)"',html))==len(set(re.findall(r' id="([^"]+)"',html)))
print('Verified V12 reading order, 104 uniform changes, 520 individual shuffle scores and Set14 counts')

motion=json.loads(read('motion-data.js').strip().removeprefix('const motionData=').removesuffix(';'))
perm,ids=motion['order'],motion['ids']
assert sorted(perm)==list(range(6400)) and ids==sorted(ids)
for a,i in enumerate(perm):
    words=struct.unpack_from('<11H',buf,22*(i//80*128+i%80))
    assert words[0]%256==ids[a]
    first=a//64*64-32
    cand=[perm[j] for j in range(max(first,0),min(first+128,6400)) if ids[j]==ids[a]]
    assert len(cand)==words[0]>>8
    assert set(words[1::2])-{65535} <= {p//80*160+p%80 for p in cand}
for q in pts:
    rank=perm.index(q['x']+80*q['y'])
    start=rank//64*64-32
    slots={s:perm[start+s] for s in range(128) if ids[start+s]==q['id']}
    assert slots=={slot:80*y+x for x,y,w,slot in q['keys']}
animation=read('CUST-motion.html')
for f in ['window-data.js','motion-data.js','motion.js','motion.css']:
    assert read(f).strip() in animation
for f in ['facade-clean-lr','facade-clean-bc','facade-clean-sr','facade-hr']:
    assert base64.b64encode((site/(f+'.png')).read_bytes()).decode() in animation
print('V13 verified 6400 positions, candidate counts, top keys, A/B/C exact valid slots, standalone trace and image bytes')


v14=json.loads(read('study14/values.js').strip().removeprefix('const v14data=').removesuffix(';'))
u14=table('study14/Urban100.csv')
assert len(u14)==100 and len(v14['urban']['images'])==100
uavg=table('study14/urban-mean.csv')[0]
def near14(a,b):
    assert abs(float(a)-float(b))<1e-11,(a,b)
for j,(r,s) in enumerate(zip(u14,v14['urban']['images']),1):
    assert r['image']==s['image']=='img%03d'%j
    assert int(r['down_max'])==0 and float(r['down_mae'])==0
    assert all(0<=int(r[k])-4*int(r[k[1]])<4 for k in ['lw_hr','lh_hr'])
    for k in ('psnr','ssim'):
        assert float(r[k])>float(r['bc_'+k])
    for k in ('lr','hr','sr'):assert re.fullmatch('[0-9a-f]{64}',r[k])
    for k in ('psnr','ssim','bc_psnr','bc_ssim','w','h'):near14(r[k],s[k])
means={k:statistics.mean(float(r[k]) for r in u14) for k in ('psnr','ssim','bc_psnr','bc_ssim')}
means.update(median_ms=statistics.median(float(r['ms']) for r in u14),peak_mib=max(float(r['peak_mib']) for r in u14),max_downsample_error=0)
for k,x in means.items():
    near14(x,uavg[k]);near14(x,v14['urban']['mean'][k])
for k,x in [('psnr',26.60),('ssim',.7995)]:
    near14(x,uavg['paper_'+k]);near14(means[k]-x,uavg['difference_'+('db' if k=='psnr' else k)])
raw=table('study14/all.csv')
old=table('lab/metrics.csv')
assert len(raw)==1898 and raw[:650]==[dict(r,strength='0' if r['mode']=='original' else '100',source='V11') for r in old]
assert all(r['source']=='V14' and re.fullmatch('[0-9a-f]{64}',r['sha256']) for r in raw[650:])
labels=('dataset','case','mode','scope','strength','seed')
rr={tuple(r[k] for k in labels):r for r in raw}
sum14=table('study14/summary.csv')
ss={(r['dataset'],r['mode'],r['block'],r['strength']):r for r in sum14}
assert len(rr)==1898 and len(ss)==len(sum14)==72
for ds,n in [('Seven',7),('Set5',5),('Set14',14)]:
    views=v14['profiles'][ds]
    assert len(views)==n and all(len(a)==12 for a in views.values())
    for j in range(12):
        blk=str(j+1) if j<8 else 'all'
        power='100' if j<8 else str((j-7)*25)
        for i,mode in enumerate(('uniform','shuffle')):
            z=ss[ds,mode,blk,power]
            seeds=[0] if not i else range(2026,2031)
            assert int(z['seeds'])==len(seeds) and int(z['n'])==n
            for m,k in enumerate(('psnr','ssim')):
                vals=[]
                for c,view in views.items():
                    base14=float(rr[ds,c,'original','none','0','0'][k+'_y'])
                    dif=[]
                    for seed in seeds:
                        row=rr[ds,c,mode,blk,power,str(seed)]
                        d=float(row[k+'_y'])-base14
                        near14(d,row['d_'+k]);dif.append(d)
                    vals.append(statistics.mean(dif))
                    near14(vals[-1],view[j][i][m])
                name='ssim' if m else 'db'
                near14(statistics.mean(vals),z['mean_'+name])
                assert sum(x<0 for x in vals)==int(z['lower_'+name])
print("Verified 100 Urban100 scores, 1898 records, 72 summaries and all chart data")
# Cross-check the exact source modules that the browser receives.
css='style.css paper.css lesson.css live.css standard.css locale.css v10.css lab/lab.css twelve.css motion.css study14/figures.css viewer.css'.split()
js='scores.js data.js layers.js window-data.js benchmark/results.js lab/data.js paired-data.js motion-data.js study14/values.js'.split()
for dest,names,sep in [('layout.css',css,'\n'),('records.js',js,'\n;\n')]:
    assert read(dest).strip()==sep.join(read(n).strip() for n in names)
    assert html.count('"'+dest+'"')==1
for n in ['viewer15','fromHero','fromJpeg','fromTrace','fLoss','fGood','fStage','fCut','fBase','fQuality']:
    assert html.count('id="'+n+'"')==1
for r in sweep:
    for f in (r[0]+'-hr.png',r[0]+'-'+r[1]+'-bc.png',r[0]+'-'+r[1]+'-sr.png'):
        assert struct.unpack('>II',(site/f).read_bytes()[16:24])==(512,512)
for r in [sweep[29],sweep[34]]:
    assert ('%+.3f dB'%r[6]).replace('-','−') in html

assert '10.1007/978-3-032-37624-4_26' in html and 'pick16' in html
assert (site/'CUST-LICENSE.txt').read_text(encoding='utf-8-sig').startswith('MIT License')
assert (site/'.nojekyll').exists()
assert not any((site/n).exists() for n in ['CUST-x4-offline.html','model.js'])
assert 'model.js' not in read('live.js') and 'crypto.subtle.digest' in read('live.js')
assert 'CUST_WEIGHTS=' not in read('records.js')
assert len(list((site/'lab').glob('*.png')))==357
assert len(list(site.glob('*.png')))==112
assert not list((site/'study14').glob('*.png'))
# Compare both measures at Q50 with the downloadable paired records.
q50 = {row["case"]: row for row in table("quality.csv") if row["condition"] == "50"}
assert len(q50) == 7
for index, measure, expected in [(6, "psnr", 2), (7, "ssim", 3)]:
    key = "delta_" + measure
    assert sum(float(row[key]) > 0 for row in q50.values()) == expected
    for row in sweep:
        if row[1] == "q50":
            assert row[index] == float(q50[row[0]][key])
assert float(q50["grain"]["delta_psnr"]) < 0 < float(q50["grain"]["delta_ssim"])
assert 'id="metric22"' in html and 'src="metric22.js"' in html
print("JPEG Q50: 2/7 positive PSNR differences, 3/7 positive SSIM differences")
assert html.count('id="facts23"') == 1
assert all(mark in html for mark in ['<b>119</b>', '&lt; 0.01 <small>dB', '<b>1,898</b>'])
assert len(table("study14/all.csv")) == 1898
# Contrast each dataset average with the printed precision of Table 2.
for ds, count, paper in [("Set5", 5, 32.46), ("Set14", 14, 28.85), ("Urban100", 100, 26.60)]:
    if ds == "Urban100":
        scores = [float(row["psnr"]) for row in table("study14/Urban100.csv")]
    else:
        scores = [float(row["psnr_y_db"]) for row in table("benchmark/CUST-images.csv")
                  if (row["dataset"], row["setting"], row["branch"]) == (ds, "run1", "params")]
    difference = statistics.mean(scores) - paper
    assert len(scores) == count and abs(difference) < 0.01
    assert ds + "　" + f"{difference:+.4f} dB".replace("-", "−") in html
for f in read('SHA256SUMS').splitlines():
    digest,name=f.split('  ',1)
    pp=(site/name).resolve()
    assert site.resolve() in pp.parents and pp.is_file()
    assert hashlib.sha256(pp.read_bytes()).hexdigest()==digest,name
print('Web edition validated. Numerical checks use saved scores. No training, inference or network access.')

