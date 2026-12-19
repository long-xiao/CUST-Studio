(()=>{
'use strict';
const el=k=>document.getElementById(k), dlg=el('viewer15'),stage=el('fStage'),cut=el('fCut');
const put=(k,v)=>el(k).textContent=v,eng=()=>document.documentElement.lang==='en',t=(zh,en)=>eng()?en:zh;
const titles=['Window grid','Bus timetable','Eileen Collins','Random grain','Old Hill Street · Singapore','The Tetons','Trafalgar Square · London'];
const name=id=>eng()?titles[id]:fullNames[id];
let id=6,lev=0,dual=false,ref=false,zoom=1,cx=.5,cy=.5,seq=0,back,ready=false;
const pointers=new Map(),clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const row=()=>sweep[id*5+lev], files=()=>[ref?names[id]+'-hr.png':names[id]+'-'+row()[1]+'-bc.png',names[id]+'-'+row()[1]+'-sr.png'];
const strip=el('fStrip');
for(const n of order){
 const b=document.createElement('button');b.innerHTML='<img alt="" draggable="false" src="'+names[n]+'-clean-lr.png">';b.onclick=()=>change(n);strip.appendChild(b)
}
const label=(k,a)=>{el(k).title=a;el(k).setAttribute('aria-label',a)};
for(let j=0;j<5;j++){
 const b=document.createElement('button');b.innerHTML='<span></span><i></i><b></b>';b.onclick=()=>{lev=j;refresh()};el('fBars').append(b)
}
function trend(){
 const gains=sweep.slice(id*5,id*5+5).map(r=>r[6]);
 const lim=Math.max(...gains.map(Math.abs));
 put('fTrendLabel',t('增益 · dB　条长表示绝对值','Gain · dB　Bar length = magnitude'));
 [...el('fBars').children].forEach((b,j)=>{
 const v=gains[j];b.classList.toggle('loss',v<0);b.setAttribute('aria-pressed',lev===j);
 b.firstChild.textContent=j?qs[j]:t('原始','Clean');b.lastChild.textContent=sign(v);
 b.querySelector('i').style.setProperty('--fill',Math.abs(v)/lim*100+'%')
 })
}
function describe(){trend();
 put('fName',name(id));put('fIndex',String(order.indexOf(id)+1).padStart(2,'0')+' / 07');
 put('fLang',t('EN','ZH'));label('fExit',t('关闭对比','Close viewer'));label('fLang',t('切换语言','Switch language'));
 put('fSlideMode',t('滑动对比','Wipe'));put('fPairMode',t('并排同步','Side by side'));
 put('fAgainst',t('左图','Left'));put('fInput',t('输入','Input'));
 el('fBase').options[1].textContent=t('高清原图 HR','Original HR');
 el('fQuality').options[0].textContent=t('无新增压缩','No JPEG');
 el('fQuality').selectedIndex=lev;el('fBase').selectedIndex=+ref;
 put('fTag',ref?t('高清参考 HR','Reference HR'):'Bicubic');
 for(const [k,v] of Object.entries({fPrev:t('上一张','Previous image'),fNext:t('下一张','Next image'),fPlus:t('放大','Zoom in'),fMinus:t('缩小','Zoom out'),fCut:t('左右分界线','Divider'),fStage:t('拖动平移，双击缩放','Drag to pan, double-click to zoom')}))label(k,v);
 put('fReset',t('复位','Reset'));
 el('fSlideMode').setAttribute('aria-pressed',!dual);el('fPairMode').setAttribute('aria-pressed',dual);
 for(const [j,b] of [...strip.children].entries()){b.setAttribute('aria-label',name(order[j]));b.title=name(order[j]);b.setAttribute('aria-pressed',order[j]===id)}
 const r=row();
 el('fDelta').innerHTML='<span>'+t('整图 ΔPSNR · 相对 Bicubic','Full-image ΔPSNR vs bicubic')+'</span><b class="'+(r[6]<0?'loss':'')+'">'+sign(r[6])+' dB</b>';
 el('fRead').innerHTML='<span>Bicubic <b>'+r[2].toFixed(3)+'</b></span><span>CUST <b>'+r[4].toFixed(3)+'</b></span>';
 put('fHint',matchMedia('(pointer:coarse),(max-width:760px)').matches?t('双指缩放，放大后拖动平移。','Pinch to zoom. Drag to pan.'):t('拖分界线对比，滚轮缩放，拖图平移。\n← → 调分界线　W A S D 平移\n[ ] 换图　+ − 缩放　0 复位　Esc 退出','Drag the divider. Scroll to zoom. Drag to pan.\n← → Divider · W A S D Pan\n[ ] Image · + − Zoom · 0 Reset · Esc Close'));
 put('fJump',t('查看这张图的压缩曲线 ↗','Open JPEG analysis ↗'));
 put('fWait',ready?'':t('正在读取本地图像…','Reading local images…'));
}
async function refresh(){
 const token=++seq;ready=false;stage.dataset.state='loading';describe();paint();
 try{
 const pair=files().map(f=>{let a=new Image();a.draggable=false;a.alt='';a.src=f;return a});
 await Promise.all(pair.map(a=>a.decode()));if(token!==seq||!dlg.open)return;
 if(!pair.every(a=>a.naturalWidth===512&&a.naturalHeight===512))throw Error('dimensions');
 el('fLeft').replaceChildren(pair[0]);el('fRight').replaceChildren(pair[1]);ready=true;put('fWait','');stage.dataset.state='ready';paint()
 }catch(e){if(token===seq){stage.dataset.state='error';put('fWait',t('读取失败，请完整解压后重试。','Cannot read image. Extract the full archive first.'))}}
}
function paint(){
 if(!dlg.open)return;
 const w=stage.clientWidth/(dual?2:1),h=stage.clientHeight,dim=Math.min(w,h)*zoom;
 if(!dim)return;
 function axis(c,length){let margin=Math.min(.5,length/(2*dim));return clamp(c,margin,1-margin)}
 cx=axis(cx,w);cy=axis(cy,h);
 stage.dataset.dual=String(dual);stage.dataset.zoom=String(zoom);stage.style.setProperty('--sep',cut.value+'%');
 for(let k of ['fLeft','fRight']){
 const frame=el(k);frame.style.width=w+'px';frame.style.left=k==='fRight'&&dual?w+'px':'0px';
 let a=frame.firstElementChild;if(a){a.style.width=dim+'px';a.style.height=dim+'px';a.style.transform='translate3d('+(w/2-cx*dim)+'px,'+(h/2-cy*dim)+'px,0)'}
 }
 el('fRange').hidden=dual;el('fMinus').disabled=zoom<=1;el('fPlus').disabled=zoom>=8;
 put('fScale',Number(zoom.toFixed(2))+'×');
}
function reset(){zoom=1;cx=cy=.5;cut.value=50;paint()}
function change(n){id=(n+7)%7;cx=centers[id][0];cy=centers[id][1];refresh()}
function next(dir){change(order[(order.indexOf(id)+dir+7)%7])}
function open(btn,n,q,v,a,b){
 back=btn;id=n;lev=q;dual=ref=false;cx=a;cy=b;zoom=v;cut.value=50;
 document.documentElement.classList.add('view15');dlg.showModal();refresh()
}
el('fGood').onclick=e=>open(e.currentTarget,6,4,2,...centers[6]);
el('fLoss').onclick=e=>open(e.currentTarget,5,4,2,...centers[5]);
el('fromHero').onclick=e=>open(e.currentTarget,heroId,heroMode?2:0,zoomed?2:1,...centers[heroId]);
el('fromTrace').onclick=e=>open(e.currentTarget,i,m?2:0,z,(x+.5)/128,(y+.5)/128);
el('fromJpeg').onclick=e=>open(e.currentTarget,photo,quality,3.2,...centers[photo]);
el('fExit').onclick=()=>dlg.close();
dlg.addEventListener('close',()=>{seq++;pointers.clear();document.documentElement.classList.remove('view15');if(back)back.focus({preventScroll:true})});
el('fJump').onclick=()=>{photo=id;quality=lev;chart();back=null;dlg.close();requestAnimationFrame(()=>{el('quality').scrollIntoView();el('scene').focus({preventScroll:true})})};
el('fLang').onclick=()=>el('langSwitch').click();
new MutationObserver(()=>{describe()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
el('fQuality').onchange=e=>{lev=e.target.selectedIndex;refresh()};
el('fBase').onchange=e=>{ref=!!e.target.selectedIndex;refresh()};
el('fSlideMode').onclick=()=>{dual=false;describe();paint()};
el('fPairMode').onclick=()=>{dual=true;describe();paint()};
el('fPrev').onclick=()=>next(-1);el('fNext').onclick=()=>next(1);cut.oninput=paint;
function geometry(){const r=stage.getBoundingClientRect(),w=r.width/(dual?2:1);return {r,w,d:Math.min(w,r.height)*zoom}}
function scale(value,at){
 const {r,w,d}=geometry(),target=clamp(value,1,8);
 if(at){
 const u=at.x-r.left-(dual&&at.x-r.left>=w?w:0)-w/2,v=at.y-r.top-r.height/2;
 cx+=u/d*(1-zoom/target);cy+=v/d*(1-zoom/target)
 }
 zoom=target;paint()
}
el('fPlus').onclick=()=>scale(zoom*2);el('fMinus').onclick=()=>scale(zoom/2);el('fReset').onclick=reset;
stage.addEventListener('wheel',e=>{if(e.ctrlKey)return;e.preventDefault();scale(zoom*(e.deltaY>0?.8:1.25),e)},{passive:false});
stage.ondblclick=e=>scale(zoom>1?1:2,e);
let drag='',oldCut=50;
const distance=()=>{let [a,b]=pointers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
stage.onpointerdown=e=>{
 if(e.button!==0||pointers.size>1)return;
 if(!pointers.size)oldCut=cut.value;else if(drag==='cut'){cut.value=oldCut;paint()}
 stage.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
 const r=stage.getBoundingClientRect();
 drag=pointers.size===2?'pinch':(!dual&&(zoom===1||Math.abs(e.x-r.left-r.width*cut.value/100)<24))?'cut':'pan';
 if(drag==='cut')stage.onpointermove(e);
};
stage.onpointermove=e=>{
 let p=pointers.get(e.pointerId);if(!p)return;
 const prev=pointers.size===2?distance():0;pointers.set(e.pointerId,e);const {r,d}=geometry();
 if(drag==='pinch'){let [a,b]=pointers.values();scale(zoom*distance()/prev,{x:(a.x+b.x)/2,y:(a.y+b.y)/2});return}
 if(drag==='cut')cut.value=100*(e.x-r.left)/r.width;
 else{cx-=(e.x-p.x)/d;cy-=(e.y-p.y)/d}
 paint()
};
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{if(pointers.delete(e.pointerId))drag='pan'};
dlg.onkeydown=e=>{
 if(e.key==='Escape'){e.stopPropagation();return}
 if(e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT')return;
 const k=e.key.toLowerCase(),step=.08/zoom;
 if(k==='['||k===']')next(k===']'?1:-1);
 else if(k==='0')reset();
 else if(k==='+'||k==='='||k==='-')scale(zoom*(k==='-'?.5:2));
 else if(k==='arrowleft'||k==='arrowright'){
  if(dual)cx+=k==='arrowleft'?-step:step;
  else cut.value=+cut.value+(k==='arrowleft'?-1:1)*(e.shiftKey?10:2);
 }else if(['w','a','s','d'].includes(k)){
  cx+=step*((k==='d')-(k==='a'));cy+=step*((k==='s')-(k==='w'))
 }else return;
 e.preventDefault();paint()
};
new ResizeObserver(paint).observe(stage);
function progress(){el('progress15').style.transform='scaleX('+clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight),0,1)+')'}
window.addEventListener('scroll',progress,{passive:true});progress()
})();
