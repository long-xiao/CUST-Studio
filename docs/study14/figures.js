(()=>{
'use strict';
const $=id=>document.getElementById(id),q=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const put=(id,v)=>$(id).textContent=v, bind=(k,f)=>all('['+k+']').forEach(b=>b.onclick=()=>f(b.getAttribute(k))), mark=(k,v)=>all('['+k+']').forEach(b=>b.setAttribute('aria-pressed',b.getAttribute(k)===String(v)));
const T=(z,e)=>document.documentElement.lang==='en'?e:z, avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const sign=(v,d)=>(v<0?'−':v>0?'+':'')+Math.abs(v).toFixed(d);
const val=(z,e,note='')=>'<div><span>'+z+'</span><b>'+e+'</b>'+(note?'<small>'+note+'</small>':'')+'</div>';
let u='psnr',chosen='img061',ds='Set14',at='block',metric=0,one='all',sel=7;
const urban=v14data.urban,profile=v14data.profiles;
const diff=r=>r[u]-r['bc_'+u],order=()=>[...urban.images].sort((a,b)=>diff(b)-diff(a)),label=()=>u==='psnr'?'PSNR / dB':'SSIM';
for(let r of urban.images)$('uPick').add(new Option(r.image,r.image));
function pick(k){
 chosen=k;const sorted=order(),rank=sorted.findIndex(r=>r.image===k),r=sorted[rank],d=u==='psnr'?3:5;
 $('uPick').value=k;$('uSlide').value=rank+1;$('uNext').disabled=rank===99;$('uPrev').disabled=!rank;
 all('[data-urban]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.urban===k);b.tabIndex=k===b.dataset.urban?0:-1});
 $('uDetails').innerHTML=val(k,r.w+' × '+r.h,T('输入像素','LR pixels'))+val('Bicubic',r['bc_'+u].toFixed(d))+val('CUST ×4',r[u].toFixed(d))+val('Δ'+label(),sign(diff(r),d),T('排名 ','Rank ')+(rank+1)+' / 100');
}
function urbanChart(){
 mark('data-uaxis',u);
 const m=urban.mean,r=order(),mx=diff(r[0]),d=u==='psnr'?3:5;
 put('uTitle',T('城市图像放大四倍，提升多少？','What does 4× super-resolution add on Urban100?'));
 put('uIntro',T('在 Urban100 的 100 张图上，CUST 的 PSNR 和 SSIM 都超过了双三次插值。平均 PSNR 高出 '+(m.psnr-m.bc_psnr).toFixed(3)+' dB，但每张图的增益差别很大。','CUST beats bicubic on both metrics for all 100 Urban100 images. The mean PSNR gain is '+(m.psnr-m.bc_psnr).toFixed(3)+' dB, with wide variation across images.'));
 const pair=(a,b)=>a.toFixed(4)+' / '+b.toFixed(7);
 $('uMeans').innerHTML=val('Bicubic',pair(m.bc_psnr,m.bc_ssim),'PSNR / SSIM')+val(T('CUST 实测','CUST measured'),pair(m.psnr,m.ssim),'Small ×4 · FP32')+val(T('原论文表 2','Paper · Table 2'),'26.60 / 0.7995','Small ×4')+val(T('实测减论文','Measured − paper'),sign(m.psnr-26.60,5)+' / '+sign(m.ssim-.7995,7),T('按图等权平均','Equal image weights'));
 put('uLabel',T('每根柱子是一张图相对插值的增益','Gain over bicubic per image')+'  ·  '+label());
 $('uBars').replaceChildren();
 for(const item of r){
  let b=document.createElement('button');b.dataset.urban=item.image;
  b.title=item.image+'   Δ'+label()+'   '+sign(diff(item),d);b.setAttribute('aria-label',b.title);
  b.style.setProperty('--bar',100*diff(item)/mx+'%');b.onclick=()=>pick(item.image);
  b.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const v=e.key==='Home'?0:e.key==='End'?99:Math.max(0,Math.min(99,r.indexOf(item)+(e.key==='ArrowLeft'?-1:1)));pick(r[v].image);$('uBars').children[v].focus()}};
  $('uBars').append(b)
 }
 $('uLegend').innerHTML='<span>'+r[0].image+' · '+sign(mx,d)+'</span><b>'+T('增益从大到小','Largest to smallest')+' →</b><span>'+r[99].image+' · '+sign(diff(r[99]),d)+'</span>';
 for(let id of ['uSlide','uPick','uPrev','uNext'])$(id).setAttribute('aria-label',({uSlide:T('按排名选择','Select rank'),uPick:T('选择图像','Choose image'),uPrev:T('排名向前','Higher rank'),uNext:T('排名向后','Lower rank')})[id]);
 put('uNote',T('选择柱子或拖动滑杆查看分数。使用 EDSR 配对，高清图左上对齐，输出四边各裁 4 px，按有限范围 BT.601 亮度计算。100 对输入均通过逐像素降采样核对。原图和输出留在本机。','Select a bar or move the slider. EDSR pairs, top-left HR alignment, 4 px border shave, limited-range BT.601 Y. All 100 downsampled references matched the LR inputs exactly. Images stay local.'));
 put('uPaper',T('论文表 2 ↗','Paper, Table 2 ↗'));put('uFile',T('逐图 CSV ↓','Per image CSV ↓'));put('uAvg',T('均值 CSV ↓','Means CSV ↓'));
 pick(chosen)
}
bind('data-uaxis',v=>{u=v;urbanChart()});
$('uSlide').oninput=e=>pick(order()[+e.target.value-1].image);$('uPick').onchange=e=>pick(e.target.value);
$('uPrev').onclick=()=>pick(order()[+$('uSlide').value-2].image);$('uNext').onclick=()=>pick(order()[+$('uSlide').value].image);

const number=t=>String(t).padStart(2,'0'), dataset=()=>profile[ds],title=j=>at==='block'?number(j+1):j*25+'%';
const names={street:['街道路牌','Street sign'],type:['站牌细字','Small type'],facade:['重复窗框','Window grid'],portrait:['人像发丝','Portrait'],grain:['随机颗粒','Grain'],shutters:['彩窗建筑','Colorful windows'],tetons:['山景','Mountains']};
function sweep(){
 const dose=at==='dose',n=dose?5:8,allcases=Object.keys(dataset()),cases=one==='all'?allcases:[one],digits=metric?6:4;
 mark('data-series',at);mark('data-pop',ds);mark('data-measure',metric);
 q('[data-series=block]').textContent=T('逐块干预','One block');q('[data-series=dose]').textContent=T('全层强度','All-block strength');q('[data-pop=Seven]').textContent=T('演示七图','7 examples');
 put('dTitle',dose?T('八块一起改，强度有多大影响？','What happens as all eight blocks change?'):T('逐块测试，哪一块最敏感？','Which block is most sensitive?'));
 put('dSubset',T('查看','Show'));put('dU',T('均匀权重','Uniform'));put('dR',T('随机分组','Shuffled'));
 put('dIntro',dose?T('同时改变八个主块。0% 是原模型，100% 是完整干预。切换样本，检查增大强度是否总会降低画质。','Change all eight blocks together. At 0% the original model is intact. At 100% the intervention is complete. Check whether stronger changes always reduce quality.'):T('一次只改一个主块，其余七块保持原来的计算规则。点选主块，比较两种干预相对原模型的变化。','Change one block at a time. The other seven follow the original computation. Select a block to compare each intervention with the unmodified model.'));
 const options=$('dSelect');options.setAttribute('aria-label',T('选择样本或数据集均值','Select sample or mean'));options.replaceChildren(new Option(T('数据集均值','Dataset mean'),'all'));for(const c of allcases)options.add(new Option(names[c]?T(...names[c]):c,c));options.value=one;
 const read=(c,i,j)=>dose&&j===0?0:dataset()[c][dose?j+7:j][i][metric];
 const seq=[0,1].map(i=>Array.from({length:n},(_,j)=>avg(cases.map(c=>read(c,i,j)))));
 const target=seq[0].indexOf(Math.min(...seq[0]));
 const lo=Math.min(0,...seq.flat()),hi=Math.max(0,...seq.flat()),span=hi-lo||1;
 const X=j=>48+j*650/(n-1),Y=v=>31+(hi-v)*192/span;
 let svg='<svg viewBox="0 0 746 275" preserveAspectRatio="none" aria-hidden="true">';
 svg+='<rect x="'+(X(sel)-30)+'" y="11" width="60" height="230" rx="6" fill="#edf3ff"/>';
 for(let v of [lo,hi,lo+span/2])svg+='<path d="M25 '+Y(v)+'H721" stroke="#d3dded" stroke-dasharray="4 4"/>';
 svg+='<path d="M25 '+Y(0)+'H721" stroke="#99accb"/><text x="5" y="'+(Y(0)+5)+'" fill="#536685" font-size="15">0</text>';
 for(let i=0;i<2;i++){
  let color=i?'#2452ea':'#cf552c',p=seq[i];
  svg+='<polyline points="'+p.map((v,j)=>X(j)+','+Y(v)).join(' ')+'" stroke="'+color+'" stroke-width="3" '+(i?'stroke-dasharray="7 4"':'')+' fill="none"/>';
  p.forEach((v,j)=>{const x=X(j),y=Y(v),size=j===sel?9:6;
   svg+=i?'<path d="M'+x+' '+(y-size)+'l'+size+' '+size+' -'+size+' '+size+' -'+size+' -'+size+'Z" fill="'+color+'" stroke="white" stroke-width="1.5"/>':'<circle cx="'+x+'" cy="'+y+'" r="'+size+'" fill="'+color+'" stroke="white" stroke-width="1.5"/>';
  })
 }
 $('dPlot').innerHTML=svg+'</svg>';
 $('dPlot').setAttribute('data-scale',sign(hi,digits)+' / '+sign(lo,digits));
 put('dBound',(metric?'ΔSSIM':'ΔPSNR (dB)')+'  '+sign(lo,digits)+' … '+sign(hi,digits));
 const unit=metric?'ΔSSIM':'ΔPSNR / dB';
 for(let j=0;j<n;j++){
  const b=document.createElement('button');b.dataset.index=j;b.setAttribute('aria-pressed',j===sel);b.style.left=(100*X(j)/746)+'%';b.style.width=(n===8?12.4:19)+'%';
  if(!j||j===n-1){b.style.width='12.4%'}
  b.innerHTML='<span>'+title(j)+'</span>';b.title=title(j)+'  '+unit+'  '+seq.map(a=>sign(a[j],digits)).join(' / ');b.setAttribute('aria-label',b.title);
  b.onclick=()=>{const focus=document.activeElement===b;sel=j;sweep();if(focus)q('#dPlot [data-index="'+j+'"]').focus({preventScroll:true})};$('dPlot').append(b);
 }
 $('dDetails').innerHTML=val(dose?T('强度','Strength'):T('主块','Block'),title(sel),unit)+seq.map((a,i)=>val($(i?'dR':'dU').textContent,sign(a[sel],digits),T('下降 ','Lower ')+cases.filter(c=>read(c,i,sel)<0).length+' / '+cases.length)).join('')+val(T('两者之差','Difference'),sign(seq[0][sel]-seq[1][sel],digits),T('均匀减随机','Uniform − shuffle'));
 const desc=(list)=>list.slice(1).every((v,j)=>v<=list[j]);
 const finding=dose?(desc(seq[0])?T('均匀权重曲线随强度增大逐步下降。','The uniform curve is nonincreasing with strength.'):T('均匀权重的变化并非单调下降。','The uniform curve is not monotonically decreasing.')):T('均匀权重下，第 '+(target+1)+' 块的变化值最低。','Under uniform weighting, block '+(target+1)+' has the lowest change.');
 put('dReading',finding+' '+T('纵轴为相对原模型的变化，向下表示变差。两条线共用刻度，切换条件后刻度重算。','The vertical axis shows change from the original. Down is worse. The two series share a scale that resets with each selection.'));
 put('dMethod',T('怎样定义强度？如何读这组数据？','How are strengths and averages defined?'));
 put('dExplain',T('均匀权重以给定比例把原 softmax 分布混合到掩码内的均匀分布。随机分组按比例选中分区里的位置，仅在其中置换编号，保留组大小。入选不保证编号改变。两种百分比含义不同。每图先平均 2026–2030 五个随机种子，再对图像等权平均。这里复用了初始实验的 650 份输出，补测 1,248 份，来自同一批 26 张图，未包含 Urban100，也没有重新训练。','Uniform weighting mixes the original softmax with the uniform distribution over valid keys. Shuffling permutes IDs among a selected fraction of positions in each region. Group sizes stay fixed and some selected IDs may stay unchanged. The percentages represent different operations. Average five shuffle seeds per image, then weight images equally. We reuse 650 outputs and add 1,248 on the same 26 images. Urban100 is separate. No retraining.'));
 put('dFile',T('72 组结果 ↓','72 summaries ↓'));put('dRaw',T('1,898 份逐图数据 ↓','1,898 rows ↓'));put('dZip',T('核验脚本 ↓','Verify scores ↓'))
}
bind('data-series',k=>{at=k;sel=k==='dose'?4:7;sweep()});bind('data-pop',k=>{ds=k;one='all';sweep()});bind('data-measure',k=>{metric=+k;sweep()});$('dSelect').onchange=e=>{one=e.target.value;sweep()};
const update=()=>{urbanChart();sweep()};new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});update();
})();
