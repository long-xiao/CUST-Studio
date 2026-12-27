/* Each fragment identifies one view. Keep the original nodes (and model state)
   mounted so switching a section never resets the user's comparison. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const views = [
    ['whole', 'whole', '#whole'],
    ['architecture', 'architecture', '#architecture'],
    ['method', 'method', '#method', '分组动画', 'Animation'],
    ['worked', 'method', '#method', '单点计算', 'Worked example'],
    ['trace', 'trace', '#trace,#compare,main>.explain,main>.depth'],
    ['benchmark', 'benchmark', '#benchmark', 'Set5 / Set14', 'Set5 / Set14'],
    ['urban14', 'benchmark', '#urban14', 'Urban100', 'Urban100'],
    ['intervention', 'intervention', '#intervention', '逐图对照', 'Images'],
    ['sweep14', 'intervention', '#intervention', '分层与强度', 'Blocks & strength'],
    ['labVisual', 'intervention', '#intervention', '误差热图', 'Error maps'],
    ['quality', 'quality', '#quality', '图像对比', 'Images'],
    ['results', 'quality', '#results', '七图统计', 'Distribution'],
    ['metric22', 'quality', '#results', '两项指标', 'PSNR & SSIM'],
    ['resources', 'resources', '#resources'],
    ['try', 'try', '#try']
  ];
  const main = byId('top');
  const tabs = byId('chapters');
  const sub = byId('subnav');
  const links = [...document.querySelectorAll('nav a[href^="#"]')];
  const items = new Map(views.map(([name,group,selectors]) =>
    [name,{name,group,nodes:[...main.querySelectorAll(selectors)]}]));
  const allNodes = new Set([...items.values()].flatMap(item => item.nodes));
  // Keep a parent visible while displaying only the selected subset.
  function divide(parent, first, cuts) {
    let view = first;
    for (const el of byId(parent).children) {
      for (const [selector,id] of cuts) if (el.matches(selector)) view=id;
      el.dataset.part=view;
    }
  }
  divide('method','method',[['#worked','worked']]);
  divide('intervention','intervention',[['#sweep14','sweep14'],['#labVisual','labVisual']]);
  divide('results','results',[['#metric22','metric22'],['.matrix','results']]);
  const pieces = [...main.querySelectorAll('[data-part]')];
  const isEn = () => document.documentElement.lang==='en';
  let current, epoch = 0;
  function labels() {
    if (!current) return;
    const en=isEn();
    const a=links.find(el=>el.hash==='#'+current.group && !el.closest('#vDrawer'));
    const name = current.group==='whole' ? (en?'Single-image super-resolution':'单图超分辨率复现') : (a?.querySelector('span')||a)?.textContent.trim();
    document.title='CUST Small ×4 · '+name;
    const children=views.filter(row=>row[1]===current.group);
    sub.hidden=children.length===1;
    sub.setAttribute('aria-label',en?'Section views':'本节内容');
    sub.replaceChildren();
    if (!sub.hidden) for(const row of children){
      const link=document.createElement('a');
      link.href='#'+row[0];
      link.textContent=row[en?4:3];
      if(row[0]===current.name) link.setAttribute('aria-current','page');
      sub.append(link);
    }
    const active=tabs.querySelector('[aria-current]');
    if(active) tabs.scrollLeft=active.offsetLeft-(tabs.clientWidth-active.offsetWidth)/2;
  }
  function find(target){
    const section=target.closest('[data-part]')?.dataset.part;
    if(section) return items.get(section);
    return [...items.values()].find(v=>v.nodes.some(node=>node.contains(target)))||items.get('whole');
  }
  const urlKey=()=>location.hash.slice(1)||'whole';
  function show(key,opts={}){
    const target=byId(key)||byId('whole');
    const item=find(target);
    const count=++epoch;
    current=item;
    if (!opts.tour) byId('tour').hidden=true;
    if(item.name!=='resources') byId('film').querySelector('video').pause();
    if(key==='film') byId('film').open=true;
    for(const node of allNodes) node.toggleAttribute('data-away',!item.nodes.includes(node));
    for(const el of pieces) el.toggleAttribute('data-away',el.dataset.part!==item.name);
    document.documentElement.dataset.page=item.name;
    for(const a of links){
      const selected=a.closest('#vDrawer') ? a.hash==='#'+item.name : a.hash==='#'+item.group;
      if(selected) a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    }
    labels();
    function position(){
      if(count!==epoch) return;
      if(item.name==='trace') crops();
      const focus=opts.target||target;
      const anchor=opts.target || (!items.has(key) && !['top','compare','paired'].includes(key));
      if (typeof opts.restore==='number') window.scrollTo(0,opts.restore);
      else if(anchor && focus.getClientRects().length){
        const offset=document.querySelector('body>nav').getBoundingClientRect().height+14;
        window.scrollTo(0,focus.getBoundingClientRect().top+scrollY-offset);
      } else window.scrollTo(0,0);
      if(opts.focus && !opts.tour){
        const el=anchor?focus:item.nodes[0];
        if(!el.hasAttribute('tabindex'))el.tabIndex=-1;
        el.focus({preventScroll:true});
      }
    }
    position();
  }
  function go(key,opts={}){
    if (!byId(key)) return;
    if (location.hash!=='#'+key) {
      history.replaceState({y:window.scrollY},'',location.href);
      history.pushState(null,'','#'+key);
    }
    show(key,opts);
  }
  window.openChapter=go;
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a || e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
    const key=a.hash.slice(1);
    if(!byId(key))return;
    e.preventDefault();
    go(key,{focus:true});
  });
  if ('scrollRestoration' in history)history.scrollRestoration='manual';
  window.addEventListener('popstate',()=>show(urlKey(),{restore:history.state?.y}));
  window.addEventListener('hashchange',()=>show(urlKey(),{restore:history.state?.y}));
  new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  show(urlKey());
  document.documentElement.classList.remove('routing');
})();