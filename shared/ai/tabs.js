/* VERTEX · AI II — platform tabs on the AI page (ai/index.html), 1405/09/14.
   Loaded by shared/ai/ai.js whenever the assistant goes full screen, on every page — one AI, same tabs everywhere.
   Tab bar at the top: Chat (the assistant, unchanged) · Services · Usage · Compare · Prompts · Free tier (Danial only).
   Every tab reads the same engine as the chat (shared/ai/ai.js → VXAI.services / VXAI.askVia / VXAI.send) and the same cloud docs:
   ai-config (services), ai-usage (14-day usage), ai-prompts (prompt library). Free tier uses shared/ai/freetier-core.js (VXFREE).
   Only Danial (session role admin) sees "Free tier" and can add/edit/delete prompts. Last tab is remembered (localStorage vxaiTab). */
(function () {
  'use strict';
  var ADM = (function () { try { var x = JSON.parse(localStorage.getItem('vxSess') || sessionStorage.getItem('vxSess') || 'null'); return !!(x && x.role === 'admin') } catch (e) { return false } })();
  var TABS = [['chat', 'Chat'], ['svc', 'Services'], ['use', 'Usage'], ['cmp', 'Compare'], ['lib', 'Prompts']].concat(ADM ? [['free', 'Free tier']] : []);
  var cur = 'chat'; try { var t0 = localStorage.getItem('vxaiTab'); if (TABS.some(function (t) { return t[0] === t0 })) cur = t0 } catch (e) { }
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) };
  var CL = function () { return window.VX_CLOUD && VX_CLOUD.on ? VX_CLOUD : null };
  var ROOT = (function () { try { return new URL('../../', [].map.call(document.scripts, function (x) { return x.src }).filter(function (x) { return /shared\/ai\/tabs\.js/.test(x) })[0]).href } catch (e) { return '../' } })();
  var CSS = '#vxaiTb[hidden],#vxaiPane[hidden]{display:none!important}#vxaiTb{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2147483000;display:flex;gap:4px;padding:4px;border-radius:10px;background:rgba(255,255,255,.92);border:1px solid rgba(0,0,0,.08);box-shadow:0 4px 16px rgba(0,0,0,.06);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);font:500 13px Geist,Vazirmatn,system-ui,sans-serif;max-width:calc(100vw - 24px);overflow-x:auto;scrollbar-width:none}'
    + '#vxaiTb button{border:0;background:transparent;color:rgba(0,0,0,.6);padding:7px 14px;border-radius:7px;font:inherit;cursor:pointer;white-space:nowrap}#vxaiTb button:hover{background:rgba(0,0,0,.05)}#vxaiTb button.on{background:#000;color:#fff}'
    + '#vxaiPane{position:fixed;inset:66px 0 0 0;z-index:2147482990;background:#fff;color:#1e2939;overflow:auto;font:14px/1.6 Geist,Vazirmatn,system-ui,sans-serif;padding:24px clamp(16px,4vw,64px) 40px}'
    + '#vxaiPane h2{margin:0 0 4px;font-size:22px;font-weight:600;letter-spacing:-.02em}#vxaiPane .sub{color:rgba(0,0,0,.5);margin:0 0 18px;font-size:13px}'
    + '#vxaiPane .kp{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:16px}#vxaiPane .k{border:1px solid rgba(0,0,0,.08);border-radius:10px;padding:12px 14px}#vxaiPane .k small{color:rgba(0,0,0,.5);display:block}#vxaiPane .k b{font-size:22px;font-weight:600}'
    + '#vxaiPane .bx{border:1px solid rgba(0,0,0,.08);border-radius:10px;padding:14px;margin-bottom:16px}#vxaiPane .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
    + '#vxaiPane table{width:100%;border-collapse:collapse;font-size:13px}#vxaiPane th{text-align:start;color:rgba(0,0,0,.5);font-weight:500;padding:8px;border-bottom:1px solid rgba(0,0,0,.08)}#vxaiPane td{padding:8px;border-bottom:1px solid rgba(0,0,0,.05);vertical-align:top}'
    + '#vxaiPane .btn{height:34px;padding:0 14px;border-radius:8px;border:1px solid rgba(0,0,0,.12);background:#fff;color:#000;font:inherit;font-size:13px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}#vxaiPane .btn.p{background:#000;color:#fff;border-color:#000}#vxaiPane .btn:disabled{opacity:.5;cursor:default}'
    + '#vxaiPane .tag{font-size:11px;padding:1px 7px;border-radius:99px;background:rgba(0,0,0,.06);color:rgba(0,0,0,.6);margin-inline-start:6px}#vxaiPane .ok{color:#1f9d6b}#vxaiPane .q{color:#d68910}#vxaiPane .bad{color:#c0392b}#vxaiPane .mu{color:rgba(0,0,0,.45)}'
    + '#vxaiPane label,#vxaiPane td,#vxaiPane b{color:inherit}#vxaiPane textarea,#vxaiPane input[type=text]{width:100%;box-sizing:border-box;border:1px solid rgba(0,0,0,.12);border-radius:8px;padding:10px 12px;font:inherit;color:inherit;background:#fff;resize:vertical}'
    + '#vxaiPane .cols{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}#vxaiPane .ans{white-space:pre-wrap;font-size:13px;max-height:52vh;overflow:auto}'
    + '#vxaiPane .cards{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}#vxaiPane .card2{border:1px solid rgba(0,0,0,.08);border-radius:10px;padding:14px;display:grid;gap:8px;align-content:start}#vxaiPane .card2 p{margin:0;color:rgba(0,0,0,.55);font-size:13px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}'
    + '#vxaiPane .chips button{height:30px;padding:0 12px;border-radius:99px;border:1px solid rgba(0,0,0,.12);background:#fff;color:#1e2939;font:inherit;font-size:12px;cursor:pointer}#vxaiPane .chips button.on{background:#000;color:#fff;border-color:#000}'
    + '#vxaiPane .bar{height:8px;border-radius:4px;background:rgba(0,0,0,.06);overflow:hidden}#vxaiPane .bar i{display:block;height:100%;background:#000}';

  function boot() {
    if (!document.getElementById('vxai') || !window.VXAI) return setTimeout(boot, 300);
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var tb = document.createElement('nav'); tb.id = 'vxaiTb'; tb.setAttribute('aria-label', 'AI platform'); tb.dir = 'ltr';
    tb.innerHTML = TABS.map(function (t) { return '<button type="button" data-tab="' + t[0] + '">' + t[1] + '</button>' }).join('');
    document.body.appendChild(tb);
    var pane = document.createElement('section'); pane.id = 'vxaiPane'; pane.dir = 'ltr'; pane.hidden = true; document.body.appendChild(pane);
    tb.addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) show(b.dataset.tab) });
    /* same tabs on every page: shown whenever the assistant is open full screen (AI page, or full view on any platform) */
    var box = document.getElementById('vxai'), sync = function () { var on = box.classList.contains('full') && box.classList.contains('open'); tb.hidden = !on; if (!on) pane.hidden = true; else show(cur) };
    new MutationObserver(sync).observe(box, { attributes: true, attributeFilter: ['class'] }); sync();
  }
  function show(t) {
    cur = t; try { localStorage.setItem('vxaiTab', t) } catch (e) { }
    [].forEach.call(document.querySelectorAll('#vxaiTb [data-tab]'), function (b) { b.classList.toggle('on', b.dataset.tab === t) });
    var pane = document.getElementById('vxaiPane'); pane.hidden = t === 'chat'; if (t === 'chat') return;
    pane.innerHTML = '<p class="mu">Loading…</p>'; ({ svc: svc, use: use, cmp: cmp, lib: lib, free: free })[t](pane);
  }
  function toChat(text, send) { show('chat'); if (send) VXAI.send(text); else { var ta = document.querySelector('#vxai textarea'); if (ta) { ta.value = text; ta.focus(); ta.dispatchEvent(new Event('input')) } } }
  var when = function (ms) { return new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) };

  /* ── Services & speed ── */
  function svc(P) {
    var L = VXAI.services();
    P.innerHTML = '<h2>Services &amp; speed</h2><p class="sub">Every AI service the assistant can use, in the order it tries them now (fastest first). Resting services are skipped until their time.</p>'
      + '<div class="kp"><div class="k"><small>Services</small><b>' + L.length + '</b></div><div class="k"><small>Answering now</small><b>' + esc(L[0] ? L[0].name : '—') + '</b></div><div class="k"><small>Resting</small><b>' + L.filter(function (x) { return x.until }).length + '</b></div></div>'
      + '<div class="bx"><div class="row" style="justify-content:space-between;margin-bottom:8px"><b>Route</b><button class="btn" type="button" id="svT">Test all</button></div><table><thead><tr><th>#</th><th>Service</th><th>Model</th><th>Avg speed</th><th>Today</th><th>Status</th><th></th></tr></thead><tbody>'
      + L.map(function (x, i) { return '<tr><td>' + x.rank + '</td><td><b>' + esc(x.name) + '</b>' + (x.owner ? '<span class="tag">Danial only</span>' : '') + '</td><td class="mu">' + esc(x.model) + '</td><td>' + (x.ms != null ? x.ms + ' ms' : '<span class="mu">not yet</span>') + '</td><td>' + x.today + (x.rpd ? ' / ' + x.rpd : '') + '</td><td data-r="' + i + '">' + (x.until ? '<span class="q">Resting until ' + when(x.until) + '</span>' : x.fail ? '<span class="bad">Failed recently</span>' : '<span class="ok">Ready</span>') + '</td><td><button class="btn" type="button" data-t="' + i + '">Test</button></td></tr>' }).join('')
      + '</tbody></table></div>';
    var test = function (i) { var x = L[i], c = P.querySelector('[data-r="' + i + '"]'); c.innerHTML = '⏳'; return VXAI.askVia(x.id, 'Reply with the single word OK.').then(function (r) { c.innerHTML = '<span class="ok">✓ ' + r.ms + ' ms</span>' }).catch(function (e) { c.innerHTML = '<span class="bad">✗ ' + esc(String(e.message || e).slice(0, 60)) + '</span>' }) };
    P.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { test(+b.dataset.t) } });
    P.querySelector('#svT').onclick = function () { L.forEach(function (x, i) { test(i) }) };
  }

  /* ── Usage (cloud doc ai-usage, 14 days) ── */
  function use(P) {
    var C = CL(); if (!C) { P.innerHTML = '<p class="bad">Online storage unreachable.</p>'; return }
    C.getDoc('ai-usage').then(function (j) {
      var D = (j && j.d) || {}, days = []; for (var i = 13; i >= 0; i--) days.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
      var by = {}, pl = {}, perDay = days.map(function (d) { var s = 0; Object.keys(D[d] || {}).forEach(function (pid) { var a = D[d][pid], b = by[pid] = by[pid] || { ok: 0, err: 0, ms: 0 }; b.ok += a.ok || 0; b.err += a.err || 0; b.ms += a.ms || 0; s += (a.ok || 0) + (a.err || 0); Object.keys(a.pg || {}).forEach(function (k) { pl[k] = (pl[k] || 0) + a.pg[k] }) }); return s });
      var ok = 0, er = 0, ms = 0; Object.keys(by).forEach(function (k) { ok += by[k].ok; er += by[k].err; ms += by[k].ms });
      var mx = Math.max.apply(null, [1].concat(perDay)), W = 640, H = 120, bw = W / days.length;
      var svg = '<svg viewBox="0 0 ' + W + ' ' + (H + 18) + '" width="100%" role="img" aria-label="Requests per day">' + perDay.map(function (v, i) { var h = v / mx * H; return '<rect x="' + (i * bw + 3) + '" y="' + (H - h) + '" width="' + (bw - 6) + '" height="' + h + '" rx="3" fill="#000"><title>' + days[i] + ': ' + v + '</title></rect>' + (i % 2 ? '' : '<text x="' + (i * bw + bw / 2) + '" y="' + (H + 14) + '" font-size="10" text-anchor="middle" fill="rgba(0,0,0,.5)">' + days[i].slice(5) + '</text>') }).join('') + '</svg>';
      var names = {}; try { VXAI.services().forEach(function (x) { names[x.id] = x.name }) } catch (e) { }
      var plMx = Math.max.apply(null, [1].concat(Object.keys(pl).map(function (k) { return pl[k] })));
      P.innerHTML = '<h2>Usage</h2><p class="sub">All assistant requests across the ecosystem, last 14 days.</p>'
        + '<div class="kp"><div class="k"><small>Requests</small><b>' + (ok + er) + '</b></div><div class="k"><small>Success</small><b>' + (ok + er ? Math.round(ok / (ok + er) * 100) + '%' : '—') + '</b></div><div class="k"><small>Avg answer time</small><b>' + (ok ? (Math.round(ms / ok / 100) / 10) + ' s' : '—') + '</b></div><div class="k"><small>Platforms</small><b>' + Object.keys(pl).length + '</b></div></div>'
        + '<div class="bx"><b>Requests per day</b>' + svg + '</div>'
        + '<div class="cols"><div class="bx"><b>By service</b><table><thead><tr><th>Service</th><th>OK</th><th>Errors</th><th>Avg</th></tr></thead><tbody>' + Object.keys(by).sort(function (a, b) { return (by[b].ok + by[b].err) - (by[a].ok + by[a].err) }).map(function (k) { var b = by[k]; return '<tr><td>' + esc(names[k] || k) + '</td><td class="ok">' + b.ok + '</td><td class="' + (b.err ? 'bad' : 'mu') + '">' + b.err + '</td><td>' + (b.ok ? (Math.round(b.ms / b.ok / 100) / 10) + ' s' : '—') + '</td></tr>' }).join('') + '</tbody></table></div>'
        + '<div class="bx"><b>By platform</b>' + Object.keys(pl).sort(function (a, b) { return pl[b] - pl[a] }).map(function (k) { return '<div style="display:grid;grid-template-columns:110px 1fr 40px;gap:8px;align-items:center;margin-top:8px"><span>' + esc(k) + '</span><div class="bar"><i style="width:' + (pl[k] / plMx * 100) + '%"></i></div><span style="text-align:end">' + pl[k] + '</span></div>' }).join('') + '</div></div>';
    }).catch(function (e) { P.innerHTML = '<p class="bad">' + esc(e.message || e) + '</p>' });
  }

  /* ── Compare models ── */
  function cmp(P) {
    var L = VXAI.services();
    P.innerHTML = '<h2>Compare models</h2><p class="sub">Ask one question and see each service’s answer side by side, with its time.</p>'
      + '<div class="bx" style="display:grid;gap:10px"><textarea id="cpQ" rows="3" placeholder="Your question…"></textarea><div class="row">' + L.map(function (x, i) { return '<label style="font-size:13px"><input type="checkbox" data-c="' + i + '"' + (i < 3 ? ' checked' : '') + '> ' + esc(x.name) + '</label>' }).join('') + '</div><div><button class="btn p" type="button" id="cpGo">Compare</button></div></div><div class="cols" id="cpOut"></div>';
    P.querySelector('#cpGo').onclick = function () {
      var q = P.querySelector('#cpQ').value.trim(), sel = [].filter.call(P.querySelectorAll('[data-c]'), function (c) { return c.checked }).map(function (c) { return L[+c.dataset.c] }), O = P.querySelector('#cpOut');
      if (!q || !sel.length) return; O.innerHTML = sel.map(function (x, i) { return '<div class="bx"><div class="row" style="justify-content:space-between"><b>' + esc(x.name) + '</b><span class="mu" data-m="' + i + '">⏳</span></div><div class="ans" data-a="' + i + '"></div></div>' }).join('');
      sel.forEach(function (x, i) { VXAI.askVia(x.id, q).then(function (r) { O.querySelector('[data-m="' + i + '"]').textContent = r.ms + ' ms'; O.querySelector('[data-a="' + i + '"]').textContent = r.a }).catch(function (e) { O.querySelector('[data-m="' + i + '"]').innerHTML = '<span class="bad">failed</span>'; O.querySelector('[data-a="' + i + '"]').textContent = String(e.message || e) }) });
    };
  }

  /* ── Prompt library (cloud doc ai-prompts) ── */
  var SEED = [
    ['Reports', 'Weekly progress report', 'Write a weekly progress report for the selected project: work done, planned vs actual %, delays and their causes, next week’s plan, and risks.'],
    ['Reports', 'Executive summary', 'Write a one-page executive summary of all projects: overall progress, the three most delayed projects, decisions needed from management.'],
    ['Letters', 'Delay notice to client', 'Draft a formal letter to the client explaining the current delay of the project, its causes, the recovery plan and the new forecast finish date.'],
    ['Letters', 'Request to contractor', 'Draft a firm but polite letter asking the contractor to speed up the delayed activities and send a recovery schedule within 7 days.'],
    ['Estimates', 'Concrete and rebar takeoff', 'Estimate concrete volume (m³) and rebar weight (kg) for the activity I describe; show assumptions and the calculation steps.'],
    ['Estimates', 'Cost estimate', 'Give an approximate cost estimate in rials for the work I describe, split into materials, labour and equipment, with assumptions.'],
    ['Delays', 'Delay analysis', 'Analyse the project delays: which critical activities are late, how many days, the main causes, and the impact on the finish date.'],
    ['Delays', 'Recovery options', 'Suggest schedule compression options (crashing / fast-tracking) to recover the delay, with cost and risk of each option.']
  ].map(function (x, i) { return { id: 's' + i, c: x[0], t: x[1], p: x[2] } });
  var libCat = 'All';
  function libSave(mut) { var C = CL(); if (!C) return Promise.reject(new Error('Online storage unreachable'));
    var go = function (k) { return C.getDoc('ai-prompts').then(function (j) { var items = (j && j.items) || SEED.slice(); mut(items); return C.putDoc('ai-prompts', { t: Date.now(), items: items }, (j && j.t) || 0) }).catch(function (e) { if (e && e.conflict && k < 3) return go(k + 1); throw e }) }; return go(0) }
  function lib(P) {
    var C = CL(); (C ? C.getDoc('ai-prompts') : Promise.resolve(null)).then(function (j) {
      var items = (j && j.items) || SEED, cats = ['All'].concat(items.map(function (x) { return x.c }).filter(function (c, i, a) { return c && a.indexOf(c) === i }));
      var V = items.filter(function (x) { return libCat === 'All' || x.c === libCat });
      P.innerHTML = '<h2>Prompt library</h2><p class="sub">Ready prompts for construction work. Run sends it to the chat; Edit puts it in the chat box first.</p>'
        + '<div class="row chips" style="margin-bottom:14px">' + cats.map(function (c) { return '<button type="button" data-cat="' + esc(c) + '" class="' + (c === libCat ? 'on' : '') + '">' + esc(c) + '</button>' }).join('') + (ADM ? '<span style="flex:1"></span><button class="btn p" type="button" id="lbAdd">Add prompt</button>' : '') + '</div>'
        + '<div class="cards">' + V.map(function (x) { return '<div class="card2"><small class="mu">' + esc(x.c) + '</small><b>' + esc(x.t) + '</b><p>' + esc(x.p) + '</p><div class="row"><button class="btn p" type="button" data-run="' + esc(x.id) + '">Run</button><button class="btn" type="button" data-ed="' + esc(x.id) + '">Edit &amp; send</button>' + (ADM ? '<button class="btn" type="button" data-ch="' + esc(x.id) + '">Change</button><button class="btn" type="button" data-del="' + esc(x.id) + '">Delete</button>' : '') + '</div></div>' }).join('') + '</div>';
      var get = function (id) { return items.filter(function (x) { return x.id === id })[0] };
      P.querySelectorAll('[data-cat]').forEach(function (b) { b.onclick = function () { libCat = b.dataset.cat; lib(P) } });
      P.querySelectorAll('[data-run]').forEach(function (b) { b.onclick = function () { toChat(get(b.dataset.run).p, true) } });
      P.querySelectorAll('[data-ed]').forEach(function (b) { b.onclick = function () { toChat(get(b.dataset.ed).p, false) } });
      var ask = async function (x) { var t = await VXD.prompt('Title', x ? x.t : ''); if (t == null || !t.trim()) return null; var c = await VXD.prompt('Category (e.g. Reports, Letters, Estimates, Delays)', x ? x.c : (libCat === 'All' ? 'Reports' : libCat)); if (c == null) return null; var p = await VXD.prompt('Prompt text', x ? x.p : ''); if (p == null || !p.trim()) return null; return { t: t.trim(), c: (c || 'Other').trim(), p: p.trim() } };
      var done = function () { lib(P) }, fail = function (e) { VXD.alert('Not saved: ' + (e.message || e)) };
      var a = P.querySelector('#lbAdd'); if (a) a.onclick = async function () { var v = await ask(null); if (v) libSave(function (I) { I.push(Object.assign({ id: 'p' + Date.now().toString(36) }, v)) }).then(done, fail) };
      P.querySelectorAll('[data-ch]').forEach(function (b) { b.onclick = async function () { var v = await ask(get(b.dataset.ch)); if (v) libSave(function (I) { I.forEach(function (x) { if (x.id === b.dataset.ch) Object.assign(x, v) }) }).then(done, fail) } });
      P.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = async function () { if (await VXD.confirm('Delete this prompt?')) libSave(function (I) { for (var i = I.length - 1; i >= 0; i--) if (I[i].id === b.dataset.del) I.splice(i, 1) }).then(done, fail) } });
    }).catch(function (e) { P.innerHTML = '<p class="bad">' + esc(e.message || e) + '</p>' });
  }

  /* ── Free tier (freellmapi) — Danial only ── */
  function free(P) {
    if (!ADM) { P.innerHTML = '<p>Danial only.</p>'; return }
    var C = CL(); if (!C || !window.VXFREE) { P.innerHTML = '<p class="bad">' + (C ? 'Free-tier module not loaded.' : 'Online storage unreachable.') + '</p>'; return }
    C.getDoc('ai-config').then(function (cfg) {
      var L = VXFREE.rows((cfg && cfg.providers) || []), svcs = {}; try { VXAI.services().forEach(function (x) { svcs[x.id] = x }) } catch (e) { }
      P.innerHTML = '<h2>Free tier (freellmapi)</h2><p class="sub">Free AI services only Danial uses, with each key checked live. Subscribers use the normal services.</p><div class="kp" id="frK"></div>'
        + '<div class="bx"><div class="row" style="justify-content:space-between;margin-bottom:8px"><b>Services</b><div class="row"><button class="btn" type="button" id="frA">Check again</button><a class="btn" href="' + ROOT + 'admin/" target="_blank" rel="noopener">Add keys (control panel › AI)</a></div></div><table><thead><tr><th>Service</th><th>Model</th><th>Status</th><th>Today</th><th></th></tr></thead><tbody>'
        + L.map(function (r, i) { var s = svcs[r.id] || {}; return '<tr' + (r.added ? '' : ' style="opacity:.7"') + '><td><b>' + esc(r.name) + '</b></td><td class="mu">' + esc(r.model) + '</td><td data-f="' + i + '">⏳</td><td>' + (r.added ? (s.today || 0) + (r.rpd ? ' / ' + r.rpd : '') + (s.until ? ' <span class="q">resting until ' + when(s.until) + '</span>' : '') : '—') + '</td><td>' + (!r.added && r.needKey && r.link ? '<a class="btn" href="' + r.link + '" target="_blank" rel="noopener">Get free key</a>' : '') + '</td></tr>' }).join('')
        + '</tbody></table><p class="mu" style="margin:8px 0 0;font-size:12px">Each check sends one very short question. Daily caps reset at 00:00 UTC (03:30 Tehran).</p></div>';
      var C2 = { ok: 0, q: 0, bad: 0, none: 0 }, K = function () { P.querySelector('#frK').innerHTML = [['Working', C2.ok, 'ok'], ['Quota used up', C2.q, 'q'], ['Not working', C2.bad, 'bad'], ['Not added yet', C2.none, 'mu']].map(function (x) { return '<div class="k"><small>' + x[0] + '</small><b class="' + x[2] + '">' + x[1] + '</b></div>' }).join('') };
      var run = function () { C2 = { ok: 0, q: 0, bad: 0, none: 0 }; K(); L.forEach(function (r, i) { var c = P.querySelector('[data-f="' + i + '"]'); c.textContent = '⏳'; VXFREE.check(r).then(function (x) { C2[x.st]++; K(); c.innerHTML = '<span class="' + (x.st === 'none' ? 'mu' : x.st) + '">' + esc(x.label) + '</span> <small class="mu">' + esc(x.note || '') + '</small>' }) }) };
      run(); P.querySelector('#frA').onclick = run;
    }).catch(function (e) { P.innerHTML = '<p class="bad">' + esc(e.message || e) + '</p>' });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
