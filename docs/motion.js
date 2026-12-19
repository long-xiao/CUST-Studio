(()=>{
'use strict';
const get=k=>document.getElementById('m13'+k), root=document.getElementById('motion13'),cv=get('canvas'),ctx=cv.getContext('2d');
const {order,ids}=motionData;
const imgs=['facade-clean-lr','facade-clean-bc','facade-clean-sr','facade-hr'].map(n=>{const im=new Image();im.src=window.m13assets?.[n]||n+'.png';return im});
const mint='#66f3d4',warm='#ff9357',blue='#78abff',ink='#0b1930',white='#f1f7ff',muted='#a5bdd9';
let en=false,playing=false,point=0,t=0,speed=1,frame=0,last=0,stage=-1,q,query,rank,left,valid,top,group,score,nodes,baseReady=false;
const L=(zh,us)=>en?us:zh, pct=v=>(100*v).toFixed(2)+'%', seq=i=>('0'+i).slice(-2);
const steps=get('steps'),pts=[...root.querySelectorAll('[data-pt]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=v=>Math.min(1,Math.max(0,v)),ease=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,r)=>a+(b-a)*r;
const xy=j=>[j%80,Math.floor(j/80)],coord=j=>'('+xy(j).join(', ')+')';
const put=(k,v)=>get(k).textContent=v;
function select(j){
 point=j;q=windowTrace[j];query=80*q.y+q.x;rank=order.indexOf(query);left=Math.floor(rank/64)*64-32;
 valid=new Map(q.keys.map(([x,y,w,s])=>[s,{i:y*80+x,w}]));top=q.keys.slice(0,5);
 group=new Set(q.group.map(([x,y])=>80*y+x));score=q.scores.map((v,i)=>[i,v]).sort((a,b)=>b[1]-a[1]);
 nodes=order.map((j,i)=>({j,i,x:j%80,y:Math.floor(j/80),hit:ids[i]===q.id}));
 pts.forEach((b,k)=>b.setAttribute('aria-pressed',k===point));stage=-1;render();
}
function labels(){
 en=document.documentElement.lang.startsWith('en');
 put('tag',L('第 4 块 · 注意力回放','Block 4 · Attention replay'));
 put('pick',L('查询点','Query'));
 const names=L(['分窗','匹配','分组','排序','掩码','加权','归位','输出'],['Windows','Match','Group','Sort','Mask','Weight','Restore','Output']);
 names.forEach((s,i)=>steps.children[i].textContent=s);
 for(const [k,z,e] of [['prev','上一步','Previous step'],['next','下一步','Next step'],['again','重新播放','Replay'],['seek','拖动查看任意时刻','Seek'],['rate','切换播放速度','Playback speed']]){
  get(k).title=L(z,e);get(k).setAttribute('aria-label',L(z,e));
 }
 root.setAttribute('aria-label',L('分组注意力动画，空格播放，方向键切换步骤','Attention animation. Space to play, arrows to step.'));
 put('note',L('第 4 块左上分区的实测数据。运动轨迹是教学示意，点代表特征位置。空格播放或暂停，左右键切换步骤。','Recorded in block 4, upper-left region. Motion illustrates feature positions. Space plays or pauses. Arrow keys change steps.'));
 put('carry',L('在追踪器中查看此点 ↘','Inspect this query ↘'));
 stage=-1;render()
}
function describe(s){
 const k=q.keys.length,n=group.size,m=top.reduce((a,b)=>a+b[2],0),id=q.id,lo=score[99][1],hi=score[0][1];
 const titles=L(['把图像分成小窗','为橙点选一个代表','谁选了同一个代表？','把同组位置排在一起','只保留同组候选','让权重决定贡献','把结果放回原位','检查重建的细节'],['Split into windows','Pick a representative','Who chose the same one?','Sort by group ID','Mask other groups','Weight the values','Restore spatial order','Inspect the output']);
 const texts=L([
 '左图取自输入的左上角。网络在对应的 80 × 80 特征区域里，给每个 8 × 8 小窗计算一个平均特征。',
 '用橙点的特征与 100 个窗口的平均特征做点积。颜色越亮，得分越高。白框标出得分最高的窗口。',
 '青色位置和橙点都选择了 '+id+' 号窗口。它们可以相隔很远，也可以落在同一个小窗里。',
 '按代表编号给 6,400 个位置排序。每行是连续的 64 个位置。橙点所在行，加上前后各半行，构成 128 个候选槽。',
 '查看橙点的 128 个槽位。青色和橙点属于同组，暗色位置被屏蔽。分到同一组，也未必进入这次计算。',
 '用查询和键重新打分，再用 softmax 归一化。亮点按权重缩放，前五个位置的权重列在下方。自身也可以参与。',
 '加权得到的特征经过门控和投影，再按逆序索引放回原坐标。线条演示位置变化，实际计算作用于特征向量。',
 '看同一位置的 80 × 80 像素局部。中间是完整模型经过后续网络和上采样的结果，不能归功于这一个查询点。'
 ],[
 'The image shows the top-left region. Each 8 × 8 window of its 80 × 80 feature grid contributes a mean feature.',
 'Dot products score the query against 100 window means. Brighter cells score higher. The white frame marks the winner.',
 'Mint positions chose window '+id+' along with the orange query. Similar features can be far apart.',
 'Sort 6,400 positions by ID. One row holds 64 tokens. The query row plus half a row on each side gives 128 slots.',
 'Mint slots share the query ID. Dark slots are masked. Other members of the group may fall outside the 128 slots.',
 'Score keys again and normalize with softmax. Size reflects weight. The five strongest keys can include the query itself.',
 'After gating and projection, inverse sorting returns features to their coordinates. The paths illustrate this permutation.',
 'Compare matching 80 × 80 crops. The center image comes from the entire model, including later blocks and upsampling.'
 ]);
 put('index','0'+(s+1)+' / 08');put('kind',L('实测数据 · 轨迹示意','Recorded data · Illustrative paths'));
 put('title',titles[s]);put('text',texts[s]);cv.setAttribute('aria-label',titles[s]+' '+texts[s]);
 const stats=L(['窗口代表','最高分窗口','同组位置','排序索引','有效槽位','前五项权重合计','原始坐标','整图 PSNR 增益'],['Window means','Winning ID','Group size','Sorted index','Valid slots','Top five mass','Original coordinate','Full-image PSNR gain']);
 get('stat').innerHTML='<span>'+stats[s]+'</span><b>'+['100','#'+id,n,rank,k+' / 128',pct(m),coord(query),'+3.314 dB'][s]+'</b>';
 let bars;
 const values=top.map(([x,y,w])=>['('+x+', '+y+')',w/top[0][2],pct(w)]);
 if(s===0)bars=[[L('输入边长','Input side'),1,'128 px'],[L('分区边长','Region side'),80/128,'80 px'],[L('窗口边长','Window side'),8/128,'8 px']];
 if(s===1)bars=score.slice(0,5).map(([a,b])=>['#'+seq(a),b/hi,b.toFixed(4)]);
 if(s===2||s===4)bars=[[L('同组位置','Same group'),n/Math.max(128,n),n],[L('候选槽位','Slots'),128/Math.max(128,n),128],[L('有效键','Valid keys'),k/Math.max(128,n),k]];
 if(s===3)bars=[[L('前半段','Previous'),.5,'32'],[L('查询所在行','Query row'),1,'64'],[L('后半段','Next'),.5,'32']];
 if(s===5)bars=values;
 if(s===6)bars=[[L('原始列','Column x'),(q.x+.5)/80,q.x],[L('原始行','Row y'),(q.y+.5)/80,q.y],[L('代表编号','Group ID'),(id+.5)/100,id]];
 if(s===7)bars=[['Bicubic',17.27921/25,'17.279 dB'],['CUST ×4',20.59367/25,'20.594 dB']];
 get('chart').innerHTML=bars.map(([a,f,b])=>'<div class="m13line"><span>'+a+'</span><i><em style="width:'+100*f+'%"></em></i><strong>'+b+'</strong></div>').join('');
 steps.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',i===s?'step':'false'));
}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function box(x,y,w,h,c,l=2){ctx.strokeStyle=c;ctx.lineWidth=l;ctx.strokeRect(x,y,w,h)}
function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function line(x,y,u,v,c,l=1){ctx.strokeStyle=c;ctx.lineWidth=l;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()}
function label(s,x,y,c=white,size=17,align='center',weight=600){ctx.font=weight+' '+size+'px Arial,"Microsoft YaHei",sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(s,x,y)}
function fade(a,fn){ctx.save();ctx.globalAlpha*=clamp(a);fn();ctx.restore()}
const grid=j=>[140+(j%80+.5)*5,41+(Math.floor(j/80)+.5)*5];
const sorted=i=>[171+(i%64)*5.4,43+Math.floor(i/64)*4];
const slot=i=>[63+(i%16)*37,94+Math.floor(i/16)*40];
function marker(x,y,r=7){dot(x,y,r+4,ink);dot(x,y,r+2,white);dot(x,y,r,warm)}
function scene(a=.46){
 ctx.imageSmoothingEnabled=false;ctx.drawImage(imgs[0],0,0,80,80,140,41,400,400);
 rect(140,41,400,400,'rgba(4,14,32,'+a+')');box(140,41,400,400,'#638199',1)
}
function groupField(a){
 scene(.62);
 for(const j of group)dot(...grid(j),nSize(),mint);
 function nSize(){return group.size>70?2.45:4.3}
 marker(...grid(query))
}
function lines(s,x=340,y=460){label(s,x,y,muted,16)}
function plot(s,p){
 ctx.setTransform(2,0,0,2,0,0);rect(0,0,680,480,'#09162a');
 const [X,Y]=grid(query),[sx,sy]=sorted(rank),[u,v]=slot(rank-left);
 const id=q.id,wx=140+id%10*40,wy=41+Math.floor(id/10)*40;
 const a=ease(p*1.6),b=ease((p-.35)*2.1);
 label('CUST   /   04      '+ 'ABC'[point]+'  '+coord(query),20,20,muted,15,'left');
 label(['WINDOWS','MATCH','GROUP','SORT','MASK','SOFTMAX','RESTORE','OUTPUT'][s],660,20,mint,15,'right');
 if(s<=1){
  scene(.32);
  const grow=s===0?ease(p*2.1):1;
  for(let j=1;j<10;j++){
   line(140,41+40*j,140+400*grow,41+40*j,'#d8f6ffae',1.1);
   line(140+40*j,41,140+40*j,41+400*grow,'#d8f6ffae',1.1)
  }
  for(let i=0;i<100;i++){
   let x=140+i%10*40,y=41+Math.floor(i/10)*40;
   if(!s){const f=ease((p-.2-i*.003)*3.5);fade(f,()=>{dot(x+20,y+20,3.7,mint);box(x+14,y+14,12,12,'#85ffde99',1)})}
   else{
    let f=ease((p-i*.003)*4.1),r=(q.scores[i]-score[99][1])/(score[0][1]-score[99][1]);
    rect(x+1,y+1,38,38,'rgba(2,18,45,'+.91*f+')');rect(x+1,y+1,38,38,'rgba(76,240,214,'+r*r*.94*f+')');
    if(i===id||i===score[1][0]||i===score[2][0])fade(b,()=>label(seq(i),x+20,y+20,ink,17));
    if(f<1)dot(x+20,y+20,3.8,mint);
   }
  }
  if(s)fade(b,()=>{box(wx+1,wy+1,38,38,white,3);line(X,Y,wx+20,wy+20,warm,2.5);dot(mix(X,wx+20,b),mix(Y,wy+20,b),4.5,warm);label('#'+id,589,wy+20,mint,23)});
  marker(X,Y);lines(s?L('暗 → 亮    ·    窗口得分由低到高','Dark → bright    ·    Low to high score'):L('10 × 10 个窗口    /    每窗 8 × 8','10 × 10 windows    /    8 × 8 each'));
 }else if(s===2){
  scene(.6);box(wx,wy,40,40,white);
  group.forEach(j=>{let [x,y]=grid(j),f=ease((p-Math.hypot(x-X,y-Y)/1100)*2.7);
    fade(1-b*.93,()=>line(X,Y,mix(X,x,f),mix(Y,y,f),group.size<50?'#6bf0d4ae':'#6bf0d41e'));
    dot(x,y,(group.size>70?2.45:4.3)*f,mint)
  });marker(X,Y);lines('#'+id+'    /    '+group.size+L(' 个位置',' positions'));
 }else if(s===3||s===6){
  let r=s===3?ease(p*1.35):1-ease(p*1.42);
  fade(1-r,()=>scene(.62));
  for(let h=0;h<2;h++){
   ctx.fillStyle=h?mint:'#365676';
   for(const e of nodes){
    if(h!==+e.hit)continue;
    let f=r*r*(3-2*r),x=142.5+e.x*5,y=43.5+e.y*5,tx=171+(e.i%64)*5.4,ty=43+Math.floor(e.i/64)*4;
    const size=h?mix(group.size>70?4:7,3.8,r):2.55*r;
    ctx.fillRect(mix(x,tx,f)-size/2,mix(y,ty,f)-size/2,size,size);
   }
  }
  const z=r*r*(3-2*r);
  fade(s===3?ease((p-.68)*4):1-ease(p*3.1),()=>{
   for(let j=0;j<3;j++){const [x,y]=sorted(left+[0,32,96][j]);box(x-2.7,y-2.2,[32,64,32][j]*5.4,4.4,j===1?warm:white,1.3)}
   label('32',550,sy-16,muted,15);label('64',550,sy,warm,15);label('32',550,sy+16,muted,15)
  });
  marker(mix(X,sx,z),mix(Y,sy,z),6);
  lines(s===3?L('按编号排序    /    每行 64 个位置','Sorted by ID    /    64 positions per row'):L('逆排序    /    还原 80 × 80 特征网格','Inverse sort    /    80 × 80 feature grid'));
 }else if(s===4||s===5){
  const open=s===4?ease(p*2.25):1, mask=s===4?ease((p-.4)*2.8):1, weight=s===5?ease(p*2.35):0,collapse=s===5?ease((p-.68)*3.8):0;
  const f=open*(1-collapse);
  if(f<1)fade(1-f,()=>{ctx.fillStyle='#385672';for(const e of nodes){const [x,y]=sorted(e.i);ctx.fillRect(x-1.25,y-1.25,2.5,2.5)}});
  fade(f,()=>{
   for(const [idx,txt] of [[0,L('前 32','Prev 32')],[1,L('中间 64','Core 64')],[2,L('后 32','Next 32')]]){
    const y=[74,154,314][idx],h=idx===1?160:80;
    box(42,y,598,h,idx===1?'#6e9dc2':'#334867',1.3);
    ctx.save();ctx.translate(24,y+h/2);ctx.rotate(-Math.PI/2);label(txt,0,0,muted,14);ctx.restore()
   }
   label(L('候选槽位  0 – 127','Candidate slots  0 – 127'),340,51,muted,17);
  });
  for(let i=0;i<128;i++){
   let [x,y]=sorted(left+i),[x1,y1]=slot(i),key=valid.get(i),r=key?key.w/top[0][2]:0;
   x=mix(x,x1,f);y=mix(y,y1,f);
   let size=(1.6+9*f)*(1-weight)+weight*(key?2+Math.sqrt(r)*10:2);
   if(!key)size*=1-.66*mask;
   dot(x,y,size,key?mint:mask<.55?'#6889aa':'#334864');
   if(key&&weight&&i!==rank-left&&r>.12)fade(weight*f*.47,()=>line(x,y,u,v,mint,.9+2*r));
  }
  const ox=mix(sx,u,f),oy=mix(sy,v,f);
  if(s===5){
   fade(weight*f,()=>{top.forEach(([x,y,w,k],j)=>{
    const [xx,yy]=slot(k),z=ease((p-.15-j*.04)*3.1);
    dot(mix(xx,u,z),mix(yy,v,z),3.4,white);
    if(k!==rank-left)label(String(j+1),xx,yy,ink,13)
   })})
  }
  marker(ox,oy,6);
  if(s===5&&top.some(k=>k[3]===rank-left))fade(weight*f,()=>label(String(top.findIndex(k=>k[3]===rank-left)+1),ox,oy,ink,12));
  lines(s===4?L('有效','Valid')+'  '+valid.size+'     /     '+L('屏蔽','Masked')+'  '+(128-valid.size):L('点越大，权重越高    ·    橙点为查询位置','Size shows weight    ·    Orange marks the query'));
 }else{
  const dx=4*q.x+2,dy=4*q.y+2;
  fade(1-a,()=>{groupField();box(X-50,Y-50,100,100,white)});
  fade(a,()=>{
   for(let j=0;j<3;j++){
    const x=18+j*219,y=127;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(imgs[j+1],dx-40,dy-40,80,80,x,y,206,206);
    box(x,y,206,206,j===1?mint:'#7292b2',j===1?3:1);
    label(['Bicubic','CUST ×4',L('高清参考','HR reference')][j],x+103,98,j===1?mint:white,20);
    label(['17.279 dB','20.594 dB','HR'][j],x+103,365,j===1?mint:muted,18);
    if(j<2){const t=ease((p-.38)*2);fade(Math.sin(t*Math.PI),()=>line(x+t*205,y,x+t*205,y+206,white,2))}
   }
  });lines(L('相同局部    /    分数按整图计算','Aligned crops    /    Full-image scores'))
 }
}
function render(){
 if(!q)return;
 const s=Math.min(7,Math.floor(t/4)),f=(t-4*s)/4;
 if(stage!==s){describe(s);stage=s}
 if(baseReady)plot(s,reduced.matches?(s===5?.63:1):f);
 get('seek').value=t;put('time','00:'+seq(Math.floor(t))+' / 00:32');
 for(const [i,b] of [...steps.children].entries())b.style.setProperty('--f',100*clamp(t/4-i)+'%');
 get('prev').disabled=s===0;get('next').disabled=s===7;
 put('play',playing?L('Ⅱ 暂停','Ⅱ Pause'):t>=32?L('↻ 重播','↻ Replay'):L('▶ 播放','▶ Play'));
}
function pause(){playing=false;cancelAnimationFrame(frame);render()}
function tick(ts){
 if(!playing)return;
 if(last)t=Math.min(32,t+Math.min(ts-last,200)*.001*speed);
 last=ts;if(t>=32)playing=false;
 render();if(playing)frame=requestAnimationFrame(tick)
}
function play(){if(!baseReady)return;if(t>=32)t=0;playing=true;last=0;cancelAnimationFrame(frame);render();frame=requestAnimationFrame(tick)}
function seek(v){playing=false;cancelAnimationFrame(frame);t=clamp(v/32)*32;render()}
function jump(j){j=Math.min(7,Math.max(0,j));seek(j*4+(j===5?2.55:3.55))}
for(let i=0;i<8;i++){const b=document.createElement('button');b.onclick=()=>jump(i);steps.append(b)}
pts.forEach((b,j)=>b.onclick=()=>{pause();select(j)});
get('play').onclick=()=>playing?pause():play();
get('again').onclick=()=>{t=0;play()};
get('prev').onclick=()=>jump(stage-1);get('next').onclick=()=>jump(stage+1);
get('seek').oninput=e=>seek(+e.target.value);
get('rate').onclick=()=>{speed=speed===1?1.5:speed===1.5?2:speed===2?.5:1;put('rate',speed+'×')};
root.onkeydown=e=>{
 if(e.target===get('seek')||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='Space'&&e.target===root){e.preventDefault();get('play').click()}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(stage+(e.key==='ArrowRight'?1:-1))}
};
get('carry').onclick=()=>{pause();document.querySelectorAll('#presets button')[point].click();document.querySelector('#carry').click()};
if(!document.querySelector('#carry'))get('carry').hidden=true;
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
new IntersectionObserver(es=>{if(!es[0].isIntersecting&&playing)pause()}).observe(root);
new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
reduced.addEventListener('change',render);
select(0);labels();
get('play').disabled=true;
Promise.all(imgs.map(im=>im.decode())).then(()=>{baseReady=true;get('play').disabled=false;render();root.dataset.ready='1'});
})();
