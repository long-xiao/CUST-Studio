(()=>{
'use strict';
const id=k=>document.getElementById(k), root=id('intervention'),all=s=>[...root.querySelectorAll(s)];
const set=(k,v)=>{id(k).textContent=v};
const {images,stats}=labData;
const by=(scene,op,block,n)=>images.find(r=>r.case===scene&&r.mode===op&&r.scope===block&&r.seed==n);
const marks=(k,v)=>all('['+k+']').forEach(el=>el.setAttribute('aria-pressed',el.getAttribute(k)===String(v)));
const bind=(k,f)=>all('['+k+']').forEach(el=>el.addEventListener('click',()=>f(el.getAttribute(k))));
const num=(v,n=4)=>(v<0?'−':'+')+Math.abs(v).toFixed(n);
const pair=r=>Number(r.psnr_y).toFixed(3)+' / '+Number(r.ssim_y).toFixed(5);
const scenes={street:'街道路牌',facade:'重复窗框',type:'站牌细字',portrait:'人像发丝',grain:'随机颗粒',shutters:'彩窗建筑',tetons:'山景'};
const order=Object.keys(scenes),names={uniform:'均匀权重',shuffle:'随机分组'};
let mode='uniform',scope='all',caseId='street',seed=2026,cohort='Seven',heat=false,zoom=1,cx=.5,cy=.5,drag=null;
const scopeNames={'all':'全部八块',1:'01',4:'04',8:'08'};
const scene=id('labScene'),tiles=id('labTiles');
for(const key of order){
 scene.add(new Option(scenes[key],key));
 const b=document.createElement('button');
 b.dataset.lcase=key;b.innerHTML='<span>'+scenes[key]+'</span><i><em></em></i><strong></strong>';
 id('labList').append(b);
}
const grid=id('labGrid');
for(const variant of ['uniform','shuffle']){
 const row=document.createElement('div');row.className='lSeries';
 row.innerHTML='<b>'+names[variant]+'</b>';
 for(const key of ['all','1','4','8']){
  const b=document.createElement('button');
  b.dataset.study=variant+'-'+key;b.innerHTML='<span>'+scopeNames[key]+'</span><strong></strong><i><em></em></i>';
  b.onclick=()=>{scope=key;mode=variant;render()};
  row.append(b)
 }
 grid.append(row);
}
function view(){
 const radius=.5/zoom;
 cx=Math.min(1-radius,Math.max(radius,cx));cy=Math.min(1-radius,Math.max(radius,cy));
 tiles.classList.toggle('panning',zoom>1);
 marks('data-lzoom',zoom);
 for(const img of all('.lTiles img'))img.style.transform='translate('+(50-cx*100*zoom)+'%,'+(50-cy*100*zoom)+'%) scale('+zoom+')';
}
function aggregate(){
 marks('data-cohort',cohort);
 let current;
 for(const r of stats.filter(s=>s.dataset===cohort)){
  const b=grid.querySelector('[data-study="'+r.mode+'-'+r.scope+'"]'),v=+r.mean_db;
  b.querySelector('strong').textContent=num(v);
  b.querySelector('em').style.width=Math.abs(v)/1.1*100+'%';
  b.classList.toggle('lPos',v>=0);
  let focus=scope===r.scope&&r.mode===mode;
  b.setAttribute('aria-pressed',focus);if(focus)current=r;
 }
 set('labCohort',cohort==='Seven'?'七图均值':cohort);
 set('lMean',num(current.mean_db)+' dB');set('lSSIM',num(current.mean_ssim_delta,6));
 set('lLower',current.lower+' / '+current.n_images);
 id('labSpread').hidden=mode!=='shuffle';
 set('labRange',num(current.seed_mean_min)+' … '+num(current.seed_mean_max)+' dB');
}
function render(){
 const random=mode==='shuffle';
 marks('data-intervene',mode);marks('data-scope',scope);marks('data-map',+heat);marks('data-lcase',caseId);
 scene.value=caseId;id('labSeedWrap').hidden=!random;id('labScale').hidden=!heat;
 const a=by(caseId,'original','none',0),b=by(caseId,mode,scope,random?seed:0);
 const img=r=>'lab/'+(heat?r.filename.replace('.png','-err.png'):r.filename);
 for(const [k,url] of [['labOrig',img(a)],['labAlter',img(b)],['labHR','lab/'+caseId+'-ref.png']]){
  if(id(k).getAttribute('src')!==url)id(k).src=url
 }
 set('labVariant',names[mode]);set('labBaseScore',pair(a));set('labNewScore',pair(b));
 set('labDP',num(b.d_psnr)+' dB');set('labDS',num(b.d_ssim,6)+' SSIM');
 set('labOp',random?'保留组大小，打乱位置归属':'保留候选，给有效键相同权重');
 set('labExplain',random?'每个分区独立打乱分组编号，再按原流程排序和计算注意力。切换种子可检查一次随机结果是否有代表性。':'每个查询仍使用原来的筛选规则。如果有 15 个有效键，每个键就分到 1/15 的权重，其他位置仍为零。');
 set('labScopeNote',random?'当前种子的逐图变化，单位 dB':'相对原模型，单位 dB');
 const values=order.map(c=>+by(c,mode,scope,random?seed:0).d_psnr);
 const max=Math.max(...values.map(Math.abs),.00001);
 all('[data-lcase]').forEach((btn,j)=>{
  const v=values[j];btn.querySelector('strong').textContent=num(v);
  btn.classList.toggle('lPos',v>=0);
  btn.querySelector('em').style.width=48*Math.abs(v)/max+'%';
 });
 view();aggregate()
}
function choose(v){caseId=v;cx=cy=.5;render()}
bind('data-intervene',v=>{mode=v;render()});bind('data-scope',v=>{scope=v;render()});
bind('data-cohort',v=>{cohort=v;aggregate()});
bind('data-map',v=>{heat=v==='1';render()});
bind('data-lcase',choose);bind('data-lzoom',v=>{zoom=+v;view()});
scene.onchange=()=>choose(scene.value);id('labSeed').onchange=e=>{seed=+e.target.value;render()};
tiles.onpointerdown=e=>{if(zoom===1||!e.isPrimary||e.button!==0||!e.target.closest('figure div'))return;tiles.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,cx,cy]};
tiles.onpointermove=e=>{if(!drag||!e.isPrimary)return;const size=id('labOrig').getBoundingClientRect().width;cx=drag[2]+(drag[0]-e.clientX)/size;cy=drag[3]+(drag[1]-e.clientY)/size;view()};
tiles.onpointerup=tiles.onlostpointercapture=tiles.onpointercancel=()=>drag=null;
tiles.onkeydown=e=>{const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d&&zoom>1){e.preventDefault();cx+=.1*d[0]/zoom;cy+=.1*d[1]/zoom;view()}};
render()
})();
