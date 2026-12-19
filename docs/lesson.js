'use strict';
let step=0, pick=0, zoomed=false;
function heroDetail(){
 $('#magnify').setAttribute('aria-pressed',zoomed);
 $('#magnify').textContent=zoomed?'－ 还原视图':'＋ 放大细节';
}
function drawHero(){
 for(const im of [$('#after'),$('#before')]){
   const src=im.getAttribute('src');
   im.style.visibility=zoomed?'hidden':'visible';
   im.parentNode.querySelectorAll('span.loupe.'+im.id).forEach(s=>s.remove());
   if(zoomed){
     const el=document.createElement('span');el.className='loupe '+im.id;
     const [a,b]=centers[heroId];
     el.style.backgroundImage='url('+src+')';
     el.style.backgroundPosition=(Math.min(1,Math.max(0,2*a-.5))*100)+'% '+(Math.min(1,Math.max(0,2*b-.5))*100)+'%';
     $('#wipe').insertBefore(el,$('#wipe b'))
   }
 }
}
$('#magnify').onclick=()=>{zoomed=!zoomed;heroDetail();drawHero()};
new MutationObserver(()=>{heroDetail();drawHero()}).observe($('#after'),{attributes:true,attributeFilter:['src']});
$('#slide').addEventListener('input',()=>$('#handleTip').hidden=true);
const pct=w=>(100*w).toFixed(2)+'%';
function lesson(){
 const {x:u,y:v,id,scores:raw,group,keys}=windowTrace[pick], X=u+.5,Y=v+.5;
 const mass=keys.slice(0,5).reduce((a,k)=>a+k[2],0);
 const wx=id%10*8,wy=Math.floor(id/10)*8;
 const top=raw.map((s,n)=>[n,s]).sort((a,b)=>b[1]-a[1]).slice(0,3);
 const valid=new Set(keys.map(k=>k[3]));
 const rank=keys.slice(0,5);
 const tag=index=>'<span class="tag">'+String(index).padStart(2,'0')+'</span>';
 const titles=['先给这个点找一个代表','同组的位置，哪些能参与？','权重最高的点在哪里？','重建的边缘有多准？'];
 const text=[
 '把这个分区切成 100 个小窗，每个小窗内的特征取平均。橙点与这些平均特征逐一做点积，得分最高的是 '+id+' 号窗口。白框标出它的位置。',
 '分区内有 '+group.length+' 个位置选中了 '+id+' 号窗口（含橙点）。按编号排序后，模型只看当前块及两侧的 128 个候选位置，再屏蔽不同组和无效位置，最后留下 '+keys.length+' 个。',
 '模型用查询向量和键向量重新打分，经 softmax 得到权重。前五个位置合计占 '+pct(mass)+'。'+(rank[0][0]===u&&rank[0][1]===v?'这里排在第一位的是橙点自身。':'排名第一的位置与橙点相距 '+Math.hypot(rank[0][0]-u,rank[0][1]-v).toFixed(1)+' 个输入像素。'),
 '加权后的特征经过门控、投影和后续网络，参与形成最终输出。对照同一块区域的高清参考，'+(pick===2?'留意栏杆上的竖线。模型锐化了边缘，也漏掉了一些细杆。':'观察线条的清晰度、粗细和颜色。')
 ];
 pressed('guide',step);pressed('presets',pick);
 $('#pointId').textContent='ABC'[pick]+'  '+pos(u,v);
 $('#exKey').textContent=['白框 · 得分最高的窗口','蓝点 · 有效键　浅色 · 同组其余点','蓝点 · 权重前五名','白框 · 对照区域'][step];
 $('#question').textContent=titles[step];$('#lessonText').textContent=text[step];
 $('#back').disabled=step===0;$('#advance').textContent=step===3?'重新看 ↺':'下一步 →';
 let svg='<rect width="80" height="80" fill="#061329" opacity="'+[.35,.55,.38,.15][step]+'"/>';
 let right='';
 const rect=(a,b,w,h,attr)=>'<rect x="'+a+'" y="'+b+'" width="'+w+'" height="'+h+'" '+attr+'/>';
 if(step===0){
   for(let n=0;n<100;n++){
     svg+=rect(n%10*8,Math.floor(n/10)*8,8,8,'fill="none" stroke="white" stroke-opacity=".4" stroke-width=".16"');
   }
   svg+='<path d="M'+X+' '+Y+' L'+(wx+4)+' '+(wy+4)+'" stroke="#fff" stroke-width=".35" stroke-dasharray="1 .7"/>';
   svg+=rect(wx+.2,wy+.2,7.6,7.6,'fill="#214df4" stroke="white" stroke-width=".53"');
   svg+='<text x="'+(wx+4)+'" y="'+(wy+5.2)+'" text-anchor="middle" font-size="3.6" font-weight="bold" fill="white">'+id+'</text>';
   right='<div class="eyebrow">得分最高的三个窗口 <small>点积</small></div>'+top.map(([n,s],rankId)=>'<div class="scorewin">'+tag(rankId+1)+'<i style="background-position:'+n%10/15*100+'% '+Math.floor(n/10)/15*100+'%"></i><span>窗口 '+n+'</span><b>'+s.toFixed(4)+'</b></div>').join('');
 }else if(step===1){
   const good=new Set(keys.map(k=>k[0]+80*k[1]));
   svg+=group.map(([a,b])=>rect(a,b,1,1,'fill="'+(good.has(a+80*b)?'#3b75ff':'#fff9')+'" stroke="white" stroke-width=".08"')).join('');
   right='<div class="eyebrow">排序后的 128 个候选位置 <small>蓝色为有效键</small></div><div class="slots">'+Array.from({length:128},(_,j)=>'<i class="'+(valid.has(j)?'on':'')+'"></i>').join('')+'</div><div class="slotcaption">前 32 个　·　当前 64 个　·　后 32 个</div>';
 }else if(step===2){
   for(let n=4;n>=0;n--){
     const [a,b]=rank[n];
     if(a===u&&b===v)continue;
     svg+='<path d="M'+X+' '+Y+' L'+(a+.5)+' '+(b+.5)+'" stroke="white" stroke-width=".58"/><path d="M'+X+' '+Y+' L'+(a+.5)+' '+(b+.5)+'" stroke="#244dff" stroke-width=".3"/>';
   }
   for(let n=4;n>=0;n--){
     const [a,b]=rank[n];if(a===u&&b===v)continue;
     svg+='<circle cx="'+(a+.5)+'" cy="'+(b+.5)+'" r="1.95" fill="#214df4" stroke="white" stroke-width=".35"/><text text-anchor="middle" font-weight="bold" x="'+(a+.5)+'" y="'+(b+1.27)+'" font-size="2.3" fill="white">'+(n+1)+'</text>';
   }
   right=rank.map(([a,b,w],n)=>'<div class="wrow">'+tag(n+1)+'<span>'+pos(a,b)+(a===u&&b===v?' 自身':'')+'</span><em><i style="width:'+100*w/rank[0][2]+'%"></i></em><b>'+pct(w)+'</b></div>').join('')+'<div class="slotcaption">条长相对第一名 · 其余 '+(keys.length-5)+' 个位置占 '+pct(1-mass)+'</div>';
 }else{
   svg+=rect(X-10,Y-10,20,20,'stroke="white" stroke-width=".5" fill="none"');
   right='<div class="finalcuts">'+['facade-clean-bc','facade-clean-sr','facade-hr'].map((s,n)=>'<figure><div style="background-image:url('+s+'.png);background-position:'+(X-10)/108*100+'% '+(Y-10)/108*100+'%"></div><figcaption>'+['Bicubic','CUST ×4','高清参考'][n]+'</figcaption></figure>').join('')+'</div><div class="slotcaption">同一处 80 × 80 输出区域</div>';
 }
 svg+='<circle cx="'+X+'" cy="'+Y+'" r="2.5" fill="none" stroke="#ff682e" stroke-width=".45"/><circle cx="'+X+'" cy="'+Y+'" r="1.45" fill="#ff5f20" stroke="white" stroke-width=".36"/>';
 $('#storySvg').innerHTML=svg;$('#storySvg').setAttribute('aria-label',text[step]);$('#evidence').innerHTML=right;
}
bind('presets',n=>{pick=n;lesson()});bind('guide',n=>{step=n;lesson()});
$('#advance').onclick=()=>{step=(step+1)%4;lesson()};
$('#back').onclick=()=>{step=Math.max(step-1,0);lesson()};
$('#carry').onclick=()=>{const pt=windowTrace[pick];i=0;m=0;layer=4;mode=0;z=4;x=pt.x;y=pt.y;pressed('display',0);pressed('zoom',1);show()};
lesson();
