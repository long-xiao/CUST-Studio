(()=>{
'use strict';
const root=document.getElementById('benchmark'),q=s=>root.querySelector(s),all=s=>Array.from(root.querySelectorAll(s)),set=(s,t)=>q(s).textContent=t;
const {images,means,crops}=custStandard, number=(v,n)=>Number(v).toFixed(n), pair=(p,s,a=3,b=5)=>number(p,a)+' / '+number(s,b), signed=(v,n)=>(v<0?'−':'+')+number(Math.abs(v),n);
for(const d of means){
const line=document.createElement('div');line.className='bm-row';line.setAttribute('role','row');
[d.dataset,pair(d.bc_psnr,d.bc_ssim),pair(d.paper_psnr,d.paper_ssim,2,4),pair(d.psnr,d.ssim),signed(d.delta_psnr,4)+' / '+signed(d.delta_ssim,6)].forEach((v,i)=>{
const c=document.createElement('span');c.setAttribute('role',i?'cell':'rowheader');c.textContent=v;line.append(c)});
q('.bm-table').append(line)}
const bars=q('#bmBars');
let selected='butterfly',dataset='all',metric='psnr',z=1,x=.5,y=.5;
const current=()=>images.find(i=>i.image===selected),gain=r=>Number(r['gain_'+metric]),fmt=r=>signed(gain(r),metric==='psnr'?3:4);
function buttons(attr,v){all('['+attr+']').forEach(b=>b.setAttribute('aria-pressed',b.getAttribute(attr)===String(v)))}
function show(){
 buttons('data-pick',selected);buttons('data-case-id',selected);
 const r=current();
 const report=q('.bm-meta a'),url=new URL(report.href);
 url.searchParams.set('case',r.image);url.searchParams.set('metric',metric);report.href=url.href;
 set('#bmSet',r.dataset);set('#bmName',selected);set('#bmGain',fmt(r)+(metric==='psnr'?' dB':' SSIM'));
 const list=images.filter(v=>dataset==='all'||v.dataset===dataset).sort((a,b)=>gain(b)-gain(a));
 set('#bRank',String(list.indexOf(r)+1).padStart(2,'0')+' / '+list.length);
 set('#bDim',r.lr_w+' × '+r.lr_h+' → '+r.sr_w+' × '+r.sr_h+' px');
 q('#bTiles').innerHTML=['psnr','ssim'].map((m,j)=>{
 const lo=j?0:10,hi=j?1:45,range=hi-lo;
 const a=+r['bc_'+m],b=+r[j?'ssim_y':'psnr_y_db'];
 const pos=n=>100*(n-lo)/range;
 return '<div class="measure16"><div><b>'+(j?'SSIM':'PSNR · dB')+'</b><strong>'+signed(b-a,j?5:3)+'</strong></div><div class="axis16"><i style="left:'+pos(a)+'%;width:'+(pos(b)-pos(a))+'%"></i></div><div class="ticks16"><span>'+lo+'</span><span>'+hi+'</span></div><div class="numbers16"><span>Bicubic　'+number(a,j?5:3)+'</span><b>CUST　'+number(b,j?5:3)+'</b></div></div>'
 }).join('');
}

function chart(){
buttons('data-d',dataset);buttons('data-m',metric);
const list=images.filter(i=>dataset==='all'||i.dataset===dataset).sort((a,b)=>gain(b)-gain(a));
if(!list.some(i=>i.image===selected))selected=list[0].image;
set('#bmCount',list.length+' 张 · '+(metric==='psnr'?'ΔPSNR / dB':'ΔSSIM')+' ↓');
bars.replaceChildren();
for(const r of list){
const b=document.createElement('button');b.dataset.caseId=r.image;
b.setAttribute('aria-label',r.dataset+' '+r.image+' '+metric.toUpperCase()+' '+fmt(r));
b.innerHTML='<span>'+r.image+'</span><i><em style="width:'+(100*gain(r)/(metric==='psnr'?8:.20))+'%"></em></i><strong>'+fmt(r)+'</strong>';
b.onclick=()=>{selected=r.image;show(true);if(matchMedia('(max-width:820px)').matches)q('.bm-preview').scrollIntoView({block:'start'})};bars.append(b)
}
show(false);bars.scrollTop=0
}
all('[data-d]').forEach(b=>b.onclick=()=>{dataset=b.dataset.d;x=y=.5;chart()});
all('[data-m]').forEach(b=>b.onclick=()=>{metric=b.dataset.m;chart()});
all('[data-pick]').forEach(b=>b.onclick=()=>{selected=b.dataset.pick;if(dataset!=='all')dataset=current().dataset;x=y=.5;chart()});
chart();
})();