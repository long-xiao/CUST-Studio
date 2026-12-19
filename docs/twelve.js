(()=>{
'use strict';
const get=k=>document.getElementById(k), put=(k,t)=>get(k).textContent=t, qa=s=>[...document.querySelectorAll(s)];
const click=s=>document.querySelector(s).click();
const demo={street:'街道路牌',facade:'重复窗框',type:'站牌细字',portrait:'人像发丝',grain:'随机颗粒',shutters:'彩窗建筑',tetons:'山景'};
const signed=v=>(v<0?'−':'+')+Math.abs(v).toFixed(4);
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const groups=['all','1','4','8'];
let ds='Set14',block='all',selected='monarch',rows=[];
function details(){
 const r=rows.find(r=>r.name===selected);
 for(const b of qa('#pRows button'))b.setAttribute('aria-pressed',String(b.dataset.point===selected));
 const seven=ds==='Seven';
 get('pCrop').hidden=!seven;get('pDim16').hidden=seven;
 if(seven)get('pCrop').src='lab/'+selected+'-ref.png';
 else{get('pCrop').removeAttribute('src');const im=custStandard.images.find(v=>v.image===selected);put('pDim16',im.sr_w+' × '+im.sr_h)}
 put('pRef16',seven?'高清参考局部':'测试图像尺寸');
 put('pName',demo[selected]||selected);
 put('pSet',seven?'演示七图':ds);
 put('pSelU',signed(r.u));put('pSelS',signed(r.s));
 put('pGap',signed(r.u-r.s)+' dB');
 get('pSeeds').innerHTML=r.seeds.map((v,i)=>'<span><small>'+(2026+i)+'</small><b>'+signed(v)+'</b></span>').join('');
 const jump=get('pJump');
 jump.href=seven?'#labVisual':'#benchmark';
 jump.textContent=seven?'查看该图的干预热图 ↓':'查看该图的基准对比 ↑';
}
get('pJump').onclick=e=>{
 e.preventDefault();
 if(ds==='Seven'){
  click('[data-lcase="'+selected+'"]');click('[data-scope="'+block+'"]');click('[data-intervene="uniform"]');click('[data-map="1"]');click('[data-lzoom="1"]');
  get('heatReturn').hidden=false;get('labVisual').scrollIntoView();
 }else{
  click('[data-d="'+ds+'"]');click('[data-case-id="'+selected+'"]');
  get('pairReturn').hidden=false;document.querySelector('.bm-preview').scrollIntoView();
 }
};
function draw(){
 rows=Object.entries(custPaired[ds]).map(([name,a])=>{
  const [u,...seeds]=a[groups.indexOf(block)];
  return {name,u,seeds,s:avg(seeds)}
 }).sort((a,b)=>a.u-b.u);
 if(!rows.some(r=>r.name===selected))selected=rows[0].name;
 for(const b of qa('[data-set]'))b.setAttribute('aria-pressed',String(b.dataset.set===ds));
 for(const b of qa('[data-range]'))b.setAttribute('aria-pressed',String(b.dataset.range===block));
 const ext=rows.flatMap(r=>[r.u,r.s]),lo=Math.min(0,...ext),hi=Math.max(0,...ext),span=Math.max(.00001,hi-lo);
 const left=lo-.04*span,right=Math.max(hi+.05*span,.11*span);
 const pct=v=>100*(v-left)/(right-left);
 const zero=pct(0);
 get('paired').style.setProperty('--pZero',zero+'%');
 const display=v=>v.toFixed(span<.1?3:2).replace('-','−');
 get('pAxis').innerHTML='<i></i><div><span>'+(zero<28?'':display(left))+'</span><span>'+'0'+'</span><span>'+(zero>72?'':display(right))+'</span></div><b></b><b></b>';
 const lane=(name,a,b)=>{
  const x=pct(a),y=pct(b);
  return '<span>'+name+'</span><i class="lane"><em style="left:'+Math.min(x,y)+'%;width:'+Math.abs(x-y)+'%"></em><i style="left:'+x+'%"></i><b style="left:'+y+'%"></b></i><strong>'+signed(a)+'</strong><strong>'+signed(b)+'</strong>';
 };
 get('pAverage').innerHTML=lane('均值',avg(rows.map(r=>r.u)),avg(rows.map(r=>r.s)));
 const list=get('pRows');list.replaceChildren();
 for(const r of rows){
  const b=document.createElement('button');b.dataset.point=r.name;b.innerHTML=lane(demo[r.name]||r.name,r.u,r.s);
  b.onclick=()=>{selected=r.name;details();if(matchMedia('(max-width:830px)').matches)get('pDetail').scrollIntoView({block:'nearest'})};
  list.append(b);
 }
 const count=rows.filter(r=>r.u<r.s).length;
 put('pCount',count+' / '+rows.length);
 const exceptions=rows.filter(r=>r.u>=r.s);
 const ex=get('pException');ex.hidden=!exceptions.length;
 ex.onclick=()=>{
   const next=exceptions[(exceptions.findIndex(r=>r.name===selected)+1)%exceptions.length];
   selected=next.name;details();
   if(matchMedia('(max-width:830px)').matches)get('pDetail').scrollIntoView({block:'nearest'});
   else get('paired').scrollIntoView({block:'start'});
 };
 put('pVerdict',count===rows.length?'每张图都出现了同样的方向。':'部分样本的两种干预顺序相反。');
 details();
}
for(const b of qa('[data-set]'))b.onclick=()=>{ds=b.dataset.set;draw()};
for(const b of qa('[data-range]'))b.onclick=()=>{block=b.dataset.range;draw()};
draw();
const tour=get('tour'),start=get('startTour');
const stops=[
 ['architecture','点选主块，看看空间尺寸在哪里变成四倍。'],
 ['method','播放动画，比较 A 和 B 的有效槽位。'],
 ['trace','点一处边缘，在第 1、4、8 块之间切换。'],
 ['benchmark','对照论文表 2，看看两行的 PSNR 差距。'],
 ['intervention','对照两种干预。切到第 1 块，结论还一致吗？'],
 ['labVisual','切到路牌的误差热图，看看红色字母的轮廓。'],
 ['try','选择自己的图片，运行原始模型。']
];
let step=0;
function visit(n){
 step=n;tour.hidden=false;
 if(n===5){click('[data-lcase="street"]');click('[data-scope="all"]');click('[data-intervene="uniform"]');click('[data-lzoom="1"]');click('[data-map="1"]')}
 put('tourCount',String(n+1).padStart(2,'0')+' / 07');
 put('tourTip',stops[n][1]);get('tourPrev').disabled=n===0;
 put('tourNext',n===stops.length-1?'完成':'下一站 →');
 get('tourProgress').style.width=(n+1)*100/stops.length+'%';
 const target=get(stops[n][0]);target.setAttribute('tabindex','-1');if(n===0)get('tourNext').focus({preventScroll:true});target.scrollIntoView();
}
function exit(){tour.hidden=true}
start.onclick=()=>visit(0);
get('tourPrev').onclick=()=>{if(step>0)visit(step-1)};
get('tourNext').onclick=()=>step===stops.length-1?exit():visit(step+1);
get('tourExit').onclick=exit;
document.addEventListener('keydown',e=>{if(e.key==='Escape')exit()});
document.querySelector('nav').addEventListener('click',e=>{if(e.target.closest('a'))exit()});
const links=qa('nav .links a');
function point(){
 let active=null;for(const a of links)if(get(a.hash.slice(1)).getBoundingClientRect().top<=140)active=a;
 if(get('try').getBoundingClientRect().top<=140&&get('resources').getBoundingClientRect().top>140)active=null;
 for(const a of links)if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
}
window.addEventListener('scroll',point,{passive:true});point();
})();