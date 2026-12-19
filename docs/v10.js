(()=>{
'use strict';
const get=id=>document.getElementById(id), write=(id,v)=>get(id).textContent=v;
const menu=get('vMenu'),drawer=get('vDrawer');
function expand(on){menu.setAttribute('aria-expanded',on);drawer.hidden=!on}
menu.onclick=()=>expand(drawer.hidden);
document.addEventListener('click',e=>{if(!menu.contains(e.target))expand(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!drawer.hidden){expand(false);menu.focus()}});
document.addEventListener('focusin',e=>{if(!drawer.contains(e.target)&&!menu.contains(e.target))expand(false)});
matchMedia('(max-width:960px)').addEventListener('change',()=>expand(false));
const stage=[
['01 / RGB • 128 × 128 × 3','保留一份原始输入','同一张低分辨率 RGB 图走两条路径。主路径学习细节，另一条路径用双线性插值生成 512 × 512 的底图，在输出端相加。','#try','用自己的图片试试 ↘'],
['02 / CONV 3 × 3 • 3 → 30','先提取边缘和纹理','第一层卷积把每个位置的 3 个颜色值映射到 30 个特征通道，宽高不变。这份特征还绕过 8 个主块，和第 8 块的输出相加。','#method','看看特征如何分组 ↘'],
['03 / CUST → MEDA → CONV + SKIP','相似区域如何交换信息？','每个主块先按特征相似性分组并计算注意力，随后 MEDA 在重叠图块内继续处理。3 × 3 卷积后的结果与该块输入相加。选择主块编号，查看对应的 MEDA 图块尺寸。','#method','分四步看分组与权重 ↘'],
['04 / PIXEL SHUFFLE ×2 → ×2','把通道重新排列到空间','每一级先把 30 个通道扩展到 120 个，再通过像素重排恢复为 30 个通道，宽高各翻倍，随后使用 LeakyReLU。连续两级把 128 × 128 变成 512 × 512。','#try','查看输入输出尺寸 ↘'],
['05 / RGB RESIDUAL + BILINEAR','把学到的细节加回底图','最后的 3 × 3 卷积把 30 个通道转换为 RGB 残差，再与双线性插值底图相加。实验中的 Bicubic 是另算的双三次插值对照。','#benchmark','查看与 Bicubic 的对照 ↘']
];
const group=(key,action)=>document.querySelectorAll('['+key+']').forEach(b=>{b.onclick=()=>action(+b.getAttribute(key))});
const mark=(key,value)=>document.querySelectorAll('['+key+']').forEach(b=>b.setAttribute('aria-pressed',+b.getAttribute(key)===value));
function selectStage(n){
 const [tag,title,desc,link,label]=stage[n];
 mark('data-node',n);get('vArch').dataset.step=n;
 write('vOp',tag);write('vTitle',title);write('vDesc',desc);write('vJump',label);get('vJump').href=link
}
let selectedBlock=4;
function block(n){selectedBlock=n;document.querySelectorAll('.vBlocks i').forEach((el,k)=>el.classList.toggle('on',k+1===n));mark('data-b',n);selectStage(2);let size=[12,14,16,18][(n-1)%4];write('vPatch','MEDA '+size+' × '+size)}
group('data-node',selectStage);group('data-b',block);block(4);
get('vExplore').onclick=()=>{layer=selectedBlock;mode=0;pressed('display',0);read()};
const dist=qs.map((q,n)=>names.map((name,id)=>({id,val:sweep[id*5+n][6]})).sort((a,b)=>b.val-a.val));
const stats=dist.map(list=>[list.reduce((s,r)=>s+r.val,0)/7,list[3].val,list.filter(r=>r.val>0).length]);
let metric=0;
const annotation=['所有样本的增益之和除以 7，个别大幅提升会拉高均值。','将七个增益排序，取第 4 个。负数表示中间那个样本的 PSNR 低于插值。','增益严格大于零的图片数除以 7。相同分数不计为胜出。'];
function paint(){
 mark('data-stat',metric);
 write('vMeasure',metric===2?'胜率 / %':'亮度 PSNR 增益 / dB');
 write('vDefinition',annotation[metric]);
 const mult=metric===2?100/7:100/4;
 const cols=get('vColumns');
 stats.forEach((values,n)=>{
 let b=cols.children[n];
 if(!b){b=document.createElement('button');b.dataset.level=n;b.innerHTML='<b></b><span><i></i></span><small></small>';cols.append(b);b.onclick=()=>{quality=n;chart()}}
 let v=values[metric];b.classList.toggle('negative',v<0);
 b.setAttribute('aria-pressed',n===quality);
 b.firstChild.textContent=metric===2?(100*v/7).toFixed(1)+'%':sign(v);
 b.lastChild.textContent=qs[n];b.querySelector('i').style.height=Math.abs(v)*mult+'%';
 });
 const ranked=dist[quality],extreme=Math.max(...ranked.map(r=>Math.abs(r.val)));
 const [mean,mid,wins]=stats[quality];
 const dst=get('vDots');dst.replaceChildren();
 ranked.forEach((r,k)=>{
 const b=document.createElement('button');b.dataset.sample=r.id;
 b.innerHTML='<span></span><i><em></em></i><b></b>';
 b.firstChild.textContent=labels[r.id];b.lastChild.textContent=sign(r.val);
 b.classList.toggle('negative',r.val<0);b.classList.toggle('middle',metric===1&&k===3);
 b.querySelector('em').style.width=49*Math.abs(r.val)/extreme+'%';
 b.onclick=()=>{photo=r.id;chart();get('quality').scrollIntoView()};
 dst.append(b);
 });
 write('vCondition',qs[quality]);
 get('vReadout').innerHTML='<strong>'+qs[quality]+'</strong><span>均值</span><b>'+sign(mean)+' dB</b><span>中位数</span><b>'+sign(mid)+' dB</b><span>胜出</span><b>'+wins+' / 7</b>';
}
group('data-stat',n=>{metric=n;paint()});
window.refreshStudy=paint;paint();
})();
