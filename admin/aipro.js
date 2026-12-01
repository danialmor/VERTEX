/* Control panel — «هوش مصنوعی» (advanced): extra API providers with fallback order, usage signal per provider and per platform,
   and a pop-up of questions the assistant could not answer (or answered vaguely) so the admin can answer them.
   Data: cloud docs ai-config.providers [{id,name,base,k(enc),model,on,pri}], ai-usage {d:{YYYY-MM-DD:{pid:{ok,err,ms,pg}}}}, ai-log, ai-kb. */
(function () {
  'use strict';
  var P = window.TSP; if (!P || !P.A || !P.A.aiset) return;
  var $ = P.$, esc = P.esc, toast = P.toast;
  var enc = function (k) { return btoa(k.split('').reverse().join('')) };
  var fa = function (n) { return Number(n || 0).toLocaleString('fa-IR') };
  var XM = ['gpt-6.1-sol','gpt-6.2-sol','gpt-6-sol','gpt-6','gpt-6-astra','gpt-6.2-astra','gpt-6.1-terra','gpt-6-luna','gpt-5.6','gpt-5.6-sol','gpt-5.6-terra','gpt-5.6-luna','gpt-5.5','gpt-5.4','gpt-5.4-mini','gpt-5.2','gpt-5.3-codex-spark','codex-mini-latest'];
  var PRE = [['cfai', 'Cloudflare Workers AI · DeepSeek (بدون کلید)', 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev/ai/v1', '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b'], ['openai', 'OpenAI', 'https://api.openai.com/v1', 'gpt-4o-mini'], ['xingchi', 'XingChi API (星驰)', 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev/relay/api.xingchiapi.com/v1', 'gpt-6.1-sol'], ['openrouter', 'OpenRouter', 'https://openrouter.ai/api/v1', 'openai/gpt-4o-mini'], ['groq', 'Groq', 'https://api.groq.com/openai/v1', 'llama-3.3-70b-versatile'], ['deepseek', 'DeepSeek', 'https://api.deepseek.com/v1', 'deepseek-chat'], ['gemini', 'Google Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai', 'gemini-2.0-flash'], ['coarena2', 'Coarena (کلید دوم)', 'https://coarena.ai/api/v1', 'gemini-3-8-flash'], ['mistral', 'Mistral AI', 'https://api.mistral.ai/v1', 'mistral-small-latest'], ['hf', 'Hugging Face', 'https://router.huggingface.co/v1', 'meta-llama/Llama-3.1-8B-Instruct'], ['cohere', 'Cohere', 'https://api.cohere.ai/compatibility/v1', 'command-r7b-12-2024'], ['custom', 'سفارشی (سازگار با OpenAI)', 'https://', '']];
  var COL = ['#2f78c4', '#f0a53a', '#3fb37f', '#8e5cf7', '#e5534b', '#00a99d', '#c0587e'];
  var PLN = { 'msp-bi': 'Project Control', admin: 'Control panel', mail: 'Letters', files: 'File Manager', trading: 'Trading', aide: 'Secretary desk', app: 'Shared home', home: 'Home', ai: 'AI platform' };
  var VAGUE = /در داده(‌|\s)?ها نیامده|اطلاعاتی (در این مورد )?ندارم|نمی‌دانم|مشخص نیست|داده‌ای (موجود )?نیست|not (in|available in) the data|i don't know/i;
  var inp = 'padding:9px 11px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;width:100%;box-sizing:border-box';
  function CL() { return window.VX_CLOUD && VX_CLOUD.on ? VX_CLOUD : null }
  async function upd(name, mut, init) { var C = CL(); if (!C) throw new Error('Online storage unreachable'); for (var k = 0; k < 4; k++) { var j = (await C.getDoc(name)) || init(); mut(j); try { await C.putDoc(name, Object.assign(j, { t: Date.now() }), j.t0 || 0); return j } catch (e) { if (!e.conflict) throw e } } }
  var base = P.A.aiset;
  P.A.aiset = function () {
    return Promise.resolve(base.apply(this, arguments)).then(function () {
      var C = CL(); if (!C) return;
      return Promise.all([C.getDoc('ai-config'), C.getDoc('ai-usage'), C.getDoc('ai-log')]).then(function (R) { draw(R[0] || {}, (R[1] || {}).d || {}, (R[2] || {}).items || []) });
    });
  };
  function open(L) { return L.filter(function (x) { return !x.r && (x.na > 0 || x.g === -1 || VAGUE.test(x.a || '')) }) }
  function draw(cfg, U, LOG) {
    var pg = $('#pg'); if (!pg) return; var prov = (cfg.providers || []).slice().sort(function (a, b) { return (a.pri || 0) - (b.pri || 0) });
    var OPEN = open(LOG);
    // header button: unanswered pop-up
    var hb = document.createElement('button'); hb.className = 'btn' + (OPEN.length ? ' pri' : ''); hb.type = 'button'; hb.id = 'aiOpenQ'; hb.textContent = 'پرسش‌های بی‌پاسخ (' + fa(OPEN.length) + ')';
    var sv = $('#aiSave'); if (sv && sv.parentNode) sv.parentNode.insertBefore(hb, sv);
    hb.onclick = function () { qPop(LOG) };
    // 1) providers
    var days = []; for (var i = 13; i >= 0; i--) days.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
    var ids = {}; Object.keys(U).forEach(function (d) { Object.keys(U[d]).forEach(function (p) { ids[p] = 1 }) }); ids.coarena = 1; prov.forEach(function (p) { ids[p.id] = 1 });
    var PID = Object.keys(ids), nm = function (id) { var p = prov.filter(function (x) { return x.id === id })[0]; return id === 'coarena' ? 'Coarena (اصلی)' : p ? p.name : id };
    var tot = function (id, k) { return days.reduce(function (s, d) { return s + (((U[d] || {})[id] || {})[k] || 0) }, 0) };
    var h = '<div class="card mb" style="display:grid;gap:12px"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center"><h2 style="margin:0;font-size:16px">سرویس‌های هوش مصنوعی (API)</h2><small style="color:var(--muted)">Tried in priority order; if one fails, the next answers. All platforms use this list.</small></div>'
      + '<div class="tw"><table class="tbl"><thead><tr><th>Priority</th><th>Service</th><th>Address</th><th>Model</th><th>Key</th><th>14 days</th><th></th></tr></thead><tbody>'
      + '<tr><td>۰</td><td><b>Coarena (اصلی)</b></td><td dir="ltr">coarena.ai/api/v1</td><td dir="ltr">' + esc(cfg.model || '') + '</td><td>' + (cfg.k ? '✓' : '—') + '</td><td>' + fa(tot('coarena', 'ok')) + ' ✓ · ' + fa(tot('coarena', 'err')) + ' ✗</td><td><small style="color:var(--muted)">from the settings above</small></td></tr>'
      + prov.map(function (p, i) { return '<tr' + (p.on === false ? ' style="opacity:.5"' : '') + '><td>' + fa(i + 1) + '</td><td><b>' + esc(p.name) + '</b></td><td dir="ltr" style="max-width:220px;overflow:hidden;text-overflow:ellipsis">' + esc(p.base) + '</td><td dir="ltr">' + esc(p.model) + '</td><td>' + (p.k ? '✓' : '—') + '</td><td>' + fa(tot(p.id, 'ok')) + ' ✓ · ' + fa(tot(p.id, 'err')) + ' ✗</td><td style="white-space:nowrap"><button class="btn s" type="button" data-pu="' + i + '" aria-label="Higher">▲</button> <button class="btn s" type="button" data-pt="' + i + '">Test</button> <button class="btn s" type="button" data-po="' + i + '">' + (p.on === false ? 'On' : 'Off') + '</button> <button class="btn s d" type="button" data-pd="' + i + '">Delete</button></td></tr>' }).join('')
      + '</tbody></table></div><div id="pOut" style="font-size:13px;white-space:pre-wrap"></div>'
      + '<form id="pAdd" style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));align-items:end;border-top:1px solid var(--line);padding-top:12px">'
      + '<label style="display:grid;gap:4px"><b style="font-size:13px">Service</b><select name="pre" style="' + inp + '">' + PRE.map(function (x, i) { return '<option value="' + i + '">' + esc(x[1]) + '</option>' }).join('') + '</select></label>'
      + '<label style="display:grid;gap:4px"><b style="font-size:13px">آدرس API</b><input name="base" dir="ltr" style="' + inp + '" value="' + PRE[0][2] + '"></label>'
      + '<label style="display:grid;gap:4px"><b style="font-size:13px">Model</b><input name="model" list="pXM" dir="ltr" style="' + inp + '" value="' + PRE[0][3] + '"><datalist id="pXM">' + XM.map(function (m) { return '<option value="' + m + '">' }).join('') + '</datalist></label>'
      + '<label style="display:grid;gap:4px"><b style="font-size:13px">کلید API</b><input name="key" type="password" dir="ltr" autocomplete="off" style="' + inp + '"></label>'
      + '<button class="btn pri">Add service</button></form></div>';
    // 2) usage signal chart
    var W = 640, H = 170, mx = 1; days.forEach(function (d) { var s = 0; PID.forEach(function (p) { var a = (U[d] || {})[p] || {}; s += (a.ok || 0) + (a.err || 0) }); mx = Math.max(mx, s) });
    var bw = (W - 40) / days.length, svg = '<svg viewBox="0 0 ' + W + ' ' + (H + 26) + '" width="100%" role="img" aria-label="Service usage chart">';
    [0, .5, 1].forEach(function (f) { var y = 8 + (1 - f) * H; svg += '<line x1="36" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="currentColor" stroke-opacity=".12"/><text x="30" y="' + (y + 4) + '" font-size="10" text-anchor="end" fill="currentColor" opacity=".6">' + fa(Math.round(mx * f)) + '</text>' });
    days.forEach(function (d, i) { var y = 8 + H, x = 40 + i * bw + 3; PID.forEach(function (p, k) { var a = (U[d] || {})[p] || {}; var ok = (a.ok || 0) / mx * H, er = (a.err || 0) / mx * H; if (ok) { y -= ok; svg += '<rect x="' + x + '" y="' + y + '" width="' + (bw - 6) + '" height="' + ok + '" rx="2" fill="' + COL[k % COL.length] + '"><title>' + esc(nm(p)) + ' · ' + d + ' · موفق ' + a.ok + '</title></rect>' } if (er) { y -= er; svg += '<rect x="' + x + '" y="' + y + '" width="' + (bw - 6) + '" height="' + er + '" rx="2" fill="#e5534b" opacity=".85"><title>' + esc(nm(p)) + ' · ' + d + ' · خطا ' + a.err + '</title></rect>' } }); if (i % 2 === 0) svg += '<text x="' + (x + bw / 2 - 3) + '" y="' + (H + 22) + '" font-size="9.5" text-anchor="middle" fill="currentColor" opacity=".6">' + d.slice(5) + '</text>' });
    svg += '</svg>';
    var pl = {}; days.forEach(function (d) { PID.forEach(function (p) { var g = (((U[d] || {})[p] || {}).pg) || {}; Object.keys(g).forEach(function (k) { pl[k] = (pl[k] || 0) + g[k] }) }) });
    var plMx = Math.max.apply(null, [1].concat(Object.keys(pl).map(function (k) { return pl[k] })));
    h += '<div class="grid g2 mb"><div class="card" style="display:grid;gap:10px"><h2 style="margin:0;font-size:16px">Usage signal — last 14 days</h2>' + svg
      + '<div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px">' + PID.map(function (p, k) { var ok = tot(p, 'ok'), er = tot(p, 'err'), ms = tot(p, 'ms'), n = ok + er; return '<span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + COL[k % COL.length] + ';margin-inline-end:5px"></i>' + esc(nm(p)) + ' · ' + fa(n) + ' درخواست · ' + (n ? fa(Math.round(ok / n * 100)) + '% success' : '—') + (ok && ms ? ' · ' + fa(Math.round(ms / ok / 100) / 10) + ' ث' : '') + '</span>' }).join('') + '<span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#e5534b;margin-inline-end:5px"></i>Error</span></div></div>'
      + '<div class="card" style="display:grid;gap:10px;align-content:start"><h2 style="margin:0;font-size:16px">Platform connections</h2><small style="color:var(--muted)">Each platform that called the assistant, with request count over 14 days.</small>'
      + Object.keys(PLN).map(function (k) { var n = pl[k] || 0; return '<div style="display:grid;grid-template-columns:120px 1fr 60px;gap:8px;align-items:center;font-size:13px"><span>' + PLN[k] + '</span><span style="height:8px;background:var(--line);border-radius:4px;overflow:hidden"><span style="display:block;height:100%;width:' + (n / plMx * 100) + '%;background:' + (n ? '#3fb37f' : 'transparent') + '"></span></span><span style="text-align:end;color:' + (n ? 'inherit' : 'var(--muted)') + '">' + (n ? fa(n) : 'Unused') + '</span></div>' }).join('') + '</div></div>';
    var CU = (window.VX_CLOUD && VX_CLOUD.url) || 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev';
    h += '<div class="card mb" style="display:grid;gap:12px" id="cfCard"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center"><h2 style="margin:0;font-size:16px">اتصال Cloudflare AI با توکن API</h2><span id="cfSt" style="font-size:13px;color:var(--muted)">Checking…</span></div>'
      + '<small style="color:var(--muted)">توکن فقط داخل سرور VERTEX (Cloudflare) نگه داشته می‌شود؛ به مرورگر کاربران نمی‌رسد و اینجا هم دوباره نمایش داده نمی‌شود. توکن را در Cloudflare با دسترسی <b>Workers AI</b> (و ترجیحاً Account Read) بسازید.</small>'
      + '<form id="cfF" style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));align-items:end"><label style="display:grid;gap:4px"><b style="font-size:13px">توکن API ‏Cloudflare</b><input name="tok" type="password" dir="ltr" autocomplete="off" placeholder="cfut_… یا توکن API" style="' + inp + '"></label><label style="display:grid;gap:4px"><b style="font-size:13px">Account ID (اختیاری)</b><input name="acc" dir="ltr" placeholder="32 characters — found automatically if left empty" style="' + inp + '"></label><div class="row"><button class="btn pri">Save and connect</button><button class="btn d" type="button" id="cfDel">Remove token</button></div></form><div id="cfOut" style="font-size:13px"></div></div>';
    var box = document.createElement('div'); box.innerHTML = h; pg.appendChild(box);
    // ── live status strip at the top: every API the ecosystem uses right now, pinged with one tiny request
    (function () {
      var dk = function (k) { try { return k ? atob(k).split('').reverse().join('') : '' } catch (e) { return '' } };
      var L = [{ name: 'Coarena (اصلی)', base: 'https://coarena.ai/api/v1', model: cfg.model || 'gpt-6-luna', k: dk(cfg.k), on: cfg.enabled !== false && cfg.mode !== 'local' }].concat(prov.map(function (p) { return { name: p.name, base: p.base, model: p.model, k: dk(p.k), on: p.on !== false } }));
      var top = document.createElement('div'); top.className = 'card mb'; top.style.cssText = 'display:grid;gap:10px';
      top.innerHTML = '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center"><h2 style="margin:0;font-size:16px">Active services across the ecosystem</h2><button class="btn s" type="button" id="aiPing">Check again</button></div><form id="aiQuick" style="display:flex;gap:8px;flex-wrap:wrap"><input name="x" dir="ltr" autocomplete="off" placeholder="کلید API یا دستور curl را اینجا بچسبانید (OpenAI، Gemini، Mistral، Groq، Cohere، OpenRouter، Hugging Face، DeepSeek، Coarena، XingChi، Cloudflare)" style="' + inp + ';flex:1;min-width:240px"><button class="btn pri">Add to active services</button></form><div id="aiQo" style="font-size:13px"></div><div id="aiLive" style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))"></div><small style="color:var(--muted)">In priority order; all platforms use the first healthy service. Each check sends a very short question.</small>';
      var first = pg.querySelector('.card, .grid'); pg.insertBefore(top, first);
      function ping() {
        var g = $('#aiLive'); g.innerHTML = '';
        L.forEach(function (p, i) {
          var c = document.createElement('div'); c.style.cssText = 'border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:3px;' + (p.on ? '' : 'opacity:.5');
          c.innerHTML = '<div style="display:flex;justify-content:space-between;gap:6px"><b>' + fa(i + 1) + '. ' + esc(p.name) + '</b><span data-s>' + (p.on ? '⏳' : 'Off') + '</span></div><small dir="ltr" style="color:var(--muted);text-align:end">' + esc(p.model) + '</small><small data-m style="color:var(--muted)"></small>';
          g.appendChild(c); if (!p.on) return;
          var S = c.querySelector('[data-s]'), M = c.querySelector('[data-m]'), t0 = performance.now();
          if (!p.k) { S.textContent = '✗'; S.style.color = '#c0392b'; M.textContent = 'No key saved'; return }
          fetch(p.base + '/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + p.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: p.model, max_tokens: 8, messages: [{ role: 'user', content: 'ok' }] }) })
            .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || ('HTTP ' + r.status)); return j }) })
            .then(function () { S.textContent = '✓ فعال'; S.style.color = '#1f9d6b'; M.textContent = 'Answer in ' + fa(Math.round(performance.now() - t0)) + ' ms' })
            .catch(function (e) { var m = String(e.message || e), q = /neurons|quota|exhaust|insufficient|credit|allocation|rate.?limit|billing|payment|4006|\b402\b|\b429\b|free tier/i.test(m); S.textContent = q ? '⚠ توکن تمام شده' : '✗ کار نمی‌کند'; S.style.color = q ? '#d68910' : '#c0392b'; M.textContent = q ? 'سهمیه‌ی این API تمام شده؛ بعداً خودش دوباره فعال می‌شود' : /Failed to fetch|NetworkError|Load failed/.test(m) ? 'Unreachable (network or server)' : /not connected|501/.test(m) ? 'Cloudflare هنوز متصل نشده' : /invalid|not valid|unauthor|401|403/i.test(m) ? 'Wrong key' : m.slice(0, 90) });
        });
      }
      ping(); $('#aiPing').onclick = ping;
      $('#aiQuick').onsubmit = async function (e) {
        e.preventDefault(); var fm = this, raw = fm.x.value.trim(), o = $('#aiQo'); if (!raw) return;
        var tok = ((raw.match(/Bearer\s+([\w.\-]{16,})/) || [])[1]) || ((raw.match(/\b(cfut_[\w-]+|coa_[\w-]+|sk-or-[\w-]+|gsk_[\w-]+|sk-[\w-]{16,}|hf_[\w-]{20,}|AIza[\w-]{20,})/) || [])[1]) || (/^[\w.\-]{20,}$/.test(raw) ? raw : '');
        if (!tok) { o.innerHTML = '<span style="color:#c0392b">No key found in the text.</span>'; return }
        var cf = /^cfut_/.test(tok) || /cloudflare\.com/.test(raw);
        var T = cf ? null : /xingchi/i.test(raw) ? ['xingchi', 'XingChi API (星驰)', 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev/relay/api.xingchiapi.com/v1', 'gpt-6.1-sol'] : /^coa_/.test(tok) ? ['coarena2', 'Coarena', 'https://coarena.ai/api/v1', 'gpt-6-luna'] : /^sk-or-/.test(tok) ? ['openrouter', 'OpenRouter', 'https://openrouter.ai/api/v1', 'openai/gpt-4o-mini'] : /^gsk_/.test(tok) ? ['groq', 'Groq', 'https://api.groq.com/openai/v1', 'llama-3.3-70b-versatile'] : /^AIza/.test(tok) ? ['gemini', 'Google Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai', 'gemini-2.0-flash'] : /^hf_/.test(tok) ? ['hf', 'Hugging Face', 'https://router.huggingface.co/v1', 'meta-llama/Llama-3.1-8B-Instruct'] : null;
        o.textContent = 'Checking…';
        var ok = function (msg) { o.innerHTML = '<span style="color:#1f9d6b">' + msg + '</span>'; setTimeout(function () { P.A.aiset() }, 1500) };
        var hasCf = function () { return prov.some(function (p) { return /\/ai\/v1$/.test(p.base) }) };
        var add = function (t) { return upd('ai-config', function (c) { c.providers = (c.providers || []).concat([{ id: t[0] + '-' + Date.now().toString(36).slice(-4), name: t[1], base: t[2], model: t[3], k: enc(t[4] || tok), on: true, pri: (c.providers || []).length + 1 }]); c.t0 = c.t }, function () { return {} }) };
        try {
          if (cf) {
            var r = await fetch(CU + '/ai/cred', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok }) }), j = await r.json().catch(function () { return {} });
            if (!r.ok) throw new Error(j.error === 'token-invalid' ? 'توکن Cloudflare معتبر نیست' : j.error === 'no-ai-permission' ? 'توکن دسترسی Workers AI ندارد' : j.error === 'not-found' ? 'Cloud server is outdated' : (j.error || 'HTTP ' + r.status));
            if (!hasCf()) await add(['cfai', 'Cloudflare Workers AI', CU + '/ai/v1', '@cf/meta/llama-3.3-70b-instruct-fp8-fast', 'none']);
            fm.x.value = ''; ok('✓ Cloudflare اضافه شد' + (j.quota ? ' — ⚠ توکن امروز تمام شده؛ بعد از ساعت ۰۳:۳۰ خودش فعال می‌شود' : '')); return;
          }
          var cands = T ? [T] : /^sk-/.test(tok) ? [['xingchi', 'XingChi API (星驰)', 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev/relay/api.xingchiapi.com/v1', 'gpt-6.1-sol'], ['openai', 'OpenAI', 'https://api.openai.com/v1', 'gpt-4o-mini'], ['deepseek', 'DeepSeek', 'https://api.deepseek.com/v1', 'deepseek-chat']] : [['mistral', 'Mistral AI', 'https://api.mistral.ai/v1', 'mistral-small-latest'], ['cohere', 'Cohere', 'https://api.cohere.ai/compatibility/v1', 'command-r7b-12-2024'], ['openai', 'OpenAI', 'https://api.openai.com/v1', 'gpt-4o-mini']], last = '';
          for (var i = 0; i < cands.length; i++) { var t = cands[i].slice();
            if (t[0] === 'xingchi') { try { var mr = await fetch(t[2] + '/models', { headers: { Authorization: 'Bearer ' + tok } }), mj = await mr.json(); var ids = ((mj && mj.data) || []).map(function (m) { return m.id }).filter(Boolean); if (ids.length && ids.indexOf(t[3]) < 0) t[3] = XM.filter(function (x) { return ids.indexOf(x) >= 0 })[0] || ids.filter(function (x) { return /gpt|deepseek|claude|qwen|gemini/i.test(x) && !/embed|image|tts|whisper|dall/i.test(x) })[0] || ids[0] } catch (e) { } }
            var relay = function (b) { var u = new URL(b); return CU + '/relay/' + u.host + u.pathname.replace(/\/$/, '') };
            var callP = async function (base) { return fetch(base + '/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: t[3], max_tokens: 5, messages: [{ role: 'user', content: 'ok' }] }) }) };
            try { await callP(t[2]).catch(async function () { t[2] = relay(t[2]); if (t[0] === 'xingchi') { try { var mr2 = await fetch(t[2] + '/models', { headers: { Authorization: 'Bearer ' + tok } }), mj2 = await mr2.json(); var ids2 = ((mj2 && mj2.data) || []).map(function (m) { return m.id }).filter(Boolean); if (ids2.length && ids2.indexOf(t[3]) < 0) t[3] = XM.filter(function (x) { return ids2.indexOf(x) >= 0 })[0] || ids2.filter(function (x) { return /gpt|deepseek|claude|qwen|gemini/i.test(x) && !/embed|image|tts|whisper|dall/i.test(x) })[0] || ids2[0] } catch (e) { } } }) } catch (e) { }
            try { var rr = await fetch(t[2] + '/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: t[3], max_tokens: 5, messages: [{ role: 'user', content: 'ok' }] }) }), jj = await rr.json().catch(function () { return {} }); var em = String((jj.error && (jj.error.message || jj.error)) || '');
              var q = /quota|exhaust|insufficient|credit|billing|payment|rate.?limit/i.test(em) || rr.status === 402 || rr.status === 429;
              if (rr.ok || q) { await add(t); fm.x.value = ''; ok('✓ ' + t[1] + ' Added' + (q ? ' — ⚠ توکن تمام شده (اعتبار یا سهمیه ندارد)' : '')); return }
              last += (last ? ' | ' : '') + t[1] + ': ' + (em || ('HTTP ' + rr.status)) + (t[0] === 'xingchi' ? ' (مدل ' + t[3] + ')' : '') } catch (er) { last += (last ? ' | ' : '') + t[1] + ': در دسترس نیست از مرورگر (شبکه یا CORS)' } }
          throw new Error(last || 'Key not recognised');
        } catch (er) { o.innerHTML = '<span style="color:#c0392b">✗ ' + esc(er.message || er) + '</span>' }
      };
    })();
    (function () {
      var st = $('#cfSt'), out = $('#cfOut'), ver = 0;
      var hasProv = function () { return prov.some(function (p) { return /\/ai\/v1$/.test(p.base) && p.base.indexOf(CU) === 0 }) };
      fetch(CU + '/health').then(function (r) { return r.json() }).then(function (j) { ver = parseFloat(j.version) || 0; if (ver < 1.4) { st.innerHTML = '<span style="color:#c0392b">سرور ابری نسخه‌ی ' + esc(j.version || '?') + ' است؛ برای این بخش کد تازه‌ی cloud/worker.js را در Cloudflare مستقر کنید.</span>'; return } return fetch(CU + '/ai/cred').then(function (r) { return r.json() }).then(function (c) { st.innerHTML = c.set ? '<span style="color:#1f9d6b">✓ متصل · حساب ' + esc(c.account || '') + '</span>' : c.binding ? '<span style="color:#1f9d6b">✓ متصل از طریق binding ‏AI</span>' : 'No token saved yet' }) }).catch(function () { st.textContent = 'Cloud server unreachable' });
      $('#cfF').onsubmit = function (e) { e.preventDefault(); var f = this, tok = f.tok.value.trim(); if (!tok) { toast('Enter the token.'); return } if (ver && ver < 1.4) { toast('Update the cloud server code first.'); return } out.textContent = 'Checking token…';
        fetch(CU + '/ai/cred', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok, account: f.acc.value.trim() }) }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw j; return j }) }).then(function (j) {
          f.tok.value = ''; out.innerHTML = '<span style="color:#1f9d6b">✓ توکن تأیید و ذخیره شد · حساب ' + esc(j.account || '') + '</span>';
          if (!hasProv()) return upd('ai-config', function (c) { c.providers = (c.providers || []).concat([{ id: 'cfai-' + Date.now().toString(36).slice(-4), name: 'Cloudflare Workers AI', base: CU + '/ai/v1', model: '@cf/deepseek-ai/deepseek-r1-distill-qwen-32b', k: enc('none'), on: true, pri: (c.providers || []).length + 1 }]); c.t0 = c.t }, function () { return {} }).then(function () { toast('✓ Cloudflare AI به فهرست سرویس‌ها اضافه شد.'); P.A.aiset() });
        }).catch(function (e) { var M = { 'token-invalid': 'Invalid token', 'no-account': 'حسابی پیدا نشد — Account ID را وارد کنید', 'no-ai-permission': 'توکن دسترسی Workers AI ندارد', 'bad-account': 'Account ID باید ۳۲ کاراکتر باشد', forbidden: 'Cloud server has an admin lock' }; out.innerHTML = '<span style="color:#c0392b">✗ ' + esc(M[e && e.error] || (e && e.error) || 'Error') + (e && e.detail ? ' — ' + esc(e.detail) : '') + '</span>' }) };
      $('#cfDel').onclick = function () { if (!confirm('توکن Cloudflare از سرور حذف شود؟')) return; fetch(CU + '/ai/cred', { method: 'DELETE' }).then(function () { toast('✓ حذف شد.'); P.A.aiset() }) };
    })();
    // provider actions
    var f = $('#pAdd'); f.pre.onchange = function () { var x = PRE[+f.pre.value]; f.base.value = x[2]; f.model.value = x[3] };
    var saveProv = function (L, msg) { return upd('ai-config', function (j) { j.providers = L; j.t0 = j.t }, function () { return {} }).then(function () { toast(msg); P.A.aiset() }).catch(function (e) { toast('ذخیره نشد: ' + (e.message || e)) }) };
    f.onsubmit = function (e) { e.preventDefault(); var x = PRE[+f.pre.value], b = f.base.value.trim().replace(/\/+$/, ''), m = f.model.value.trim(), k = f.key.value.trim(); if (!k && x[0] === 'cfai') k = 'none'; if (!/^https:\/\//.test(b) || !m || !k) { toast('آدرس https، مدل و کلید لازم است.'); return }
      var L = prov.concat([{ id: x[0] + '-' + Date.now().toString(36).slice(-4), name: x[1], base: b, model: m, k: enc(k), on: true, pri: prov.length + 1 }]); saveProv(L, '✓ سرویس اضافه شد؛ همه‌ی پلتفرم‌ها از آن استفاده می‌کنند.') };
    var re = function (L) { return L.map(function (p, i) { return Object.assign({}, p, { pri: i + 1 }) }) };
    [].forEach.call(pg.querySelectorAll('[data-pu]'), function (b) { b.onclick = function () { var i = +b.dataset.pu; if (!i) return; var L = prov.slice(); var t = L[i - 1]; L[i - 1] = L[i]; L[i] = t; saveProv(re(L), '✓ ترتیب ذخیره شد.') } });
    [].forEach.call(pg.querySelectorAll('[data-po]'), function (b) { b.onclick = function () { var L = prov.slice(), i = +b.dataset.po; L[i] = Object.assign({}, L[i], { on: L[i].on === false }); saveProv(L, '✓ ذخیره شد.') } });
    [].forEach.call(pg.querySelectorAll('[data-pd]'), function (b) { b.onclick = function () { if (!confirm('Delete this service?')) return; var L = prov.slice(); L.splice(+b.dataset.pd, 1); saveProv(re(L), '✓ حذف شد.') } });
    [].forEach.call(pg.querySelectorAll('[data-pt]'), function (b) { b.onclick = async function () { var p = prov[+b.dataset.pt], o = $('#pOut'), k = atob(p.k || '').split('').reverse().join(''), t0 = performance.now(); o.textContent = p.name + ' …';
      try { var r = await fetch(p.base + '/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + k, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: p.model, max_tokens: 40, messages: [{ role: 'user', content: 'Just write: ready' }] }) }); var j = await r.json(); if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || ('HTTP ' + r.status)); o.textContent = '✓ ' + p.name + ' (' + Math.round(performance.now() - t0) + 'ms): ' + (((j.choices || [{}])[0].message || {}).content || '') }
      catch (e) { o.textContent = '✗ ' + p.name + ': ' + (e.message || e) } } });
  }
  function qPop(LOG) {
    var L = open(LOG).slice().reverse();
    var tag = function (x) { return x.na === 2 ? 'User reported' : x.g === -1 ? 'نارضایتی 👎' : x.na ? 'Unanswered' : 'Vague answer' };
    P.openDlg('<form style="max-width:760px;width:min(92vw,760px)"><h2>پرسش‌های بی‌پاسخ و مبهم (' + fa(L.length) + ')</h2><p style="margin:0;color:var(--muted)">Write the right answer; it is saved to the assistant’s knowledge and all platforms will answer with it.</p>'
      + '<div style="display:grid;gap:10px;max-height:62vh;overflow:auto;margin:12px 0">' + (L.length ? L.map(function (x) { return '<div class="card" style="display:grid;gap:6px" data-qi="' + esc(x.id) + '"><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between"><b>' + esc(x.q) + '</b><span class="chip" style="font-size:11px">' + tag(x) + '</span></div><small style="color:var(--muted)">' + esc(x.u || 'Guest') + ' · ' + esc(x.page || '') + ' · ' + new Date(x.t).toLocaleString('fa-IR') + '</small>' + (x.a ? '<details><summary style="cursor:pointer;font-size:12px">Assistant answer</summary><div style="font-size:12.5px;white-space:pre-wrap;color:var(--muted)">' + esc(x.a) + '</div></details>' : '') + '<textarea rows="2" placeholder="Exact answer…" style="' + inp + '"></textarea><div class="row"><button class="btn pri s" type="button" data-qa>Save answer</button><button class="btn s" type="button" data-qx>Close topic</button></div></div>' }).join('') : '<p>همه‌ی پرسش‌ها پاسخ گرفته‌اند. ✓</p>') + '</div><div class="row"><button class="btn" type="button" data-close>Close</button></div></form>',
      function (fm) {
        var done = function (el, id, ans) { var job = ans ? upd('ai-kb', function (j) { j.items = (j.items || []).concat([{ id: id, q: (LOG.filter(function (x) { return x.id === id })[0] || {}).q, a: ans, t: Date.now() }]); j.t0 = j.t }, function () { return { items: [] } }) : Promise.resolve();
          return job.then(function () { return upd('ai-log', function (j) { (j.items || []).forEach(function (x) { if (x.id === id) { x.r = 1; if (ans) x.ans = ans } }); j.t0 = j.t }, function () { return { items: [] } }) }).then(function () { LOG.forEach(function (x) { if (x.id === id) x.r = 1 }); el.remove(); var hb = $('#aiOpenQ'); if (hb) hb.textContent = 'پرسش‌های بی‌پاسخ (' + fa(open(LOG).length) + ')'; toast(ans ? '✓ پاسخ در دانش دستیار ذخیره شد.' : '✓ موضوع بسته شد.') }).catch(function (e) { toast('ذخیره نشد: ' + (e.message || e)) }) };
        [].forEach.call(fm.querySelectorAll('[data-qi]'), function (el) { var id = el.dataset.qi; el.querySelector('[data-qa]').onclick = function () { var a = el.querySelector('textarea').value.trim(); if (!a) { toast('Write the answer.'); return } done(el, id, a) }; el.querySelector('[data-qx]').onclick = function () { done(el, id, '') } });
      });
  }
})();
