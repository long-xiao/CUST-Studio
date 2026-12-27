// Q50 records are bundled in records.js for file://, in quality.csv column order.
(() => {
  'use strict';
  const root = document.getElementById('metric22');
  if (!root) return;
  const rows = sweep.filter(row => row[1] === 'q50').sort((a, b) => b[6] - a[6]);
  const grain = rows.find(row => row[0] === 'grain');
  const labels = {
    street: ['街道路牌', 'Street sign'], facade: ['重复窗框', 'Windows'],
    grain: ['随机颗粒', 'Grain'], type: ['站牌细字', 'Fine print'],
    shutters: ['彩窗建筑', 'Shutters'], portrait: ['人像发丝', 'Portrait'],
    tetons: ['山景', 'Mountains']
  };
  const signed = (v, digits) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(digits);
  let metric = 'psnr';
  root.innerHTML =
    '<div class="m22head"><h3 id="m22title"></h3>' +
    '<div class="m22switch" role="group" aria-labelledby="m22title">' +
    '<button type="button" data-metric="psnr">PSNR</button>' +
    '<button type="button" data-metric="ssim">SSIM</button></div></div>' +
    '<div class="m22body"><div class="m22summary"><div role="status" aria-atomic="true" id="m22wins"></div>' +
    '<p id="m22note"></p><a href="quality.csv" download></a></div>' +
    '<div><div class="m22axis" aria-hidden="true"></div><div id="m22plot" role="list"></div></div></div>';
  const find = selector => root.querySelector(selector);
  const switches = Array.from(root.querySelectorAll('button'));
  function paint() {
    const en = document.documentElement.lang.startsWith('en');
    const psnr = metric === 'psnr';
    const col = psnr ? 6 : 7;
    const max = psnr ? 1 : 0.08;
    const wins = rows.filter(r => r[col] > 0).length;
    const rate = (100 * wins / rows.length).toFixed(1) + '%';
    const delta = psnr ? 'ΔPSNR (dB)' : 'ΔSSIM';
    switches.forEach(button => button.setAttribute('aria-pressed', button.dataset.metric === metric));
    find('h3').textContent = en ? 'PSNR and SSIM at Q50' : 'Q50 下的 PSNR 与 SSIM';
    find('#m22wins').innerHTML = '<b>' + wins + '/' + rows.length + '</b> ' +
      (en ? 'CUST wins · ' : 'CUST 胜率 · ') + metric.toUpperCase() + ' · ' + rate;
    const p = signed(grain[6], 5) + ' dB', s = signed(grain[7], 7);
    find('#m22note').textContent = en
      ? 'Only grain changes sides. Against Bicubic, PSNR shifts by ' + p + ' and SSIM by ' + s + '. These small changes do not establish a visible improvement.'
      : '只有随机颗粒在两项指标上的增益符号不同。与 Bicubic 相比，PSNR 变化为 ' + p + '，SSIM 变化为 ' + s + '。差异很小，无法据此判断肉眼可见的改善。';
    find('a').textContent = en ? 'Download scores ↓' : '下载逐图数据 ↓';
    find('.m22axis').innerHTML = '<span>Q50</span><span><i>−' + max + '</i><i>0</i><i>+' + max + '</i></span><span>' + delta + '</span>';
    const list = find('#m22plot');
    list.setAttribute('aria-label', delta + ' · CUST − Bicubic');
    list.replaceChildren();
    for (const row of rows) {
      const v = row[col], width = 50 * Math.abs(v) / max;
      const line = document.createElement('div');
      line.setAttribute('role', 'listitem');
      line.className = 'm22row' + (v < 0 ? ' m22loss' : '');
      line.dataset.sample = row[0];
      line.innerHTML = '<span>' + labels[row[0]][Number(en)] + '</span><span class="m22track" aria-hidden="true"><i></i></span><b>' +
        signed(v, psnr ? 5 : 7) + '</b>';
      const bar = line.querySelector('i');
      bar.style.width = width + '%';
      bar.style.left = (v < 0 ? 50 - width : 50) + '%';
      list.append(line);
    }
  }
  switches.forEach(button => button.addEventListener('click', () => {
    metric = button.dataset.metric;
    paint();
  }));
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  paint();
})();
