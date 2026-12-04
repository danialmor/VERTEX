/* VERTEX · date kinds. Three kinds of date exist across the site; every heading that shows one gets its sign:
   First plan (flag: where we started, red) · Current plan (pin: where we are now, blue) · New plan (spark arrow: where we can get, green). */
(function () {
  'use strict';
  var K = {
    fp: { re: /^\s*(first plan|baseline|planned (start|finish|end)|start \(planned\)|finish \(planned\)|(شروع|پایان) ?(\(برنامه\)|برنامه[‌ ]?ای)|برنامه[‌ ]?ی? ?(اولیه|ابتدایی)|تاریخ پایان برنامه[‌ ]?ی? ?(اولیه|ابتدایی)|delay vs first plan)/i, t: 'First plan: the dates of the first approved schedule (baseline). Used as the reference for delay.', p: 'M5 21V4M5 4h11l-2 4 2 4H5' },
    cu: { re: /^\s*(current|updated|today'?s plan|range|start|finish|end|شروع|پایان|برنامه[‌ ]?ی? ?فعلی|فعلی|پایان فعلی|بازه)/i, t: 'Current plan: the dates in the latest uploaded schedule (where the project stands now).', p: 'M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z' },
    nw: { re: /^\s*(new plan|new finish|new start|new dur|new\b|بسته[‌ ]?ی? ?تازه|recovery (finish|start|duration)|برنامه[‌ ]?ی? ?تازه|تازه|جدید|تاریخ پایان جدید|مدت جدید)/i, t: 'New plan: the dates proposed by the AI Planner to recover the delay.', p: 'M4 12h12M12 6l6 6-6 6M19 4l.8 1.7L21.5 6.5l-1.7.8L19 9l-.8-1.7-1.7-.8 1.7-.8z' }
  };
  var css = '.dki{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:5px;margin-inline-end:4px;vertical-align:-3px;flex:0 0 auto}.dki svg{width:11px;height:11px}'
    + '.dki.fp{background:rgba(240,68,56,.14);color:#d92d20}.dki.cu{background:rgba(47,120,196,.16);color:#2f78c4}.dki.nw{background:rgba(18,183,106,.16);color:#079455}'
    + 'html[data-theme=dark] .dki.fp{color:#f97066}html[data-theme=dark] .dki.cu{color:#84adff}html[data-theme=dark] .dki.nw{color:#47cd89}'
    + '.vxdk{position:fixed;inset-inline-end:16px;bottom:14px;z-index:50;display:flex;gap:10px;align-items:center;padding:5px 10px;border-radius:999px;background:var(--glass2,#fff);border:1px solid var(--line,#ddd);font-size:11px;box-shadow:0 4px 14px rgba(0,0,0,.08)}.vxdk span{display:inline-flex;align-items:center;white-space:nowrap}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var ico = function (k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + K[k].p + '"/></svg>' };
  var HC = { fp: 'fp', dt: 'cu', nw: 'nw' };
  function kind(txt, el) { var h = el && el.getAttribute && el.getAttribute('data-hc'); if (h && HC[h]) return HC[h]; for (var k in K) if (K[k].re.test(txt)) return k; return '' }
  var SEL = 'th, .whc, .sum small, .stat small, .kv dt, .msh b, label, .sum .sfp small';
  function mark(root) {
    [].forEach.call((root || document).querySelectorAll('i.dki:empty'), function (i) { var k = ['fp', 'cu', 'nw'].filter(function (x) { return i.classList.contains(x) })[0]; if (k) { i.innerHTML = ico(k); if (!i.title) i.title = K[k].t } });
    [].forEach.call((root || document).querySelectorAll(SEL), function (el) {
      if (el.querySelector('.dki,select') || el.closest('.vxdk,#nav,.top')) return;
      var tx = (el.textContent || '').replace(/[▼▲▾▸]/g, '').trim(); if (!tx || tx.length > 60) return;
      var k = kind(tx, el); if (!k) return;
      var i = document.createElement('i'); i.className = 'dki ' + k; i.innerHTML = ico(k); i.setAttribute('aria-hidden', 'true'); el.insertBefore(i, el.firstChild); el.title = el.title || K[k].t
    })
  }
  var q = 0; new MutationObserver(function () { if (q) return; q = setTimeout(function () { q = 0; mark() }, 120) }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('load', function () { mark() }); setTimeout(mark, 1500);
  window.VXDK = { mark: mark, icon: function (k) { return '<i class="dki ' + k + '" title="' + K[k].t + '">' + ico(k) + '</i>' } };
})();
