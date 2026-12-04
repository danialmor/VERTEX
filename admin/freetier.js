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
  /* catalogue and live check live in shared/ai/freetier-core.js (window.VXFREE), shared with the AI platform tab */
  var day = function () { return new Date().toISOString().slice(0, 10) };
  var RT = function () { try { return JSON.parse(localStorage.getItem('vxaiRoute') || '{}') } catch (e) { return {} } };
  function cloud() { if (window.VX_CLOUD) return Promise.resolve(window.VX_CLOUD); return new Promise(function (res) { var sc = document.createElement('script'); sc.src = '../shared/cloud.js?v=' + Date.now(); sc.onload = function () { res(window.VX_CLOUD || null) }; sc.onerror = function () { res(null) }; document.head.appendChild(sc) }) }
  function core() { if (window.VXFREE) return Promise.resolve(window.VXFREE); return new Promise(function (res, rej) { var sc = document.createElement('script'); sc.src = '../shared/ai/freetier-core.js?v=1'; sc.onload = function () { res(window.VXFREE) }; sc.onerror = function () { rej(new Error('freetier-core.js not found')) }; document.head.appendChild(sc) }) }
  function ping(r, cell) {
    var S = cell.querySelector('[data-s]'), M = cell.querySelector('[data-m]');
    VXFREE.check(r).then(function (x) { S.textContent = x.label; S.style.color = x.st === 'ok' ? '#1f9d6b' : x.st === 'q' ? '#d68910' : x.st === 'none' ? 'var(--muted)' : '#c0392b'; M.textContent = x.note || ''; cell.dataset.st = x.st; tally() });
  }
  function tally() {
    var c = { ok: 0, q: 0, bad: 0, none: 0 }; [].forEach.call(document.querySelectorAll('#ftList [data-st]'), function (x) { c[x.dataset.st] = (c[x.dataset.st] || 0) + 1 });
    var T = $('#ftSum'); if (!T) return;
    T.innerHTML = [['Working', c.ok, '#1f9d6b'], ['Quota used up', c.q, '#d68910'], ['Not working', c.bad, '#c0392b'], ['Not added yet', c.none, 'var(--muted)']].map(function (x) { return '<div class="card"><small style="color:var(--muted)">' + x[0] + '</small><div style="font-size:22px;font-weight:800;color:' + x[2] + '">' + x[1] + '</div></div>' }).join('');
  }
  function page() {
    if (P.isAdmin && !P.isAdmin()) { $('#pg').innerHTML = head('Free tier (freellmapi)', '') + '<div class="card">Danial only.</div>'; return Promise.resolve() }
    return core().then(cloud).then(function (CL) { if (!CL || !CL.on) throw new Error('Online storage unreachable'); return CL.getDoc('ai-config') }).then(function (cfg) {
      var prov = ((cfg && cfg.providers) || []).slice(), L = VXFREE.rows(prov), rt = RT(), d = day();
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
