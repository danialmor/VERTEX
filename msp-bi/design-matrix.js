/* VX-171 Planning › Design status — the "My workspace" design matrix from Danial's Apps Script dashboard, moved into VERTEX.
   Projects × design items (architecture / structure / electrical / mechanical, executive and approved).
   Cell status: ok ✓ · wait (waiting) · fol (following up) · na (not needed) · '' empty. Click a cell to change it (editors only).
   Data: cloud doc msp-design (per subscription), seeded once from the Apps Script table (2026-12-07). */
(function () {
  var ST = { ok: ['✓', 'Done'], wait: ['⏳ Waiting', 'Waiting'], fol: ['🔄 Following up', 'Following up'], na: ['— None', 'Not needed'], '': ['', 'Empty'] }, ORD = ['', 'ok', 'wait', 'fol', 'na'];
  var COLS = ['معماری اجرایی', 'معماری مصوب', 'سازه اجرایی', 'سازه مصوب', 'برق اجرایی', 'برق مصوب', 'مکانیک اجرایی', 'مکانیک مصوب'];
  var A8 = ['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'];
  var SEED = { t: 0, cols: COLS, rows: [
    { c: 'P01', n: 'حمزه', v: A8.slice() }, { c: 'P02', n: 'بلوارمهر', v: A8.slice() }, { c: 'P03', n: 'بهارآزادی', v: A8.slice() }, { c: 'P04', n: 'ملاصدرا', v: A8.slice() },
    { c: 'P05', n: 'جابر انصاری', v: ['ok', 'ok', 'ok', 'ok', 'wait', 'ok', 'wait', 'ok'] }, { c: 'P06', n: 'AB250', v: ['ok', 'ok', 'ok', 'ok', 'wait', 'ok', 'wait', 'ok'] },
    { c: 'P07', n: 'فارابی', v: A8.slice() },
    { c: 'P08', n: 'سجاد', v: ['fol', 'ok', 'fol', 'ok', 'wait', 'fol', 'wait', 'wait'] },
    { c: 'P09', n: 'اردیبهشت', v: ['fol', 'ok', 'wait', 'wait', 'wait', 'wait', 'wait', 'wait'] },
    { c: 'P10', n: 'سپهسالار', v: ['ok', 'ok', 'wait', 'ok', 'wait', 'fol', 'wait', 'fol'] },
    { c: 'P11', n: 'مهر اباد', v: ['fol', 'ok', 'wait', 'wait', 'wait', 'wait', 'wait', 'wait'] },
    { c: 'P12', n: 'هزار جریب', v: A8.slice() }, { c: 'P13', n: 'هشت بهشت', v: A8.slice() }
  ] };
  var D = null, EL = null;
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function C() { var c = window.VX_CLOUD; return c && c.on && c.getDoc ? c : null }
  function canEdit() { var A = window.VXACC, S = {}; try { S = JSON.parse(localStorage.getItem('vxSess') || '{}') || {} } catch (e) { } return !A || !!A.full || !!S.lead || /owner|admin/i.test(S.role || '') || !!(A.can && A.can('manage')) }
  function load() { if (D) return Promise.resolve(D); var c = C(); if (!c) { D = JSON.parse(JSON.stringify(SEED)); return Promise.resolve(D) }
    return c.getDoc('msp-design').catch(function () { return null }).then(function (d) { if (d && d.rows) { D = d; return D } var tn = c.tenant ? c.tenant() : ''; D = JSON.parse(JSON.stringify(SEED)); if (tn !== 't002') D.rows = [];   /* the Apps Script data belongs to Sarzamin only */ D.t = Date.now(); return c.putDoc('msp-design', D, 0).then(function () { return D }, function () { return D }) }) }
  var tmr = null; function save() { clearTimeout(tmr); tmr = setTimeout(function () { var c = C(); if (!c) return; var mine = D; c.getDoc('msp-design').catch(function () { return null }).then(function (d) { var t0 = (d && d.t) || 0; mine.t = Date.now(); return c.putDoc('msp-design', mine, t0) }).catch(function () { window.VXB && VXB.toast && VXB.toast('Design status saved on this device; online save failed') }) }, 600) }
  function pct(r) { var n = 0, ok = 0; r.v.forEach(function (x) { if (x !== 'na') { n++; if (x === 'ok') ok++ } }); return n ? Math.round(ok * 100 / n) : 0 }
  function draw(el) { EL = el || EL; if (!EL) return; load().then(function () { var ed = canEdit(), q = (EL.querySelector('#dsmQ') || {}).value || '';
      var rows = D.rows.filter(function (r) { return !q || (r.c + ' ' + r.n).indexOf(q) >= 0 });
      var tot = D.cols.map(function (_, i) { return D.rows.filter(function (r) { return r.v[i] === 'ok' }).length });
      var h = '<div class="dsmbar"><input id="dsmQ" placeholder="Search projects…" value="' + esc(q) + '" aria-label="Search projects">'
        + '<span class="dsmleg">' + ['ok', 'wait', 'fol', 'na'].map(function (k) { return '<i class="dsm-' + k + '">' + ST[k][1] + '</i>' }).join('') + '</span><span class="sp"></span>'
        + (ed ? '<button type="button" class="btn light sm" data-dsm="addrow">+ Row</button><button type="button" class="btn light sm" data-dsm="addcol">+ Column</button>' : '') + '</div>'
        + '<div class="dsmw"><table class="dsm"><thead><tr><th>#</th><th>Project</th>' + D.cols.map(function (c, i) { return '<th translate="no" class="notranslate">' + esc(c) + (ed ? ' <button type="button" class="dsmx" data-dsm="delcol" data-i="' + i + '" title="Remove column" aria-label="Remove column ' + esc(c) + '">×</button>' : '') + '</th>' }).join('') + '<th>Progress</th></tr></thead><tbody>'
        + rows.map(function (r) { var ri = D.rows.indexOf(r), p = pct(r); return '<tr><td>' + (ri + 1) + '</td><td class="dsmn"><span class="chip">' + esc(r.c) + '</span> <b>' + esc(r.n) + '</b>' + (ed ? ' <button type="button" class="dsmx" data-dsm="delrow" data-r="' + ri + '" title="Remove row" aria-label="Remove ' + esc(r.n) + '">×</button>' : '') + '</td>'
          + r.v.map(function (x, i) { return '<td class="dsm-' + (x || 'e') + '"' + (ed ? ' role="button" tabindex="0" data-dsm="cell" data-r="' + ri + '" data-i="' + i + '" title="Click to change"' : '') + '>' + esc(ST[x] ? ST[x][0] : x) + '</td>' }).join('')
          + '<td><div class="dsmp"><i style="width:' + p + '%"></i></div><small>' + p + '%</small></td></tr>' }).join('')
        + '</tbody><tfoot><tr><td></td><td>Done</td>' + tot.map(function (n) { return '<td>' + n + ' of ' + D.rows.length + '</td>' }).join('') + '<td></td></tr></tfoot></table></div>'
        + '<p class="muted" style="font-size:12px;margin:8px 2px 0">Click a cell to change its status (✓ → waiting → following up → none → empty). Saved online for the whole subscription.</p>';
      EL.innerHTML = h; var qi = EL.querySelector('#dsmQ'); if (q && qi) { qi.focus(); qi.setSelectionRange(q.length, q.length) } }) }
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'dsmQ') draw() });
  function act(b) { var k = b.dataset.dsm; if (!canEdit()) return;
    if (k === 'cell') { var r = D.rows[+b.dataset.r], i = +b.dataset.i; r.v[i] = ORD[(ORD.indexOf(r.v[i] || '') + 1) % ORD.length]; save(); return draw() }
    if (k === 'addrow') { var n = prompt('Project name'); if (!n) return; var c = prompt('Project code (e.g. P14)', 'P' + String(D.rows.length + 1).padStart(2, '0')) || ''; D.rows.push({ c: c, n: n, v: D.cols.map(function () { return '' }) }); save(); return draw() }
    if (k === 'addcol') { var t = prompt('Column name (e.g. تاسیسات مصوب)'); if (!t) return; D.cols.push(t); D.rows.forEach(function (r) { r.v.push('') }); save(); return draw() }
    if (k === 'delrow') { var rr = D.rows[+b.dataset.r]; if (!confirm('Remove «' + rr.n + '» from the design status?')) return; D.rows.splice(+b.dataset.r, 1); save(); return draw() }
    if (k === 'delcol') { var ci = +b.dataset.i; if (!confirm('Remove the column «' + D.cols[ci] + '»?')) return; D.cols.splice(ci, 1); D.rows.forEach(function (r) { r.v.splice(ci, 1) }); save(); return draw() } }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-dsm]'); if (b && b.closest('#dsmBox')) act(b) });
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.dsm === 'cell') { e.preventDefault(); act(e.target) } });
  var st = document.createElement('style'); st.textContent = '.dsmbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}.dsmbar input{min-width:200px;border:1px solid var(--line);border-radius:999px;padding:7px 14px;background:var(--card);color:inherit;font:inherit}.dsmbar .sp{flex:1}'
    + '.dsmleg{display:flex;gap:6px;flex-wrap:wrap}.dsmleg i{font-style:normal;font-size:12px;padding:3px 10px;border-radius:999px}'
    + '#dsmBox{display:block!important}.dsmw{overflow:auto;max-width:100%;border:1px solid var(--line);border-radius:14px}.dsm{width:100%;border-collapse:collapse;display:table!important;font-size:13px}.dsm thead{display:table-header-group!important}.dsm tbody{display:table-row-group!important}.dsm tfoot{display:table-footer-group!important}.dsm tr{display:table-row!important}.dsm th,.dsm td{display:table-cell!important;padding:9px 8px;border-bottom:1px solid var(--line);text-align:center;white-space:nowrap}.dsm thead th{position:sticky;top:0;background:var(--card);font-weight:700;font-size:12px}.dsm td.dsmn{text-align:start}.dsm [data-dsm=cell]{cursor:pointer}.dsm [data-dsm=cell]:focus-visible{outline:2px solid var(--primary);outline-offset:-2px}'
    + '.dsm-ok{background:color-mix(in srgb,#30a46c 16%,transparent);color:#1d7a4d;font-weight:700}.dsm-wait{background:color-mix(in srgb,#f5a524 18%,transparent);color:#a8640a}.dsm-fol{background:color-mix(in srgb,#3b82f6 15%,transparent);color:#2563eb}.dsm-na{color:var(--muted)}'
    + '.dsmp{height:6px;border-radius:6px;background:color-mix(in srgb,var(--text) 10%,transparent);overflow:hidden;min-width:70px}.dsmp i{display:block;height:100%;background:#30a46c}'
    + '.dsmx{border:0;background:none;color:var(--muted);cursor:pointer;font-size:14px;padding:0 2px}.dsm tfoot td{font-size:12px;color:var(--muted);font-weight:600}';
  document.head.appendChild(st);
  window.VXDSM = { draw: draw, data: function () { return D } };
})();
