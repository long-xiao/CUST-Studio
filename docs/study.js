'use strict';
const order=[5,4,6,2,0,1,3],fullNames=['模拟窗框','模拟站牌','宇航员 Eileen Collins','随机颗粒','新加坡 · 旧禧街警察局','美国 · 提顿山日出','伦敦 · 特拉法加广场'];
let heroId=5,heroMode=0;
for(const id of order){
 const b=document.createElement('button');b.title=fullNames[id];b.setAttribute('aria-label',fullNames[id]);b.innerHTML='<img alt="" src="'+names[id]+'-clean-lr.png">';b.onclick=()=>{m=0;choose(id)};
 $('#gallery').append(b);
}
function hero(id,cond){
 heroId=id;heroMode=cond;
 const r=scores[id*2+cond],p=names[id]+'-'+r[1];
 $('#after').src=p+'-sr.png';$('#before').src=p+'-bc.png';
 $('#heroName').textContent=fullNames[id]+(cond?' · Q90':'');
 $('#heroScore').textContent=sign(r[6])+' dB';
 $('#heroScore').title='相对 Bicubic 的整图亮度 PSNR 增益';
 pressed('gallery',order.indexOf(id));
}

function profile(){
 const stats=layerStats[names[i]+'-'+(m?'jpeg':'clean')];
 $('#depthname').textContent=labels[i]+(m?' · Q90':' · 无新增压缩');
 $('#depthtext').textContent='在这张图上，第一块平均相距 '+stats[0][0].toFixed(2)+' 像素，第八块为 '+stats[7][0].toFixed(2)+' 像素。当前第 '+layer+' 块的前五项权重合计，按所有查询平均为 '+stats[layer-1][1].toFixed(1)+'%。';
 const hi=Math.max(...stats.map(v=>v[0]));$('#depthbars').innerHTML='';
 stats.forEach((v,n)=>{
 const b=document.createElement('button');b.setAttribute('aria-pressed',n+1===layer);b.setAttribute('aria-label','第 '+(n+1)+' 块平均距离 '+v[0]+' 像素');
 b.innerHTML='<span>'+v[0].toFixed(1)+'</span><i style="height:'+Math.max(1,70*v[0]/hi)+'%"></i><small>0'+(n+1)+'</small>';
 b.onclick=()=>{layer=n+1;read();$('#trace').scrollIntoView()};$('#depthbars').append(b)
 });
}
const qs=['无新增','Q95','Q90','Q75','Q50'],avg=qs.map((_,n)=>names.reduce((s,v,k)=>s+sweep[k*5+n][6],0)/7);
let photo=5,quality=4;
const centers=[[.46,.45],[.42,.38],[.44,.24],[.5,.5],[.53,.33],[.41,.35],[.51,.58]];
for(const id of order){let op=document.createElement('option');op.value=id;op.textContent=fullNames[id];$('#scene').append(op)}
$('#scene').onchange=e=>{photo=Number(e.target.value);chart()};
bind('qbar',n=>{quality=n;chart()});
const matrix=$('#matrix');
matrix.innerHTML='<div class="mrow title"><span>样本</span>'+qs.map(s=>'<span>'+s+'</span>').join('')+'</div>';
for(const id of [...order,-1]){
 let tr=document.createElement('div');tr.className='mrow';tr.innerHTML='<strong>'+(id<0?'七图均值':labels[id])+'</strong>';
 for(let j=0;j<5;j++){
  const val=id<0?avg[j]:sweep[5*id+j][6],el=document.createElement(id<0?'span':'button');
  el.textContent=sign(val);el.className=val<0?'negative':'positive';
  if(id>=0){el.setAttribute('aria-label',labels[id]+qs[j]+' '+val.toFixed(3)+' dB');el.title='查看对应局部效果';el.style.backgroundColor=val<0?'#ffebe5':'rgba(43,80,241,'+(.035+.16*Math.sqrt(val/9.04))+')';el.onclick=()=>{photo=id;quality=j;chart();$('#quality').scrollIntoView()}};
  tr.append(el)
 }
 matrix.append(tr)
}
function chart(){
 window.refreshStudy?.();$('#scene').value=photo;pressed('qbar',quality);
 const rows=sweep.slice(photo*5,photo*5+5),r=rows[quality],vals=rows.map(t=>t[6]),W=510,H=223;
 let max=Math.ceil(Math.max(...vals,...avg)+.1),min=-.5;
 const xx=n=>42+108*n,yy=v=>18+161*(max-v)/(max-min);
 let g='<svg viewBox="0 0 510 223" aria-label="相对插值的 PSNR 增益" role="img">';
 for(const tick of [0,max/2,max]){let t=yy(tick);g+='<path d="M42 '+t+' H474" stroke="'+(tick?'#dde2ed':'#8995af')+'"/><text x="27" y="'+(t+5)+'" text-anchor="end">'+tick+'</text>'}
 const X=xx(quality);g+='<path d="M'+X+' 8V185" stroke="#91abff" stroke-dasharray="3 3"/>';
 for(const v of [avg,vals]){g+='<polyline fill="none" points="'+v.map((u,n)=>xx(n)+','+yy(u)).join(' ')+'" '+(v===avg?'stroke="#77829a" stroke-width="2" stroke-dasharray="6 4"':'stroke="#214df4" stroke-width="3"')+'/>'}
 vals.forEach((v,n)=>{g+='<circle cx="'+xx(n)+'" cy="'+yy(v)+'" r="'+(n===quality?7:4)+'" fill="#214df4" stroke="white" stroke-width="1.7"/><text x="'+xx(n)+'" y="211" text-anchor="middle">'+qs[n]+'</text><rect data-q="'+n+'" x="'+(xx(n)-38)+'" y="0" width="76" height="223" fill="transparent"><title>'+qs[n]+' '+sign(v)+' dB</title></rect>'});
 $('#chart').innerHTML=g+'</svg>';all('#chart rect').forEach(t=>t.onclick=()=>{quality=+t.dataset.q;chart()});
 const p=names[photo]+'-'+r[1],crop=centers[photo].map(v=>Math.round(v*512)-80);
 for(const [n,id] of ['qbc','qsr','qhr'].entries()){
 const im=$('#'+id);im.src=[p+'-bc.png',p+'-sr.png',names[photo]+'-hr.png'][n];im.style.objectPosition=crop.map(v=>v/352*100+'%').join(' ');
 im.style.left=(-crop[0]/160*100)+'%';im.style.top=(-crop[1]/160*100)+'%';
 if(n<2)im.closest('figure').querySelector('span').textContent=r[n*2+2].toFixed(3)+' dB'
 }
 $('#qsummary').innerHTML=qs[quality]+'　当前图 <b>'+sign(r[6])+' dB</b>　七图平均 '+sign(avg[quality])+' dB';
 $('#region').textContent='同一 160 × 160 局部，左上角 '+pos(...crop)+'。分数按整图裁边后计算。';
}
all('.pairs img').forEach(im=>{const f=document.createElement('div');im.replaceWith(f);f.append(im)});
show(true);hero(6,0);chart();
