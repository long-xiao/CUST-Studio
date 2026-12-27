'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const names=['facade','type','portrait','grain','shutters','tetons','street'], labels=all('#cases button').map(b=>b.textContent);
const defaults=[[33,56],[58,48],[56,26],[64,64],[53,41],[61,53],[68,70]];
let i=0,m=0,layer=4,z=4,mode=0,[x,y]=defaults[0],active=-1,map=null,result=null;
const pos=(x,y)=>'('+x+', '+y+')';
const key=()=>names[i]+'-'+(m?'jpeg':'clean')+'-'+layer;
const board=$('#board'),pen=$('#plot').getContext('2d');
const sign=v=>(v<0?'−':'+')+Math.abs(v).toFixed(3);
scores.forEach((r,j)=>{
 const tr=$('tbody').insertRow();
 [labels[j>>1]+(j%2?' / JPEG 90':' / 仅下采样'),r[2].toFixed(3),r[3].toFixed(5),r[4].toFixed(3),r[5].toFixed(5),sign(r[6])].forEach((v,k)=>{
 const c=tr.insertCell();if(k===0){const b=document.createElement('button');b.textContent=v;b.onclick=()=>{m=j%2;choose(j>>1);$('#compare').scrollIntoView()};c.append(b)}else c.textContent=v;c.dataset.name=all('th')[k].textContent;if(k===5&&r[6]<0)c.className='neg';
 });
});
function pressed(id,n){all('#'+id+' button').forEach((b,k)=>b.setAttribute('aria-pressed',String(k===n)))}

function dot(x,y,r,color,label){
 pen.beginPath();pen.arc(x+.5,y+.5,r,0,2*Math.PI);pen.lineWidth=.52;pen.fillStyle=color;pen.strokeStyle='white';pen.fill();pen.stroke();
 if(label){pen.fillStyle='white';pen.textAlign='center';pen.textBaseline='middle';pen.font='bold 3.3px Arial';pen.fillText(label,x+.5,y+.63)}
}
function plot(){
 pen.setTransform(8,0,0,8,0,0);pen.clearRect(0,0,128,128);if(!result||mode===2)return;
 const {hits,ox,oy,id,wx,wy}=result;
 pen.fillStyle='rgba(5,13,30,.27)';pen.fillRect(0,0,128,128);
 if(mode===1){
  pen.fillStyle='#11224166';pen.fillRect(0,0,128,128);
  pen.fillStyle='#477fff';
  for(let j=oy;j<Math.min(128,oy+80);j++)for(let k=ox;k<Math.min(128,ox+80);k++)if(map.getUint8((128*j+k)*22)===id)pen.fillRect(k,j,1,1);
  pen.strokeStyle='white';pen.lineWidth=.67;
  const win=a=>Math.min(reflect(a),reflect(a+7));
  pen.strokeRect(win(wx),win(wy),8,8);
  pen.setLineDash([1,1]);pen.lineWidth=.35;pen.strokeRect(ox+.25,oy+.25,Math.min(80,128-ox)-.5,Math.min(80,128-oy)-.5);pen.setLineDash([]);
 }else{
  for(const [idx,h] of hits.entries()){
   if(active>=0&&active!==idx)continue;
   pen.beginPath();pen.moveTo(x+.5,y+.5);pen.lineTo(h.x+.5,h.y+.5);
   pen.strokeStyle='#153dcc';pen.lineWidth=.9;pen.stroke();pen.strokeStyle='#fff';pen.lineWidth=.42;pen.stroke();
  }
  for(let j=hits.length-1;j>=0;j--){let h=hits[j];if(active<0||active===j)dot(h.x,h.y,active===j?3.65:2.85,'#1946ed',String(j+1))}
 }
 pen.beginPath();pen.arc(x+.5,y+.5,3.9,0,2*Math.PI);pen.strokeStyle='#ff6737';pen.lineWidth=.56;pen.stroke();
 dot(x,y,active>=0&&hits[active]?.x===x&&hits[active]?.y===y ? .87 : 2.05,'#f75117');
}
function crops(){
 for(const im of all('.detail')){
   let p=im.parentNode,w=p.clientWidth,h=p.clientHeight,scale=w*z/128;
   let offset=(v,d)=>Math.max(0,Math.min(128*scale-d,(v+.5)*scale-d/2));
   let l=offset(x,w),t=offset(y,h);
   Object.assign(im.style,{width:w*z+'px',left:-l+'px',top:-t+'px'});
   p.style.setProperty('--qy',((y+.5)*scale-t)+'px');p.style.setProperty('--qx',((x+.5)*scale-l)+'px');
 }
}
function update(){
 crops();$('#xy').textContent=pos(x,y);
 $('#legend').textContent=['查询点　蓝点为注意力位置','查询点　蓝色同组 · 白框代表窗口','查询坐标 · 无标记'][mode];
 if(!map){result=null;plot();return}
 result=probe(map,x,y);
 if(key()==="facade-clean-4"){
   const sample=windowTrace.find(pt=>pt.x===x&&pt.y===y);
   if(sample)result.hits.forEach((h,n)=>h.w=sample.keys[n][2]);
 }
 const {hits,id,count,mirror,wx,wy}=result;
 $('#info').textContent='代表窗口 '+String(id).padStart(2,'0')+(mirror?' · 镜':'')+'　有效键 '+count+' 个';
 $('#info').title='分区内从 0 编号，补边网格左上角 '+pos(wx,wy);
 $('#total').textContent='合计 '+(100*hits.reduce((a,b)=>a+b.w,0)).toFixed(2)+'%';
 $('#ranks').replaceChildren();
 hits.forEach((h,n)=>{
  let row=document.createElement('button');row.className='rank';row.setAttribute('aria-pressed',active===n);
  row.title='单独定位第 '+(n+1)+' 名，补边坐标 '+pos(h.px,h.py);
  row.innerHTML='<span class="rnum">0'+(n+1)+'</span><i></i><span>'+pos(h.x,h.y)+(h.mirror?'镜':h.x===x&&h.y===y?'自身':'')+'</span><em></em><strong>'+(h.w*100).toFixed(2)+'%</strong>';
  row.style.setProperty('--p',100*h.w/hits[0].w+'%');
  Object.assign(row.querySelector('i').style,{backgroundImage:'url('+$('#lr').getAttribute('src')+')',backgroundSize:'800% 800%',backgroundPosition:((h.x-7.5)/112*100)+'% '+((h.y-7.5)/112*100)+'%'});
  row.onclick=()=>{active=active===n?-1:n;mode=0;pressed('display',0);update();all('.rank')[n].focus({preventScroll:true})};
  $('#ranks').append(row);
 });
 $('#hint').textContent=active>=0?'已定位第 '+(active+1)+' 名'+(hits[active].x===x&&hits[active].y===y?'，与查询点重合。':'。')+'再次点击显示全部。':hits.some(h=>h.mirror)||mirror?'「镜」为反射补边位置。点击一行单独定位。':'点击排名可单独定位。蓝条以第一名为满格。';
 plot();
}
let traceAwake=false;
async function read(){
 profile();const k=key();board.dataset.loaded='';map=null;active=-1;pressed('layers',layer-1);$('#blocklabel').textContent='0'+layer+' / 08';
 $('#ranks').replaceChildren();$('#total').textContent='';$('#hint').textContent='';$('#info').textContent='读取权重中…';update();
 if(!traceAwake)return;
 try{const v=await fetchLayer(k);if(k!==key())return;map=v;update();board.dataset.loaded=k}
 catch(e){if(k===key())$('#info').textContent='读取失败，请保留 maps 文件夹并重试。'}
}
function show(initial=false){
 const row=scores[i*2+m],p=names[i]+'-'+row[1];
 $('#lr').src=p+'-lr.png';if(!initial)hero(i,m);
 all('.detail').forEach((im,k)=>im.src=[p+'-bc.png',p+'-sr.png',names[i]+'-hr.png'][k]);
 $('#score0').textContent=row[2].toFixed(3)+' dB';$('#score1').textContent=row[4].toFixed(3)+' dB';$('#score2').textContent='512 × 512';
  $('#note').textContent='点选输入图或用方向键移动。切换网络块只改变追踪读数，重建图来自完整模型。';
 all('tbody tr').forEach((t,k)=>t.classList.toggle('active',k===i*2+m));
 pressed('cases',i);
 pressed('modes',m);
 read();
}
function choose(n){i=n;[x,y]=defaults[n];show()}

function bind(id,fn){all('#'+id+' button').forEach((b,k)=>b.onclick=()=>fn(k))}
bind('cases',choose);
bind('modes',k=>{m=k;show()});
bind('display',k=>{mode=k;active=-1;pressed('display',k);update()});
bind('zoom',k=>{z=2**(k+1);pressed('zoom',k);crops()});
bind('layers',k=>{layer=k+1;read()});
function setPoint(a,b){
 const clip=v=>Math.min(127,Math.max(0,Math.floor(v)));
 x=clip(a);y=clip(b);active=-1;update();
}
board.onkeydown=e=>{const move={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]}[e.key];if(move){e.preventDefault();setPoint(x+move[0],y+move[1])}};
for(const p of [board,...all('.cut')]){
 let drag;
 function move(e){
  if(!drag)return;
  const b=p.getBoundingClientRect();
  if(p===board)setPoint((e.clientX-b.left)*128/b.width,(e.clientY-b.top)*128/b.height);
  else setPoint(drag.x+.5-(e.clientX-drag.u)*128/b.width/z,drag.y+.5-(e.clientY-drag.v)*128/b.width/z);
 }
 p.onpointerdown=e=>{if(e.button!==0)return;drag={x,y,u:e.clientX,v:e.clientY};p.setPointerCapture(e.pointerId);move(e)};
 p.onpointermove=move;p.onpointerup=p.onpointercancel=p.onlostpointercapture=()=>drag=null;
}
$('#reset').onclick=()=>{layer=4;mode=0;z=4;pressed('display',0);pressed('zoom',1);choose(i)};
$('#slide').oninput=e=>$('#wipe').style.setProperty('--split',e.target.value+'%');
new ResizeObserver(crops).observe($('.cut'));pressed('display',0);pressed('zoom',1);



function near15(target,fn){
 let done=false;
 const once=()=>{if(!done){done=true;io.disconnect();fn()}};
 const io=new IntersectionObserver(rows=>{if(rows.some(r=>r.isIntersecting))once()},{rootMargin:'480px'});
 io.observe(target);
 for(const name of ['focusin','pointerdown'])target.addEventListener(name,once,{once:true,capture:true});
}
// The trace depends on profile() in study.js. A deep link or restored
// scroll position can intersect the panel before the next script loads.
document.addEventListener('DOMContentLoaded', () => {
  near15($('#compare'),()=>{traceAwake=true;read()});
  near15($('#motion13'),()=>{let s=document.createElement('script');s.src='motion.js';document.body.append(s)});
}, {once:true});
