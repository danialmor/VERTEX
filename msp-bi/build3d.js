/* VX-189 · Intelligence › 3D model
   Shows xray.html (Danial's VERTEX X-Ray reference: reference render with progress markers + dynamic X-ray model)
   and feeds it the selected project's latest schedule: every activity is matched to one of the 39 X-ray activities
   by its name (Persian/English keywords) and to a level when the name says one (طبقه ۳, زیرزمین, همکف, B2, L05…).
   Progress per level and activity = average % of the matched schedule activities. Data: window.VX3D_SRC (index.html). */
(function () {
  'use strict';
  var MAP = [
    ['excavation', /گودبرداری|خاکبرداری|خاک برداری|excavat|earthwork/i],
    ['retention', /نیلینگ|انکر|سازه نگهبان|مهار|دیوار حائل|شمع|nailing|anchor|shoring|retention|piling/i],
    ['foundation', /فونداسیون|پی |بتن مگر|مگر|رادیه|foundation|footing|raft|lean concrete/i],
    ['fireTank', /مخزن آتش|پمپ آتش|منبع آتش|fire tank|fire pump/i],
    ['frame', /اسکلت|ستون|سقف|دال|تیر|بتن ?ریزی|قالب ?بندی|آرماتور|دیوار برشی|column|slab|beam|concrete|formwork|rebar|shear wall|frame/i],
    ['foamConcrete', /فوم ?بتن|بتن سبک|foam concrete|lightweight concrete/i],
    ['frames', /چهارچوب|چارچوب|نعل ?درگاه|door frame|window frame/i],
    ['masonry', /بنایی|دیوارچینی|دیوار چینی|تیغه|بلوک|آجر|سفت ?کاری|masonry|block|brick|partition/i],
    ['roughPlaster', /گچ و خاک|کاهگل|زبره|rough plaster|scratch coat/i],
    ['waterproofPlaster', /اندود زیر عایق|plaster under waterproof/i],
    ['wallWaterproof', /عایق ?کاری دیوار|عایق دیوار|wall waterproof/i],
    ['floorWaterproof', /عایق ?کاری کف|عایق کف|ایزوگام|floor waterproof|membrane/i],
    ['tilePlaster', /اندود زیر کاشی|plaster under tile/i],
    ['wallTile', /کاشی|wall tile/i],
    ['ceramic', /سرامیک|کف ?پوش|پارکت|ceramic|floor tile|flooring/i],
    ['whitePlaster', /گچ سفید|سفیدکاری|white plaster|finish plaster|تراز|شمشه/i],
    ['ceiling', /سقف کاذب|کناف|دکوراتیو|ceiling|drywall/i],
    ['stone', /سنگ ?کاری|سنگ کف|سنگ پله|stone/i],
    ['paint', /رنگ|نقاشی|paint/i],
    ['security', /دوربین|نظارت تصویری|دزدگیر|اعلام حریق|cctv|security|alarm|access control/i],
    ['electrical3', /نصب کلید|پریز|چراغ|تابلو|راه ?اندازی برق|electrical final|switch|socket|luminaire|panel/i],
    ['electrical2', /سیم ?کشی|کابل ?کشی|wiring|cabling/i],
    ['electrical1', /لوله ?گذاری برق|قوطی|داکت برق|برق|electric|conduit/i],
    ['mechanical3', /نصب نهایی|شیرآلات|رادیات|فن ?کویل|پکیج|هواساز|چیلر|موتورخانه|تست پنج لایه|mechanical final|fixture|fan ?coil|radiator|boiler|chiller/i],
    ['mechanical2', /کلکتور|رایزر|اسپرینکلر|کانال|riser|sprinkler|duct/i],
    ['mechanical1', /لوله|سرمایش|گرمایش|آب ?رسانی|فاضلاب|شیار ?زنی|مکانیک|تاسیسات|تأسیسات|plumb|pipe|hvac|mechanical|drain/i],
    ['northFacade', /نمای شمال|north facade/i], ['southFacade', /نمای جنوب|south facade/i], ['eastFacade', /نمای شرق|east facade/i], ['westFacade', /نمای غرب|west facade/i],
    ['roofGarden', /روف ?گاردن|بام سبز|roof garden|green roof/i],
    ['elevator', /آسانسور|elevator|lift/i],
    ['stairs', /راه ?پله|stair/i],
    ['lobby', /لابی|lobby/i],
    ['landscape', /محوطه|فضای سبز|landscap|courtyard/i],
    ['basementFinish', /پارکینگ|basement finish|parking/i],
    ['doorsWindows', /نصب درب|درب|پنجره|door|window/i],
    ['skirting', /قرنیز|skirting/i],
    ['decor', /دکور|مبلمان|کابینت|تجهیز|تحویل|decor|furnit|cabinet|handover/i]
  ];
  var FAC = /نما|کرتین|cladding|facade|façade|curtain/i;
  var NUM = { '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9, '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9 };
  function en(s) { return String(s || '').replace(/[۰-۹٠-٩]/g, function (d) { return NUM[d] }) }
  function floorOf(n) {
    n = en(n); var m;
    if ((m = /(?:زیرزمین|منفی|basement|\bB)\s*-?\s*(\d+)/i.exec(n))) return -(+m[1]);
    if (/زیرزمین|basement/i.test(n)) return -1;
    if (/همکف|ground/i.test(n)) return 0;
    if ((m = /(?:طبقه|floor|level|\bL)\s*(-?\d+)/i.exec(n))) return +m[1];
    return null;
  }
  function keyOf(n) { for (var i = 0; i < MAP.length; i++) if (MAP[i][1].test(n)) return MAP[i][0]; if (FAC.test(n)) return '*facade'; return null }
  function pct(p) { p = +p || 0; return Math.max(0, Math.min(100, p > 1.0001 ? p : p * 100)) }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }

  function project(code) {
    var T = ((window.VX3D_SRC && VX3D_SRC.tasks(code)) || []).filter(function (t) { return t && !t.sum && t.n }), fl = [], rows = [], other = [];
    T.forEach(function (t) { var k = keyOf(t.n), f = floorOf(t.n), p = pct(t.p); if (f != null) fl.push(f); if (k) rows.push({ k: k, f: f, p: p, n: t.n }); else other.push({ n: t.n, p: p }) });
    var up = Math.max.apply(null, [0].concat(fl.filter(function (f) { return f > 0 }))), bs = -Math.min.apply(null, [0].concat(fl.filter(function (f) { return f < 0 })));
    if (!up) up = 8; if (!bs) bs = 3; up = Math.min(up, 30); bs = Math.min(bs, 10);
    var lv = []; for (var i = -bs; i <= up; i++) lv.push(i);
    var acc = {};
    function add(k, f, p) { var id = f + ':' + k; (acc[id] = acc[id] || []).push(p) }
    rows.forEach(function (r) {
      var ks = r.k === '*facade' ? ['northFacade', 'southFacade', 'eastFacade', 'westFacade'] : [r.k];
      ks.forEach(function (k) {
        if (/^(excavation|retention|foundation|fireTank)$/.test(k)) return add(k, -bs, r.p);
        if (k === 'roofGarden') return add(k, up, r.p);
        if (k === 'lobby' || k === 'landscape') return add(k, 0, r.p);
        if (r.f != null && r.f >= -bs && r.f <= up) return add(k, r.f, r.p);
        lv.forEach(function (f) { if (k === 'basementFinish' ? f < 0 : /Facade$/.test(k) ? f >= 0 : true) add(k, f, r.p) });
      });
    });
    var progress = {}; Object.keys(acc).forEach(function (id) { var a = acc[id]; progress[id] = Math.round(a.reduce(function (s, v) { return s + v }, 0) / a.length) });
    return { upper: up, basement: bs, progress: progress, matched: rows.length, total: T.length, other: other, live: rows.filter(function (r) { return r.p > 0 && r.p < 100 }) };
  }

  function css() {
    if (document.getElementById('vx3dCss')) return; var st = document.createElement('style'); st.id = 'vx3dCss';
    st.textContent = '.x3d .top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:10px}.x3d .top select{padding:6px 10px;border-radius:10px}.x3d .top span{opacity:.75}' +
      '.x3d iframe{width:100%;height:min(80vh,800px);min-height:520px;border:0;border-radius:var(--r-l,18px);background:transparent;display:block}' +
      '.x3d details{margin-top:10px}.x3d details li{margin:2px 0}';
    document.head.appendChild(st);
  }

  /* the model page takes the dashboard's own colours (light or dark theme) */
  function theme(fr) {
    var d = fr.contentDocument; if (!d) return; var cs = getComputedStyle(document.documentElement), bs = getComputedStyle(document.body);
    function v(n, f) { var x = cs.getPropertyValue(n).trim(); return x || f }
    var ink = v('--ink', bs.color || '#1f2347'), mut = v('--muted', '#6b7280'), line = v('--line', 'rgba(31,35,71,.13)'), card = v('--card', 'rgba(255,255,255,.7)'), acc = v('--acc', v('--accent', '#6d4aff'));
    var dark = document.documentElement.classList.contains('dark') || /^(#0|#1|rgb\(\s*[0-3]?\d,)/.test(v('--bg', ''));
    var st = d.getElementById('vxTheme') || d.head.appendChild(d.createElement('style')); st.id = 'vxTheme';
    st.textContent = 'body{background:transparent!important;color:' + ink + '!important;font-family:' + bs.fontFamily.replace(/'/g, '"') + '!important}*{font-family:inherit}header{display:none!important}main{height:100vh!important;grid-template-columns:260px 1fr!important}' +
      'aside{background:' + card + '!important;border:1px solid ' + line + '!important;border-radius:18px;margin:0 10px 0 0}h3,small,#status,#modeHint,aside p,#refNote,#legend{color:' + mut + '!important}b{color:' + acc + '!important}#pct{color:' + acc + '!important}' +
      'input,select,button{background:' + (dark ? 'rgba(255,255,255,.06)' : '#fff') + '!important;color:' + ink + '!important;border:1px solid ' + line + '!important;border-radius:10px!important}button:hover{filter:brightness(.97)}#referenceMode.active,#modelMode.active{background:' + acc + '!important;color:#fff!important;border-color:' + acc + '!important}' +
      'input[type=range]{accent-color:' + acc + '}#view{background:' + (dark ? 'radial-gradient(ellipse at center,#172b40,#08111e 72%)' : 'radial-gradient(ellipse at center,rgba(255,255,255,.75),rgba(235,238,250,.35) 75%)') + '!important;border-radius:18px;border:1px solid ' + line + '}' +
      '#info b{color:' + ink + '!important}#summary{color:' + ink + '}';
  }

  function ui(el) {
    css(); var S = window.VX3D_SRC; if (!S) { el.innerHTML = '<div class="card"><p>Project data is not ready yet.</p></div>'; return }
    var code = S.code(), D = project(code);
    el.innerHTML = '<div class="x3d">' +
      '<iframe id="x3dF" title="VERTEX X-Ray" src="xray.html?v=1" translate="no"></iframe>' +
      (D.other.length ? '<details><summary>' + D.other.length + ' activities not placed on the model</summary><ul>' + D.other.slice(0, 60).map(function (o) { return '<li>' + esc(o.n) + ' · ' + Math.round(o.p) + '%</li>' }).join('') + '</ul></details>' : '') + '</div>';
    var fr = el.querySelector('#x3dF');
    function feed() { try { var X = fr.contentWindow && fr.contentWindow.VertexXRay; if (!X) return false; theme(fr); X.loadProject({ upper: D.upper, basement: D.basement, progress: D.progress }); var s = fr.contentDocument.getElementById('status'); if (s) s.textContent = (S.name(code) || code) + ' · latest schedule'; return true } catch (e) { return false } }
    fr.addEventListener('load', function () { if (!feed()) setTimeout(feed, 300) });
  }

  window.VX3D = { ui: ui, project: project };
})();
