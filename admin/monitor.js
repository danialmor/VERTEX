/* VERTEX · IV — مرکز کنترل (Monitoring center), ecosystem admin only. Feature VX-006.
   Source of truth: ../shared/releases.json  (ecosystem version, per-platform versions + changelog, coded feature registry).
   Rule (AGENTS.md): every new feature gets a code in releases.json; this tab lists it, expands it (Cloudflare-style row),
   and checks its connections each time it opens (every file in "check" must answer; "links" must point to known platforms). */
(function () {
  'use strict';
  var P = window.TSP; if (!P) return;
  var $ = P.$, esc = P.esc, head = P.head, B = window.BRAND || {};
  var ROOT = '../';
  var ST = { live: ['Active', 'ok'], partial: ['Partial', 'warn'], planned: ['Planned', ''], off: ['Off', 'bad'] };
  var css = '<style>#mon{font-size:13px}#mon h2{font-size:15px;margin:0 0 10px}#mon .k{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:14px}' +
    '#mon .k .card{padding:14px 16px}#mon .k b{display:block;font-size:22px;font-weight:600;line-height:1.3}#mon .k small{color:var(--muted);font-size:12px}' +
    '#mon .card{padding:16px;margin-bottom:14px}#mon .tb{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}#mon .tb input,#mon .tb select{font:inherit;font-size:12.5px;padding:7px 10px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:inherit}' +
    '#mon .tb input{flex:1 1 200px;min-width:160px;width:auto!important;margin:0}#mon .tb select{width:auto!important;flex:0 0 auto;margin:0}#mon .tb .btn{margin:0}#mon .rows{border:1px solid var(--line);border-radius:12px;overflow:hidden}' +
    '#mon .r{display:grid;grid-template-columns:18px 70px minmax(0,1fr) 150px 76px 70px 22px;gap:10px;align-items:center;padding:10px 12px;border-top:1px solid var(--line);cursor:pointer;background:var(--card)}#mon .r:first-child{border-top:0}' +
    '#mon .r:hover{background:var(--card2)}#mon .r.hd{cursor:default;background:var(--card2);color:var(--muted);font-size:11.5px;font-weight:500;padding:8px 12px}' +
    '#mon .code{font-family:ui-monospace,Menlo,monospace;font-size:12px;color:var(--brand)}#mon .nm{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mon .pl{color:var(--muted);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#mon .dot{width:9px;height:9px;border-radius:50%;background:#98a2b3;display:inline-block}#mon .dot.ok{background:#12b76a}#mon .dot.bad{background:#f04438}#mon .dot.warn{background:#f79009}' +
    '#mon .car{transition:transform .2s;color:var(--muted)}#mon .r[aria-expanded=true] .car{transform:rotate(90deg)}#mon .x{display:none;padding:12px 16px 14px 44px;border-top:1px dashed var(--line);background:var(--card2);font-size:12.5px;line-height:1.8}' +
    '#mon .r[aria-expanded=true]+.x{display:block}#mon .x dl{display:grid;grid-template-columns:110px 1fr;gap:4px 12px;margin:0}#mon .x dt{color:var(--muted)}#mon .x dd{margin:0}#mon .x code{font-size:11.5px;background:var(--card);border:1px solid var(--line);border-radius:6px;padding:1px 6px;margin:0 2px 2px 0;display:inline-block}' +
    '#mon .pv{display:grid;grid-template-columns:28px minmax(0,1fr) 70px 90px 22px;gap:10px;align-items:center}#mon .pv .ver{font-family:ui-monospace,Menlo,monospace;font-size:12px}' +
    '#mon .log{margin:6px 0 0;padding:0;list-style:none}#mon .log li{padding:4px 0;border-top:1px solid var(--line)}#mon .log li:first-child{border-top:0}#mon .log b{font-family:ui-monospace,Menlo,monospace;font-weight:500;font-size:11.5px;margin-inline-end:6px}' +
    '@media (max-width:760px){#mon .r{grid-template-columns:14px 58px minmax(0,1fr) 64px 18px}#mon .r>.c-pl,#mon .r>.c-v{display:none}#mon .x{padding-inline-start:16px}#mon .x dl{grid-template-columns:90px 1fr}}</style>';
  var pname = function (slug) { if (slug === 'ecosystem') return 'Ecosystem'; var p = B.platform && B.platform(slug); return p ? p.n + ' — ' + p.fa : slug };
  var fetchOk = function (path) { return fetch(ROOT + path + (path.indexOf('?') < 0 ? '?' : '&') + 'c=' + Date.now(), { method: 'GET', cache: 'no-store' }).then(function (r) { return r.ok }, function () { return false }) };


  /* Local AI (shared/ai, Qwen on this device, VX_AI_LOCAL in index.html): context + exact answers from the monitoring data. */
  var MR = null, MH = {};
  fetch(ROOT + 'shared/releases.json?c=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json() }).then(function (j) { MR = j }, function () { });
  var stName = { live: 'Active', partial: 'Partial', planned: 'Planned', off: 'Off' };
  window.VX_CTX = function () {
    if (!MR) return '';
    return 'You are the VERTEX control-panel assistant for the ecosystem owner. Answer briefly in Persian. Use only these facts.\n' +
      'Ecosystem version ' + MR.ecosystem.version + '. Platforms: ' + Object.keys(MR.platforms).map(function (s) { return pname(s) + ' ' + MR.platforms[s].version }).join('; ') + '.\n' +
      'Features (code | name | platform | status | connection): ' + MR.features.map(function (f) { var h = MH[f.code]; return f.code + ' | ' + f.name + ' | ' + pname(f.platform) + ' | ' + (stName[f.status] || f.status) + ' | ' + (h == null ? '?' : h.ok ? 'ok' : 'broken') }).join('\n');
  };
  window.VX_FACTS = function (q) {
    if (!MR) return ''; q = String(q || '');
    var F = MR.features, code = (q.toUpperCase().match(/\b(VX|PC|AD|MS|ML|FM|TR)-\d{3}\b/) || [])[0];
    var line = function (f) { var h = MH[f.code]; return f.code + ' · ' + f.name + ' — ' + pname(f.platform) + ' · ' + (stName[f.status] || f.status) + (h ? (h.ok ? ' · اتصال سالم' : ' · اتصال ناقص') : '') };
    if (code) { var f = F.filter(function (x) { return x.code === code })[0]; return f ? line(f) + '\n' + f.desc + (f.links.length ? '\nاتصال به: ' + f.links.map(pname).join(', ') : '') : 'No feature with code ' + code + ' Not recorded.' }
    if (/نسخه|ورژن|version/i.test(q)) return 'Ecosystem ' + MR.ecosystem.version + '\n' + Object.keys(MR.platforms).map(function (s) { return pname(s) + ': ' + MR.platforms[s].version }).join('\n');
    if (/خراب|ناقص|قطع|مشکل|broken|سالم|اتصال/i.test(q)) { var b = F.filter(function (f) { return MH[f.code] && !MH[f.code].ok }); return Object.keys(MH).length ? (b.length ? 'اتصال ناقص:\n' + b.map(line).join('\n') : 'همه‌ی اتصال‌های بررسی‌شده سالم‌اند (' + Object.keys(MH).length + ' features).') : 'Open the Control center tab to check connections.' }
    var want = /نیمه|partial/i.test(q) ? 'partial' : /برنامه|planned|آینده/i.test(q) ? 'planned' : /قابلیت|feature|فعال/i.test(q) ? 'all' : '';
    if (want) { var L = want === 'all' ? F : F.filter(function (f) { return f.status === want }); return L.length + ' قابلیت:\n' + L.map(line).join('\n') }
    return '';
  };
  function page() {
    $('#pg').innerHTML = css + head('Control center', 'Versions, features and connections of the whole ecosystem') + '<div id="mon"><div class="card">Reading…</div></div>';
    return fetch(ROOT + 'shared/releases.json?c=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json() }).then(draw, function () { $('#mon').innerHTML = '<div class="card">فایل shared/releases.json خوانده نشد.</div>' });
  }
  function draw(R) {
    MR = R;
    var F = R.features || [], PL = R.platforms || {}, health = {}, known = Object.keys(PL).concat(['ecosystem']);
    var cnt = function (s) { return F.filter(function (f) { return f.status === s }).length };
    var h = '<div class="k"><div class="card"><small>Ecosystem version</small><b class="ver">' + esc(R.ecosystem.version) + '</b></div>' +
      '<div class="card"><small>Platforms</small><b>' + Object.keys(PL).length + '</b></div>' +
      '<div class="card"><small>Features</small><b>' + F.length + '</b><small>' + cnt('live') + ' فعال · ' + cnt('partial') + ' نیمه · ' + cnt('planned') + ' برنامه</small></div>' +
      '<div class="card"><small>Connections</small><b id="mH">…</b><small id="mHs">Checking</small></div></div>';
    /* platforms */
    var ecoLast = (R.ecosystem.changelog || [])[0] || {}, lag = Object.keys(PL).filter(function (s) { var l = (PL[s].changelog || [])[0]; return l && l.date && ecoLast.date && String(l.date) > String(ecoLast.date) });
    h += '<div class="card"><h2>Version center</h2><p class="pl" style="margin:0 0 8px">تنها منبع همه‌ی شماره‌های نسخه: <code>shared/releases.json</code>. هر پلتفرم یک نسخه دارد و VERTEX یک نسخه‌ی کل؛ هر تغییر در یک پلتفرم نسخه‌ی همان پلتفرم و نسخه‌ی کل VERTEX را با هم بالا می‌برد. صفحه‌ی «درباره»ی هر پلتفرم، نوار «نسخه‌ی تازه» و این مرکز همه از همین فایل می‌خوانند.</p>' +
      '<p style="margin:0">' + (lag.length ? '<span class="chip bad">ناهماهنگ: ' + lag.map(function (s) { return esc(pname(s)) }).join(', ') + ' تغییر تازه‌تر از آخرین نسخه‌ی کل دارد</span>' : '<span class="chip ok">هماهنگ — آخرین نسخه‌ی کل ' + esc(R.ecosystem.version) + (ecoLast.date ? ' · ' + esc(ecoLast.date) : '') + '</span>') + '</p></div>';
    h += '<div class="card"><h2>Platforms and versions</h2><div class="rows">' + Object.keys(PL).map(function (s) {
      var p = PL[s], last = (p.changelog || [])[0] || {};
      return '<div class="r pv" tabindex="0" role="button" aria-expanded="false"><span>' + (B.mark ? B.mark(s, 24) : '') + '</span><span class="nm">' + esc(pname(s)) + '<br><span class="pl">' + esc((last.date ? last.date + ' · ' : '') + (last.title || '')) + '</span></span><span class="ver">' + esc(p.version) + '</span><span id="pp-' + s + '"><span class="dot"></span></span><span class="car">›</span></div>' +
        '<div class="x"><dl><dt>Path</dt><dd>' + (p.path ? '<a href="' + ROOT + p.path + '" target="_blank" rel="noopener"><code>' + esc(p.path) + '</code></a>' : '—') + '</dd><dt>Features</dt><dd>' + (F.filter(function (f) { return f.platform === s }).map(function (f) { return '<code>' + esc(f.code) + '</code>' }).join('') || '—') + '</dd></dl>' +
        '<ul class="log">' + (p.changelog || []).map(function (c) { return '<li><b>' + esc(c.v) + '</b> ' + esc(c.date || '') + ' · ' + esc(c.title) + (c.items && c.items.length ? '<br><span class="pl">' + c.items.map(esc).join(' · ') + '</span>' : '') + '</li>' }).join('') + '</ul></div>';
    }).join('') + '</div></div>';
    /* design versions (VX-009) */
    if (R.ui) { var cur = (window.VX_UI || {}).current || R.ui.official;
      h += '<div class="card"><h2>Design version</h2><div class="rows">' + R.ui.versions.map(function (u) {
        var on = u.id === cur, off = u.id === R.ui.official;
        return '<div class="r pv" style="grid-template-columns:60px minmax(0,1fr) auto;cursor:default"><span class="ver">' + esc(u.id) + '</span><span class="nm">' + esc(u.name) + (off ? ' <span class="chip ok">Official</span>' : ' <span class="chip">' + (u.status === 'preview' ? 'Preview' : esc(u.status)) + '</span>') + '<br><span class="pl">' + esc(u.note || '') + ' · ' + esc(u.base) + '</span></span>' +
          (on ? '<span class="pl">Showing now</span>' : '<button class="btn" type="button" data-ui="' + esc(u.id) + '">' + (off ? 'Back to official' : 'Preview') + '</button>') + '</div>';
      }).join('') + '</div><p class="row" style="gap:8px;margin:10px 0 0;align-items:center"><span class="pl">Panel language</span> <button class="btn" type="button" data-lang="en">English</button> <button class="btn" type="button" data-lang="fa">Persian</button></p><p class="pl" style="margin:8px 0 0">پیش‌نمایش فقط در همین مرورگر است. رسمی‌کردن برای همه: <code>admin/ui/current.js</code> and <code>releases.json → ui.official</code>.</p></div>';
    }
    /* features */
    var opts = '<option value="">All platforms</option>' + known.map(function (s) { return '<option value="' + s + '">' + esc(pname(s)) + '</option>' }).join('');
    h += '<div class="card"><h2>Features</h2><div class="tb"><input id="mQ" type="search" placeholder="Search code or name…"><select id="mP">' + opts + '</select><select id="mS"><option value="">All statuses</option>' + Object.keys(ST).map(function (k) { return '<option value="' + k + '">' + ST[k][0] + '</option>' }).join('') + '</select><button class="btn" type="button" id="mRe">Check again</button></div>' +
      '<div class="rows" id="mF"></div></div>';
    /* ecosystem changelog */
    h += '<div class="card"><h2>Ecosystem changes</h2><ul class="log">' + (R.ecosystem.changelog || []).map(function (c) { return '<li><b>' + esc(c.v) + '</b> ' + esc(c.date) + ' · ' + esc(c.title) + '<br><span class="pl">' + (c.items || []).map(esc).join(' · ') + '</span></li>' }).join('') + '</ul></div>';
    $('#mon').innerHTML = h;

    function rows() {
      var q = ($('#mQ').value || '').trim().toLowerCase(), pf = $('#mP').value, sf = $('#mS').value;
      var list = F.filter(function (f) { return (!pf || f.platform === pf) && (!sf || f.status === sf) && (!q || (f.code + ' ' + f.name + ' ' + f.desc).toLowerCase().indexOf(q) >= 0) });
      $('#mF').innerHTML = '<div class="r hd"><span></span><span>Code</span><span>feature</span><span class="c-pl">Platform</span><span>Status</span><span class="c-v">Since</span><span></span></div>' + (list.length ? list.map(function (f) {
        var st = ST[f.status] || ST.planned, hl = health[f.code], dc = hl == null ? '' : hl.ok ? 'ok' : 'bad';
        return '<div class="r" tabindex="0" role="button" aria-expanded="false" data-c="' + esc(f.code) + '"><span class="dot ' + dc + '" title="' + (hl == null ? 'Not checked' : hl.ok ? 'Connections OK' : 'Connection broken') + '"></span><span class="code">' + esc(f.code) + '</span><span class="nm">' + esc(f.name) + '</span><span class="pl c-pl">' + esc(pname(f.platform)) + '</span><span><span class="chip ' + st[1] + '">' + st[0] + '</span></span><span class="pl c-v">' + esc(f.since || '—') + '</span><span class="car">›</span></div>' +
          '<div class="x"><dl><dt>Description</dt><dd>' + esc(f.desc) + '</dd><dt>Files</dt><dd>' + ((f.files || []).map(function (x) { return '<code>' + esc(x) + '</code>' }).join('') || '—') + '</dd>' +
          '<dt>Connects to</dt><dd>' + ((f.links || []).map(function (l) { return '<span class="chip' + (known.indexOf(l) < 0 ? ' bad' : '') + '">' + esc(pname(l)) + '</span> ' }).join('') || '—') + '</dd>' +
          '<dt>Check connection</dt><dd>' + (hl ? hl.items.map(function (i) { return '<span class="dot ' + (i[1] ? 'ok' : 'bad') + '"></span> <code>' + esc(i[0]) + '</code> ' }).join('') + (hl.bad.length ? '<br><span style="color:var(--bad)">پیوند ناشناخته: ' + hl.bad.map(esc).join(', ') + '</span>' : '') : (f.check && f.check.length ? 'Checking…' : 'Nothing to check (not built yet).')) + '</dd></dl></div>';
      }).join('') : '<div class="r hd" style="justify-content:center">Nothing here.</div>');
    }
    $('#mon').onclick = function (e) { var lb = e.target.closest('[data-lang]'); if (lb) { try { localStorage.setItem('vxLang', lb.dataset.lang) } catch (x) { } location.reload(); return } var ub = e.target.closest('[data-ui]'); if (ub) { try { if (ub.dataset.ui === R.ui.official) localStorage.removeItem('vxUI'); else localStorage.setItem('vxUI', ub.dataset.ui) } catch (x) { } location.reload(); return } var r = e.target.closest('.r[role=button]'); if (!r || e.target.closest('a')) return; r.setAttribute('aria-expanded', r.getAttribute('aria-expanded') === 'true' ? 'false' : 'true') };
    $('#mon').onkeydown = function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.r[role=button]')) { e.preventDefault(); e.target.click() } };
    ['mQ', 'mP', 'mS'].forEach(function (id) { $('#' + id).oninput = rows });
    function check() {
      health = {}; rows(); var paths = {}, todo = [];
      F.forEach(function (f) { (f.check || []).forEach(function (c) { paths[c] = 1 }) });
      Object.keys(PL).forEach(function (s) { if (PL[s].path) paths[PL[s].path] = 1 });
      var res = {}; Object.keys(paths).forEach(function (p) { todo.push(fetchOk(p).then(function (ok) { res[p] = ok })) });
      Promise.all(todo).then(function () {
        var good = 0, all = 0;
        F.forEach(function (f) { var items = (f.check || []).map(function (c) { return [c, res[c]] }), bad = (f.links || []).filter(function (l) { return known.indexOf(l) < 0 }); if (!items.length && !bad.length) return; var ok = items.every(function (i) { return i[1] }) && !bad.length; health[f.code] = { ok: ok, items: items, bad: bad }; MH = health; all++; if (ok) good++ });
        Object.keys(PL).forEach(function (s) { var el = $('#pp-' + s); if (!el) return; var p = PL[s].path; el.innerHTML = p ? '<span class="dot ' + (res[p] ? 'ok' : 'bad') + '"></span> <span class="pl">' + (res[p] ? 'Reachable' : 'Not responding') + '</span>' : '<span class="dot"></span> <span class="pl">No address yet</span>' });
        $('#mH').textContent = good + ' / ' + all; $('#mHs').textContent = good === all ? 'All healthy' : (all - good) + ' feature(s) with broken connections'; $('#mH').style.color = good === all ? 'var(--ok)' : 'var(--bad)';
        rows();
      });
    }
    $('#mRe').onclick = check; check();
  }
  P.NAV_ADMIN.splice(1, 0, ['monitor', 'Control center']); P.A.monitor = page;
})();
