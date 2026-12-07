/* VX-189 · 3D activity model (Intelligence › 3D model)
   A schematic, exploded residential building. Each building system lights up when the selected
   project has activities in progress for it; the rest fade. Activities are sorted into systems by
   their names (Persian and English keywords) and, when the name says so, by floor.
   Data: window.VX3D_SRC (set in index.html). Three.js from jsDelivr, loaded once. */
(function () {
  'use strict';
  var SYS = [
    { k: 'exc', n: 'Excavation & retention', c: 0xc9772b, re: /گودبرداری|خاکبرداری|خاک برداری|نیلینگ|انکر|سازه نگهبان|مهار|شمع|excavat|retention|nailing|anchor|shoring|earthwork/i },
    { k: 'fnd', n: 'Foundation', c: 0x8b7cf6, re: /فونداسیون|پی |پی‌|بتن مگر|مگر|راد?یه|foundation|footing|raft|lean concrete|waterproof/i },
    { k: 'str', n: 'Structure', c: 0x4da3ff, re: /اسکلت|ستون|سقف|دال|تیر|بتن ?ریزی|قالب|آرماتور|دیوار برشی|سازه|structure|column|slab|beam|concrete|formwork|rebar|shear wall|steel/i },
    { k: 'mas', n: 'Masonry / walls', c: 0xf08a24, re: /بنایی|دیوارچینی|دیوار چینی|تیغه|بلوک|آجر|سفت ?کاری|masonry|block|brick|partition|wall/i },
    { k: 'mec', n: 'Mechanical', c: 0x2f7bff, re: /سرمایش|گرمایش|کلکتور|شیر |شیرآلات|پنج لایه|رایزر|فن ?کویل|رادیات|پکیج|شیار ?زنی|مکانیک|تاسیسات|تأسیسات|لوله|آب ?رسانی|فاضلاب|کانال|هواساز|چیلر|موتورخانه|اسپرینکلر|آتش ?نشانی|mechanical|plumb|pipe|hvac|duct|sprinkler|fire/i },
    { k: 'ele', n: 'Electrical', c: 0xf5c518, re: /قوطی|لوله ?گذاری برق|برق|کابل|تابلو|روشنایی|سیم ?کشی|داکت|electric|cable|lighting|wiring|panel board|switchgear/i },
    { k: 'fac', n: 'Facade', c: 0x9fb4c7, re: /نما|سنگ ?نما|کرتین|شیشه|پنجره|facade|façade|curtain|cladding|window|glazing/i },
    { k: 'fin', n: 'Finishing', c: 0xb36bff, re: /تراز|شمشه|زیرسازی|عایق|نازک ?کاری|گچ|کاشی|سرامیک|رنگ|کف ?سازی|سقف کاذب|اندود|finish|plaster|tile|paint|screed|ceiling|flooring/i },
    { k: 'fit', n: 'Final fit-out', c: 0x22c3a6, re: /تجهیز|مبلمان|کابینت|درب|در |لوازم|نصب نهایی|تحویل|fit-?out|furnit|cabinet|door|handover|appliance/i },
    { k: 'com', n: 'Common areas', c: 0x3cc36b, re: /لابی|محوطه|فضای سبز|پارکینگ|راه ?پله|آسانسور|بام|روف|مشاعات|lobby|landscap|parking|stair|elevator|lift|roof|common/i }
  ];
  var FLOOR_RE = /(?:طبقه|floor|level|tabaghe)\s*(-?\d+|منفی\s*\d+|زیرزمین|همکف|ground|basement)/i;
  var NUM = { '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9 };
  function faNum(s) { return String(s).replace(/[۰-۹]/g, function (d) { return NUM[d] }) }
  function floorOf(n) { var m = FLOOR_RE.exec(faNum(n)); if (!m) return null; var v = m[1]; if (/همکف|ground/i.test(v)) return 0; if (/زیرزمین|basement/i.test(v)) return -1; var x = /منفی\s*(\d+)/.exec(v); if (x) return -(+x[1]); return parseInt(v, 10) }
  function when(v) { if (v == null || v === '') return NaN; if (typeof v === 'number') return v; var t = Date.parse(v); return t }
  function pct(p) { p = +p || 0; return p > 1.0001 ? p / 100 : p }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }

  /* activities in progress: started, not finished (by % or by dates around today) */
  function active(code) {
    var T = (window.VX3D_SRC && VX3D_SRC.tasks(code)) || [], now = Date.now(), out = [];
    T.forEach(function (t) {
      if (!t || t.sum) return; var p = pct(t.p), s = when(t.s), f = when(t.f);
      var go = (p > 0 && p < 1) || (p === 0 && s <= now && (isNaN(f) || f >= now - 864e5));
      if (!go) return; var sys = null; for (var i = 0; i < SYS.length; i++) if (SYS[i].re.test(t.n || '')) { sys = SYS[i].k; break }
      out.push({ n: t.n || '', p: p, sys: sys || 'oth', guess: !sys, fl: floorOf(t.n || ''), f: f });
    });
    return out;
  }

  var THREEP = null;
  function three() {
    if (window.THREE) return Promise.resolve(window.THREE);
    if (THREEP) return THREEP;
    THREEP = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'; s.onload = function () { res(window.THREE) }; s.onerror = function () { THREEP = null; rej(new Error('3D library could not load')) }; document.head.appendChild(s) });
    return THREEP;
  }

  var ST = { raf: 0, ro: null, sel: null };
  function stop() { cancelAnimationFrame(ST.raf); ST.raf = 0; if (ST.ro) { try { ST.ro.disconnect() } catch (e) {} ST.ro = null } if (ST.r) { try { ST.r.dispose() } catch (e) {} ST.r = null } }

  function css() {
    if (document.getElementById('vx3dCss')) return; var st = document.createElement('style'); st.id = 'vx3dCss';
    st.textContent = '.b3d{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:14px}.b3d .stage{position:relative;min-height:520px;border-radius:18px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#1d2a44,#0b1220 70%)}.b3d canvas{display:block;width:100%;height:100%;touch-action:none;cursor:grab}' +
      '.b3d .tip{position:absolute;inset-inline-start:12px;bottom:10px;color:#cbd5e1;font-size:12px;opacity:.75}.b3d .side{display:flex;flex-direction:column;gap:8px;max-height:560px;overflow:auto}' +
      '.b3d .sy{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:12px;border:1px solid var(--line,#e5e7eb);background:var(--card,#fff);cursor:pointer;text-align:start;font:inherit;color:inherit}.b3d .sy i{width:12px;height:12px;border-radius:4px;flex:none}.b3d .sy b{flex:1;font-weight:600}.b3d .sy em{font-style:normal;font-size:12px;opacity:.7}' +
      '.b3d .sy.on{box-shadow:0 0 0 2px var(--sc) inset}.b3d .sy.off{opacity:.55}.b3d .act{font-size:12.5px;padding:6px 10px;border-inline-start:3px solid var(--sc);margin:2px 0;background:var(--card,#fff);border-radius:8px}.b3d .act small{opacity:.65}' +
      '.b3d .top{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:10px;align-items:center}.b3d .top select{padding:6px 10px;border-radius:10px}' +
      '@media(max-width:900px){.b3d{grid-template-columns:1fr}.b3d .stage{min-height:380px}}';
    document.head.appendChild(st);
  }

  function ui(el) {
    stop(); css(); var S = window.VX3D_SRC; if (!S) { el.innerHTML = '<div class="card"><p>Project data is not ready yet.</p></div>'; return }
    var code = S.code(), L = S.list(), A = active(code), by = {};
    SYS.forEach(function (s) { by[s.k] = [] }); by.oth = []; A.forEach(function (a) { by[a.sys].push(a) });
    var opts = L.map(function (x) { return '<option value="' + esc(x.c) + '"' + (x.c === code ? ' selected' : '') + '>' + esc(x.c + ' · ' + x.n) + '</option>' }).join('');
    var side = SYS.map(function (s) {
      var n = by[s.k].length, col = '#' + s.c.toString(16).padStart(6, '0');
      return '<button type="button" class="sy ' + (n ? 'on' : 'off') + '" data-b3s="' + s.k + '" style="--sc:' + col + '"><i style="background:' + col + '"></i><b>' + s.n + '</b><em>' + (n ? n + ' in progress' : 'idle') + '</em></button>' +
        (n ? by[s.k].slice(0, 6).map(function (a) { return '<div class="act" style="--sc:' + col + '">' + esc(a.n) + ' <small>· ' + Math.round(a.p * 100) + '%' + (a.fl != null ? ' · floor ' + a.fl : '') + '</small></div>' }).join('') + (n > 6 ? '<div class="act" style="--sc:' + col + '"><small>+' + (n - 6) + ' more</small></div>' : '') : '');
    }).join('') + (by.oth.length ? '<div class="sy off" style="--sc:#94a3b8"><i style="background:#94a3b8"></i><b>Other (not placed on the model)</b><em>' + by.oth.length + '</em></div>' + by.oth.slice(0, 8).map(function (a) { return '<div class="act" style="--sc:#94a3b8">' + esc(a.n) + ' <small>· ' + Math.round(a.p * 100) + '%</small></div>' }).join('') : '');
    el.innerHTML = '<div class="card b3d"><div class="top"><h2 style="margin:0">3D activity model</h2><select id="b3dP" aria-label="Project">' + opts + '</select><span style="opacity:.7">' + (A.length ? A.length + ' activities in progress' : 'No activity in progress in the latest schedule') + '</span></div>' +
      '<div class="stage" id="b3dStage"><canvas id="b3dCv"></canvas><div class="tip">Drag to turn · pinch or scroll to zoom · tap a system on the right to focus it</div></div><div class="side">' + side + '</div></div>';
    var sel = el.querySelector('#b3dP'); if (sel) sel.onchange = function () { S.set(sel.value); setTimeout(function () { ui(el) }, 80) };
    [].forEach.call(el.querySelectorAll('[data-b3s]'), function (b) { b.onclick = function () { ST.sel = ST.sel === b.dataset.b3s ? null : b.dataset.b3s; [].forEach.call(el.querySelectorAll('[data-b3s]'), function (x) { x.style.outline = x.dataset.b3s === ST.sel ? '2px solid var(--sc)' : '' }) } });
    three().then(function (T) { draw(T, el.querySelector('#b3dStage'), by) }).catch(function (e) { var st = el.querySelector('#b3dStage'); if (st) st.innerHTML = '<p style="color:#cbd5e1;padding:20px">' + esc(e.message) + ' — check the internet connection and open the tab again.</p>' });
  }

  function draw(T, stage, by) {
    if (!stage || !stage.isConnected) return; var cv = stage.querySelector('canvas');
    var r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); ST.r = r;
    var sc = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 0.1, 500);
    sc.add(new T.HemisphereLight(0xdfe8ff, 0x2a1d10, 0.9)); var dl = new T.DirectionalLight(0xffffff, 0.8); dl.position.set(30, 50, 25); sc.add(dl);
    var G = new T.Group(); sc.add(G); var M = {};
    var FL = 8, BS = 2, H = 3, W = 18, D = 12;   // floors above ground, basements, floor height, width, depth
    function mat(k) {
      var s = SYS.filter(function (x) { return x.k === k })[0], on = by[k] && by[k].length;
      var m = new T.MeshStandardMaterial({ color: s.c, transparent: true, opacity: on ? 0.92 : 0.13, emissive: on ? s.c : 0x000000, emissiveIntensity: on ? 0.25 : 0, roughness: 0.6, metalness: 0.1, depthWrite: !!on });
      (M[k] = M[k] || []).push(m); return m;
    }
    function floorsOn(k) { var F = {}; (by[k] || []).forEach(function (a) { if (a.fl != null) F[a.fl] = 1 }); return Object.keys(F).length ? F : null }
    function box(k, w, h, d, x, y, z, fl) { var g = new T.Mesh(new T.BoxGeometry(w, h, d), mat(k)); g.position.set(x, y, z); g.userData = { k: k, fl: fl }; G.add(g); return g }
    function cyl(k, rad, h, x, y, z) { var g = new T.Mesh(new T.CylinderGeometry(rad, rad, h, 10), mat(k)); g.position.set(x, y, z); g.userData = { k: k }; G.add(g); return g }
    var top = FL * H, bot = -BS * H;
    box('exc', W + 8, BS * H + 1.5, D + 8, 0, bot / 2 - 0.75, 0);                                   // excavation pit and soil
    for (var a = -1; a <= 1; a += 2) for (var i = 0; i < 4; i++) cyl('exc', 0.12, 4, a * (W / 2 + 2.6), bot + 2 + i * 1.3, -D / 2 + 3 + i * 2).rotation.z = a * 1.2;   // anchors
    box('fnd', W + 2, 1.2, D + 2, 0, bot - 0.6, 0);
    for (var px = 0; px < 7; px++) for (var pz = 0; pz < 3; pz++) cyl('fnd', 0.35, 3, -W / 2 + 1 + px * (W - 2) / 6, bot - 2.6, -D / 2 + 1 + pz * (D - 2) / 2);   // piles
    for (var f = -BS; f <= FL; f++) {
      var y = f * H; box('str', W, 0.35, D, 0, y, 0, f);                                             // slabs
      if (f < FL) for (var cx = 0; cx < 5; cx++) for (var cz = 0; cz < 3; cz++) box('str', 0.45, H, 0.45, -W / 2 + 0.6 + cx * (W - 1.2) / 4, y + H / 2, -D / 2 + 0.6 + cz * (D - 1.2) / 2, f);
      if (f >= 0 && f < FL) {
        box('mas', W - 1.5, H - 0.4, 0.25, 0, y + H / 2, -D / 2 + 0.3, f);                           // back wall
        box('mas', 0.25, H - 0.4, D - 1.5, -W / 4, y + H / 2, 0, f);                                 // partition
        box('fin', W / 2 - 1.5, 0.08, D - 2, W / 4 + 0.2, y + 0.24, 0, f);                           // floor finish
        box('fin', W / 2 - 1.5, 0.06, D - 2, W / 4 + 0.2, y + H - 0.25, 0, f);                       // ceiling
        box('fit', 1.6, 0.7, 0.8, W / 4 + 2, y + 0.6, -1, f); box('fit', 0.9, 1.6, 0.5, W / 2 - 1.2, y + 1, -D / 2 + 1.2, f);   // furniture
        box('fac', 0.3, H - 0.3, D, -W / 2 - 3.2, y + H / 2, 0, f);                                  // exploded facade
      }
      if (f < 0) for (var car = 0; car < 3; car++) box('com', 1.8, 1, 3.6, -W / 4 + car * 3.2, y + 0.7, 1.5, f);   // parking
    }
    cyl('mec', 0.28, top - bot, -W / 2 + 2.4, (top + bot) / 2, -D / 2 + 1.4); cyl('mec', 0.22, top - bot, -W / 2 + 3.1, (top + bot) / 2, -D / 2 + 1.4);
    box('mec', 2.2, 2.5, 2.5, W / 2 - 2.5, bot + 1.6, -D / 2 + 2);                                    // plant room
    cyl('ele', 0.14, top - bot, -W / 2 + 3.8, (top + bot) / 2, -D / 2 + 1.4); box('ele', 0.6, 1.2, 0.3, -W / 2 + 3.8, 1.2, -D / 2 + 1.7);
    box('com', 2.2, top - bot + 2, 2.2, W / 2 - 3.5, (top + bot) / 2 + 1, D / 2 - 2);                  // elevator / stair core
    box('com', W + 1, 0.4, D + 1, 0, top + 0.3, 0);                                                     // roof
    for (var tr = 0; tr < 5; tr++) { var tg = new T.Mesh(new T.SphereGeometry(0.9, 10, 8), mat('com')); tg.position.set(-W / 2 + 2 + tr * 3.4, top + 1.6, D / 2 - 2); tg.userData = { k: 'com' }; G.add(tg) }
    // floors named in activity names light only those floors
    G.children.forEach(function (o) { var k = o.userData.k, F = floorsOn(k); if (F && o.userData.fl != null && !F[o.userData.fl]) { o.material = o.material.clone(); o.material.opacity = 0.13; o.material.emissiveIntensity = 0; o.userData.dim = 1 } });
    G.position.y = -(top + bot) / 2; G.rotation.y = -0.6;
    var rot = -0.6, tilt = 0.32, dist = 62, drag = null, pin = null;
    function size() { var w = stage.clientWidth || 600, h = stage.clientHeight || 520; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() }
    function place() { cam.position.set(Math.sin(rot) * Math.cos(tilt) * dist, Math.sin(tilt) * dist, Math.cos(rot) * Math.cos(tilt) * dist); cam.lookAt(0, 0, 0) }
    cv.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; cv.setPointerCapture(e.pointerId) });
    cv.addEventListener('pointermove', function (e) { if (!drag || pin) return; rot -= (e.clientX - drag.x) * 0.008; tilt = Math.max(-0.2, Math.min(1.3, tilt + (e.clientY - drag.y) * 0.006)); drag = { x: e.clientX, y: e.clientY } });
    cv.addEventListener('pointerup', function () { drag = null });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); dist = Math.max(25, Math.min(120, dist + e.deltaY * 0.05)) }, { passive: false });
    cv.addEventListener('touchmove', function (e) { if (e.touches.length === 2) { var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pin) dist = Math.max(25, Math.min(120, dist * pin / d)); pin = d; e.preventDefault() } }, { passive: false });
    cv.addEventListener('touchend', function () { pin = null });
    if (window.ResizeObserver) { ST.ro = new ResizeObserver(size); ST.ro.observe(stage) }
    size(); var t0 = performance.now(), calm = /reduce/.test(document.documentElement.className) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    (function loop(t) {
      if (!stage.isConnected) { stop(); return }
      var k = (Math.sin((t - t0) / 420) + 1) / 2;
      SYS.forEach(function (s) { var on = by[s.k] && by[s.k].length, foc = ST.sel; (M[s.k] || []).forEach(function (m) { if (!on) { m.opacity = foc && foc !== s.k ? 0.06 : 0.13; return } m.emissiveIntensity = calm ? 0.35 : 0.15 + 0.4 * k; m.opacity = foc && foc !== s.k ? 0.25 : 0.92 }) });
      if (!drag && !calm && !ST.sel) rot += 0.0015; place(); r.render(sc, cam); ST.raf = requestAnimationFrame(loop);
    })(t0);
  }

  window.VX3D = { ui: ui, active: active, systems: SYS };
})();
