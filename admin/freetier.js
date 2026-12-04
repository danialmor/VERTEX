/* Control panel — "Free tier (freellmapi)": Danial-only status page for the freellmapi capability inside AI II.
   Lists every free-tier AI service in the catalogue below plus any provider in ai-config marked tier 'owner' (Danial only),
   and checks each one live with a tiny request: Working (with speed) / Quota used up / Wrong key / Unreachable / Not added yet.
   Several keys in one service are checked one by one. Today's use and the daily cap come from this device's router memory
   (localStorage vxaiRoute, written by shared/ai/ai.js). The page sits in NAV_ADMIN, so only the ecosystem admin (Danial) sees it.
   Data: cloud doc ai-config.providers [{id,name,base,k(enc),model,on,pri,tier,rpd}]. Nothing is written by this page. */
(function () {
  'use strict';
  var P = window.TSP; if (!P) return;
  var $ = P.$, esc = P.esc, head = P.head;
  var CU = 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev';
  /* Free-tier catalogue (from freellmapi): [match, name, base, model, sign-up page, needs key] */
  var CAT = [
    ['cerebras.ai', 'Cerebras', 'https://api.cerebras.ai/v1', 'gpt-oss-120b', 'https://cloud.cerebras.ai', 1],
    ['groq.com', 'Groq', 'https://api.groq.com/openai/v1', 'llama-3.3-70b-versatile', 'https://console.groq.com/keys', 1],
    ['generativelanguage.googleapis.com', 'Google Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai', 'gemini-2.0-flash', 'https://aistudio.google.com/apikey', 1],
    ['mistral.ai', 'Mistral', 'https://api.mistral.ai/v1', 'mistral-small-latest', 'https://console.mistral.ai/api-keys', 1],
    ['openrouter.ai', 'OpenRouter (free models)', 'https://openrouter.ai/api/v1', 'openai/gpt-oss-120b:free', 'https://openrouter.ai/keys', 1],
    ['models.github.ai', 'GitHub Models', 'https://models.github.ai/inference', 'openai/gpt-4o-mini', 'https://github.com/settings/tokens', 1],
    ['nvidia.com', 'NVIDIA NIM', CU + '/relay/integrate.api.nvidia.com/v1', 'meta/llama-3.3-70b-instruct', 'https://build.nvidia.com', 1],
    ['bigmodel.cn', 'Zhipu GLM', 'https://open.bigmodel.cn/api/paas/v4', 'glm-4-flash', 'https://open.bigmodel.cn', 1],
    ['llm7.io', 'LLM7', 'https://api.llm7.io/v1', 'gpt-4o-mini', '', 0]
  ];
  var dec = function (k) { try { return k ? atob(k).split('').reverse().join('') : '' } catch (e) { return '' } };
  var day = function () { return new Date().toISOString().slice(0, 10) };
  var RT = function () { try { return JSON.parse(localStorage.getItem('vxaiRoute') || '{}') } catch (e) { return {} } };
  function cloud() { if (window.VX_CLOUD) return Promise.resolve(window.VX_CLOUD); return new Promise(function (res) { var sc = document.createElement('script'); sc.src = '../shared/cloud.js?v=' + Date.now(); sc.onload = function () { res(window.VX_CLOUD || null) }; sc.onerror = function () { res(null) }; document.head.appendChild(sc) }) }

  /* one row per key: {name, base, model, k, id, rpd, link, owner, added} */
  function rows(prov) {
    var R = [], used = {};
    CAT.forEach(function (c) {
      var mine = prov.filter(function (p) { return p.tier === 'owner' && p.on !== false && p.base && p.base.indexOf(c[0]) >= 0 });
      if (!mine.length) { R.push({ name: c[1], base: c[2], model: c[3], k: c[5] ? '' : 'none', id: '', rpd: 0, link: c[4], added: !c[5], needKey: !!c[5] }); return }
      mine.forEach(function (p) { used[p.id] = 1; add(R, p, c[4]) });
    });
    prov.forEach(function (p) { if (p.tier === 'owner' && p.on !== false && !used[p.id]) add(R, p, '') });
    return R;
  }
  function add(R, p, link) {
    var ks = String(dec(p.k)).split(/[\s,;]+/).filter(Boolean); if (!ks.length) ks = [''];
    ks.forEach(function (k, n) { R.push({ name: p.name + (ks.length > 1 ? ' #' + (n + 1) : ''), base: String(p.base).replace(/\/+$/, ''), model: p.model, k: k, id: ks.length > 1 ? p.id + '#' + (n + 1) : p.id, rpd: +p.rpd || 0, link: link, added: true }) });
  }
  function ping(r, cell) {
    var S = cell.querySelector('[data-s]'), M = cell.querySelector('[data-m]'), t0 = performance.now();
    var set = function (txt, col, m) { S.textContent = txt; S.style.color = col; M.textContent = m || ''; cell.dataset.st = col === '#1f9d6b' ? 'ok' : col === '#d68910' ? 'q' : 'bad'; tally() };
    if (!r.added) { set('Not added yet', 'var(--muted)', 'Needs a free key'); cell.dataset.st = 'none'; tally(); return }
    if (!r.k) { set('✗ No key', '#c0392b', 'Add a key in the AI tab'); return }
    fetch(r.base + '/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + r.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: r.model, max_tokens: 8, messages: [{ role: 'user', content: 'ok' }] }) })
      .then(function (x) { return x.json().catch(function () { return {} }).then(function (j) { if (!x.ok) throw new Error((j.error && (j.error.message || j.error)) || ('HTTP ' + x.status)); return j }) })
      .then(function () { set('✓ Working', '#1f9d6b', Math.round(performance.now() - t0) + ' ms') })
      .catch(function (e) { var m = String(e.message || e);
        if (/quota|exhaust|insufficient|credit|rate.?limit|billing|\b402\b|\b429\b|free tier|daily/i.test(m)) set('⚠ Quota used up', '#d68910', 'Comes back by itself later');
        else if (/host-not-allowed/.test(m)) set('✗ Relay not deployed', '#c0392b', 'Redeploy cloud/worker.js 1.6.0');
        else if (/invalid|not valid|unauthor|\b401\b|\b403\b/i.test(m)) set('✗ Wrong key', '#c0392b', '');
        else if (/Failed to fetch|NetworkError|Load failed/.test(m)) set('✗ Unreachable', '#c0392b', 'Network or browser block (CORS)');
        else set('✗ Not working', '#c0392b', m.slice(0, 80)) });
  }
  function tally() {
    var c = { ok: 0, q: 0, bad: 0, none: 0 }; [].forEach.call(document.querySelectorAll('#ftList [data-st]'), function (x) { c[x.dataset.st] = (c[x.dataset.st] || 0) + 1 });
    var T = $('#ftSum'); if (!T) return;
    T.innerHTML = [['Working', c.ok, '#1f9d6b'], ['Quota used up', c.q, '#d68910'], ['Not working', c.bad, '#c0392b'], ['Not added yet', c.none, 'var(--muted)']].map(function (x) { return '<div class="card"><small style="color:var(--muted)">' + x[0] + '</small><div style="font-size:22px;font-weight:800;color:' + x[2] + '">' + x[1] + '</div></div>' }).join('');
  }
  function page() {
    if (P.isAdmin && !P.isAdmin()) { $('#pg').innerHTML = head('Free tier (freellmapi)', '') + '<div class="card">Danial only.</div>'; return Promise.resolve() }
    return cloud().then(function (CL) { if (!CL || !CL.on) throw new Error('Online storage unreachable'); return CL.getDoc('ai-config') }).then(function (cfg) {
      var prov = ((cfg && cfg.providers) || []).slice(), L = rows(prov), rt = RT(), d = day();
      var h = head('Free tier (freellmapi)', 'Free AI services only Danial uses. Subscribers use the normal services in the AI tab.');
      h += '<div id="ftSum" class="mb" style="display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"></div>';
      h += '<div class="card mb" style="display:grid;gap:10px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><h2 style="margin:0;font-size:16px">Services</h2><div class="row"><button class="btn s" type="button" id="ftAgain">Check again</button><button class="btn s" type="button" id="ftAdd">Add keys (AI tab)</button></div></div>'
        + '<div class="tw"><table class="tbl" id="ftList"><thead><tr><th>Service</th><th>Model</th><th>Status</th><th>Today</th><th></th></tr></thead><tbody>'
        + L.map(function (r, i) { var x = rt[r.id] || {}, cnt = x.day === d ? (x.cnt || 0) : 0, cool = x.until > Date.now() ? 'resting until ' + new Date(x.until).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '';
          return '<tr data-i="' + i + '"' + (r.added ? '' : ' style="opacity:.7"') + '><td><b>' + esc(r.name) + '</b></td><td dir="ltr">' + esc(r.model) + '</td><td data-c="' + i + '"><span data-s>⏳</span> <small data-m style="color:var(--muted)"></small></td><td>' + (r.added ? cnt + (r.rpd ? ' / ' + r.rpd : '') + (cool ? ' <small style="color:#d68910">' + cool + '</small>' : '') : '—') + '</td><td>' + (r.link && r.needKey ? '<a class="btn s" href="' + r.link + '" target="_blank" rel="noopener">Get free key</a>' : '') + '</td></tr>' }).join('')
        + '</tbody></table></div><small style="color:var(--muted)">Each check sends one very short question. "Today" counts this device’s answers; the cap resets at 00:00 UTC (03:30 Tehran).</small></div>';
      $('#pg').innerHTML = h;
      var run = function () { L.forEach(function (r, i) { var c = document.querySelector('[data-c="' + i + '"]'); if (c) { c.querySelector('[data-s]').textContent = '⏳'; c.querySelector('[data-s]').style.color = ''; delete c.dataset.st; ping(r, c) } }) };
      run(); $('#ftAgain').onclick = run; $('#ftAdd').onclick = function () { P.go ? P.go('aiset') : (location.hash = 'aiset') };
    }).catch(function (e) { $('#pg').innerHTML = head('Free tier (freellmapi)', '') + '<div class="card">' + esc(e.message || e) + '</div>' });
  }
  P.A.freetier = page;
  var at = 1; P.NAV_ADMIN.forEach(function (x, i) { if (x[0] === 'aiset') at = i + 1 }); P.NAV_ADMIN.splice(at, 0, ['freetier', 'Free tier (freellmapi)']);
})();
