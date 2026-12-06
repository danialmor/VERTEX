/* VX-110 · Project Control › In-progress work as a tile board.
   Six tiles per project: Activities in progress · Work cycles · Concrete pours · Permits · Progress invoices · Tasks.
   Small tile = key number + summary + the latest entries. Click a tile → it opens full width with the complete list and an add form.
   Data: VXWORK records (cloud doc msp-work, per subscription), so the phone, the desktop and the AI see the same entries.
   Globals used from the dashboard: gsX, jdn, esc, toast, drawSched, vxWorkUI. */
(function () {
  'use strict';
  var OPEN = '', D = 864e5;
  var K = {
    act: { t: 'Activities in progress', ic: 'M4 12h4l3-7 4 14 3-7h2' },
    cycles: { t: 'Work cycles', ic: 'M20 12a8 8 0 1 1-2.3-5.7 M20 4v4h-4' },
    pours: { t: 'Concrete pours', ic: 'M4 20h16 M6 20V10l6-5 6 5v10 M10 20v-5h4v5' },
    permits: { t: 'Permits', ic: 'M7 3h8l4 4v14H7z M15 3v4h4 M10 13l2 2 4-4' },
    invoices: { t: 'Progress invoices', ic: 'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6' },
    tasks: { t: 'Tasks', ic: 'M9 11l3 3 8-8 M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9' }
  };
  var ORDER = ['act', 'cycles', 'pours', 'permits', 'invoices', 'tasks'];
  function W() { return window.VXWORK }
  function e(x) { return window.VXB ? VXB.esc(x == null ? '' : x) : String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function jd(iso) { if (!iso) return '—'; var t = Date.parse(iso); if (isNaN(t)) return e(iso); try { return VXB.jdn(t) } catch (x) { return iso } }
  function days(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / D) + 1 }
  function who() { try { var s = JSON.parse(localStorage.getItem('vxSess') || '{}'); return s.name || s.u || '' } catch (x) { return '' } }
  function ico(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>' }
  function can(k) { return !window.VXACC || VXACC.can(k) }
  var today = function () { return new Date().toISOString().slice(0, 10) };

  /* summaries for the small tiles */
  function sum(code, k) {
    var w = W(); if (!w) return { n: '—', s: '', L: [] };
    if (k === 'act') { var A = w.of(code).filter(function (x) { return x.last }), rep = A.sort(function (a, b) { return a.last.d < b.last.d ? 1 : -1 }); return { n: rep.length, s: 'activities reported', L: rep.slice(0, 3).map(function (x) { return [x.last.n || x.w, x.last.pc + '% · ' + x.last.d] }) } }
    var R = w.recs(code, k);
    if (k === 'cycles') { var dd = R.map(function (r) { return days(r.start, r.end) }).filter(function (x) { return x }), av = dd.length ? Math.round(dd.reduce(function (a, b) { return a + b }, 0) / dd.length) : null; return { n: av != null ? av + '<i>d</i>' : R.length, s: av != null ? 'average cycle · ' + R.length + ' cycles' : 'cycles', L: R.slice(-3).reverse().map(function (r) { return [r.name + (r.level ? ' · ' + r.level : ''), (days(r.start, r.end) || '…') + ' d'] }) } }
    if (k === 'pours') { var vol = R.reduce(function (a, r) { return a + (+r.volume || 0) }, 0), nx = R.filter(function (r) { return !r.done && r.date >= today() }).sort(function (a, b) { return a.date < b.date ? -1 : 1 })[0]; return { n: Math.round(vol) + '<i>m³</i>', s: nx ? 'next: ' + jd(nx.date) + ' · ' + (nx.level || '') : R.length + ' pours', L: R.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1 }).slice(0, 3).map(function (r) { return [(r.level || '') + (r.elev ? ' (' + r.elev + ')' : '') + ' ' + (r.element || ''), jd(r.date) + ' · ' + (r.volume || 0) + ' m³'] }) } }
    if (k === 'permits') { var G = {}; R.forEach(function (r) { (G[r.permit] = G[r.permit] || []).push(r) }); var names = Object.keys(G), last = names.map(function (n) { var s = G[n].slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? 1 : -1 })[0]; return [n, s.stage + ' · ' + jd(s.date) + (s.status === 'done' ? ' ✓' : '')] }); return { n: names.length, s: 'permits followed', L: last.slice(0, 3) } }
    if (k === 'invoices') { var ok = R.filter(function (r) { return r.ok }).length; return { n: ok + '<i>/' + R.length + '</i>', s: 'items approved', L: R.slice(-3).reverse().map(function (r) { return [(r.ok ? '✓ ' : '○ ') + r.item, '#' + (r.no || '—')] }) } }
    if (k === 'tasks') { var open = R.filter(function (r) { return !r.done }).sort(function (a, b) { return (a.due || '9') < (b.due || '9') ? -1 : 1 }); return { n: open.length, s: 'to do' + (open[0] ? ' · next: ' + open[0].title : ''), L: open.slice(0, 3).map(function (r) { return [r.title, (r.owner ? r.owner + ' · ' : '') + (r.due ? jd(r.due) : 'no date')] }) } }
  }

  /* full views */
  function form(k) {
    var F = {
      cycles: [['name', 'Cycle (e.g. Floor 3 structure)', 'text', 1], ['level', 'Level / floor', 'text'], ['start', 'Start', 'date', 1], ['end', 'End', 'date'], ['note', 'Note', 'text']],
      pours: [['date', 'Date', 'date', 1], ['level', 'Roof / level', 'text', 1], ['elev', 'Elevation code', 'text'], ['element', 'Element (slab, columns…)', 'text'], ['volume', 'Volume m³', 'number'], ['done', 'Poured', 'check']],
      permits: [['permit', 'Permit (e.g. Building permit)', 'text', 1], ['stage', 'Stage / step done', 'text', 1], ['date', 'Date', 'date', 1], ['status', 'Status', 'sel:done|in progress|waiting'], ['file', 'Paper file no. & where it is', 'text'], ['note', 'Note', 'text']],
      invoices: [['no', 'Invoice no.', 'text', 1], ['item', 'Item', 'text', 1], ['qty', 'Quantity / amount', 'text'], ['ok', 'Approved', 'check']],
      tasks: [['title', 'Task', 'text', 1], ['owner', 'Who', 'text'], ['due', 'Due', 'date'], ['done', 'Done', 'check']]
    }[k];
    return '<form class="wbf" data-wbf="' + k + '">' + F.map(function (f) {
      var id = 'wb_' + k + '_' + f[0];
      if (f[2] === 'check') return '<label class="wbc"><input type="checkbox" name="' + f[0] + '"> ' + f[1] + '</label>';
      if (/^sel:/.test(f[2])) return '<label for="' + id + '">' + f[1] + '<select id="' + id + '" name="' + f[0] + '">' + f[2].slice(4).split('|').map(function (o) { return '<option>' + o + '</option>' }).join('') + '</select></label>';
      return '<label for="' + id + '">' + f[1] + '<input id="' + id + '" name="' + f[0] + '" type="' + f[2] + '"' + (f[3] ? ' required' : '') + (f[2] === 'date' ? ' value="' + today() + '"' : '') + (f[2] === 'number' ? ' step="any" inputmode="decimal"' : '') + ' autocomplete="off"></label>'
    }).join('') + '<button class="btn dark sm" type="submit">Add</button></form>';
  }
  function full(code, k) {
    if (k === 'act') return window.VXB ? VXB.workUI() : '';
    var w = W(), R = w ? w.recs(code, k) : [], del = function (r) { return can('manage') || can('progress') ? '<button type="button" class="btn sm" data-wbdel="' + k + ':' + r.id + '" aria-label="Delete">✕</button>' : '' }, rows = '';
    if (k === 'cycles') rows = '<thead><tr><th>Cycle</th><th>Level</th><th>Start</th><th>End</th><th>Days</th><th>Note</th><th></th></tr></thead><tbody>' + R.map(function (r) { return '<tr><td><b>' + e(r.name) + '</b></td><td>' + e(r.level) + '</td><td class="fa">' + jd(r.start) + '</td><td class="fa">' + jd(r.end) + '</td><td class="fa"><b>' + (days(r.start, r.end) || '…') + '</b></td><td>' + e(r.note) + '</td><td>' + del(r) + '</td></tr>' }).join('') + '</tbody>';
    if (k === 'pours') rows = '<thead><tr><th>Date</th><th>Roof / level</th><th>Elevation</th><th>Element</th><th>m³</th><th>Poured</th><th></th></tr></thead><tbody>' + R.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1 }).map(function (r) { return '<tr><td class="fa">' + jd(r.date) + '</td><td><b>' + e(r.level) + '</b></td><td dir="ltr">' + e(r.elev) + '</td><td>' + e(r.element) + '</td><td class="fa">' + e(r.volume) + '</td><td><input type="checkbox" data-wbtog="pours:' + r.id + ':done"' + (r.done ? ' checked' : '') + ' aria-label="Poured"></td><td>' + del(r) + '</td></tr>' }).join('') + '</tbody>';
    if (k === 'permits') { var G = {}; R.forEach(function (r) { (G[r.permit] = G[r.permit] || []).push(r) }); rows = '<thead><tr><th>Permit</th><th>Stage</th><th>Date</th><th>Status</th><th>Paper file</th><th>Note</th><th></th></tr></thead><tbody>' + Object.keys(G).map(function (n) { return G[n].slice().sort(function (a, b) { return (a.date || '') < (b.date || '') ? -1 : 1 }).map(function (r, i, A) { return '<tr' + (i === A.length - 1 ? ' class="wblast"' : '') + '><td>' + (i ? '' : '<b>' + e(n) + '</b>') + '</td><td>' + e(r.stage) + (i === A.length - 1 ? ' <span class="chip">latest</span>' : '') + '</td><td class="fa">' + jd(r.date) + '</td><td>' + e(r.status) + '</td><td>' + e(r.file) + '</td><td>' + e(r.note) + '</td><td>' + del(r) + '</td></tr>' }).join('') }).join('') + '</tbody>' }
    if (k === 'invoices') { var N = {}; R.forEach(function (r) { (N[r.no || '—'] = N[r.no || '—'] || []).push(r) }); rows = '<thead><tr><th>Invoice</th><th>Item</th><th>Quantity / amount</th><th>Approved</th><th></th></tr></thead><tbody>' + Object.keys(N).map(function (n) { return N[n].map(function (r, i) { return '<tr><td>' + (i ? '' : '<b>#' + e(n) + '</b> <small>' + N[n].filter(function (z) { return z.ok }).length + '/' + N[n].length + '</small>') + '</td><td>' + e(r.item) + '</td><td>' + e(r.qty) + '</td><td><input type="checkbox" data-wbtog="invoices:' + r.id + ':ok"' + (r.ok ? ' checked' : '') + ' aria-label="Approved"></td><td>' + del(r) + '</td></tr>' }).join('') }).join('') + '</tbody>' }
    if (k === 'tasks') rows = '<thead><tr><th>Done</th><th>Task</th><th>Who</th><th>Due</th><th></th></tr></thead><tbody>' + R.slice().sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || ((a.due || '9') < (b.due || '9') ? -1 : 1) }).map(function (r) { var late = !r.done && r.due && r.due < today(); return '<tr' + (r.done ? ' class="wbdone"' : '') + '><td><input type="checkbox" data-wbtog="tasks:' + r.id + ':done"' + (r.done ? ' checked' : '') + ' aria-label="Done"></td><td><b>' + e(r.title) + '</b></td><td>' + e(r.owner) + '</td><td class="fa"' + (late ? ' style="color:var(--red,#e5484d)"' : '') + '>' + jd(r.due) + (late ? ' · late' : '') + '</td><td>' + del(r) + '</td></tr>' }).join('') + '</tbody>';
    return '<div class="card">' + form(k) + (R.length ? '<div class="tw"><table class="tbl">' + rows + '</table></div>' : '<p class="mu">Nothing recorded yet. Add the first entry above, or tell the AI assistant.</p>') + '</div>';
  }
  function ui() {
    var x = window.gsX && gsX(); if (!x) return '<div class="card"><p class="mu">Choose a project from the project pill to see its work board.</p></div>';
    var code = String(x.uid);
    var css = '<style id="wbcss">.wbg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.wbt{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:6px;padding:16px;border-radius:20px;background:var(--glass);border:1px solid var(--line);min-height:190px;transition:transform .15s}.wbt:hover{transform:translateY(-2px)}.wbt:focus-visible{outline:2px solid var(--ink);outline-offset:2px}.wbh{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px}.wbh svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;opacity:.7}.wbn{font-size:34px;font-weight:750;letter-spacing:-.04em;line-height:1}.wbn i{font-style:normal;font-size:15px;opacity:.55;margin-inline-start:3px}.wbs{font-size:12.5px;opacity:.65}.wbl{margin-top:4px;display:flex;flex-direction:column;gap:3px;font-size:12.5px}.wbl span{display:flex;justify-content:space-between;gap:8px;border-top:1px solid var(--line);padding-top:4px}.wbl span b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.wbl span em{font-style:normal;opacity:.6;white-space:nowrap}.wbtop{display:flex;align-items:center;gap:10px;margin-bottom:10px}.wbtop h2{margin:0}.wbf{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-bottom:12px}.wbf label{display:flex;flex-direction:column;gap:3px;font-size:12px;opacity:.85}.wbf input:not([type=checkbox]),.wbf select{min-width:130px}.wbf .wbc{flex-direction:row;align-items:center;gap:6px}.wbdone td{opacity:.5;text-decoration:line-through}.wblast td{font-weight:600}@media(max-width:900px){.wbg{grid-template-columns:1fr 1fr}}</style>';
    if (OPEN) return css + '<div class="wbtop"><button type="button" class="btn sm" data-wbopen="">‹ All tiles</button><h2>' + K[OPEN].t + ' · ' + e(x.n) + '</h2></div>' + full(code, OPEN);
    return css + '<div class="wbtop"><h2>Work board · ' + e(x.n) + '</h2><small class="mu">Click a tile to open it. The AI assistant can add to every tile.</small></div><div class="wbg">' + ORDER.map(function (k) { var S = sum(code, k); return '<button type="button" class="wbt" data-wbopen="' + k + '"><span class="wbh">' + ico(K[k].ic) + K[k].t + '</span><span class="wbn">' + S.n + '</span><span class="wbs">' + e(S.s) + '</span><span class="wbl">' + (S.L.length ? S.L.map(function (l) { return '<span><b>' + e(l[0]) + '</b><em>' + e(l[1]) + '</em></span>' }).join('') : '<span><em>Nothing yet</em></span>') + '</span></button>' }).join('') + '</div>';
  }
  function redraw() { try { VXB.draw() } catch (x) { } }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-wbopen]'); if (b) { OPEN = b.dataset.wbopen; redraw(); return }
    b = ev.target.closest && ev.target.closest('[data-wbdel]'); if (b) { var p = b.dataset.wbdel.split(':'), x = gsX(); if (x && confirm('Delete this entry?')) { W().unrec(x.uid, p[0], p[1]); redraw() } }
  });
  document.addEventListener('change', function (ev) { var t = ev.target; if (!t.matches || !t.matches('[data-wbtog]')) return; var p = t.dataset.wbtog.split(':'), x = gsX(), o = { id: p[1] }; o[p[2]] = t.checked; W().rec(x.uid, p[0], o); redraw() });
  document.addEventListener('submit', function (ev) { var f = ev.target; if (!f.matches || !f.matches('[data-wbf]')) return; ev.preventDefault(); var x = gsX(); if (!x || !W()) return; var o = {}; [].forEach.call(f.elements, function (el) { if (!el.name) return; o[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim() }); W().rec(x.uid, f.dataset.wbf, o, who()); VXB.toast('Added'); redraw() });
  document.addEventListener('vx:work', function () { var a = document.activeElement; if (a && a.closest && a.closest('.wbf')) return; try { if (VXB.mode() === 'work') redraw() } catch (x) { } });
  window.VXWB = { ui: ui, sum: sum, kinds: K };
})();
