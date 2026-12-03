/* VERTEX · Critical path + Baselines tabs (VX-049).
   Scheduling ideas and the forward/backward-pass engine are ported from construction-gantt (MIT,
   github.com/danialmor/construction-gantt, packages/core/src/schedule.ts): total float, negative slack shown as
   "N days late", critical and near-critical signals, and baseline variance for delay claims.
   Data: the latest MS Project version of each project (window.VX_TASKS). MS Project's own Critical/Total slack are used;
   where a version carries predecessor links the engine recomputes float itself. English source; the translator localises. */
(function () {
  'use strict';
  var DAY = 864e5, NEAR = 5;
  var $ = function (s, r) { return (r || document).querySelector(s) };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) };
  var fmt = null; function jd(t) { if (!t) return '—'; try { fmt = fmt || new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }); var p = {}; fmt.formatToParts(new Date(t)).forEach(function (x) { p[x.type] = x.value }); return p.year + '/' + p.month + '/' + p.day } catch (e) { return new Date(t).toISOString().slice(0, 10) } }
  var n0 = function (x) { return Math.round(x).toLocaleString('en') };

  /* ── engine (port of construction-gantt computeSchedule: FS/SS/FF/SF links with lag, forward + backward pass, total float) ── */
  function parsePred(s) { /* MS Project text: "12FS+2 days;15SS;9" */
    var out = []; String(s || '').split(/[;,،]/).forEach(function (x) { var m = x.trim().match(/^(\d+)\s*(FS|SS|FF|SF)?\s*([+-]\s*\d+(?:\.\d+)?)?/i); if (m) out.push({ id: +m[1], type: (m[2] || 'FS').toUpperCase(), lag: m[3] ? parseFloat(m[3].replace(/\s/g, '')) : 0 }) }); return out }
  function cpm(tasks) {
    var L = tasks.filter(function (t) { return !t.sum && t.s && t.f }), byId = {}, any = false;
    tasks.forEach(function (t, i) { byId[t.id != null ? t.id : i + 1] = t });
    L.forEach(function (t) { t._p = parsePred(t.pr).filter(function (p) { return byId[p.id] && !byId[p.id].sum }); if (t._p.length) any = true; t._d = Math.max(0, (t.f - t.s) / DAY) });
    if (!any) return false;
    var order = [], seen = {}, vis = {};
    function visit(t) { if (seen[t.n + t.s]) return; if (vis[t.n + t.s]) return; vis[t.n + t.s] = 1; t._p.forEach(function (p) { visit(byId[p.id]) }); seen[t.n + t.s] = 1; order.push(t) }
    L.forEach(visit);
    var t0 = Math.min.apply(null, L.map(function (t) { return t.s }));
    order.forEach(function (t) { var es = (t.s - t0) / DAY; (t._p || []).forEach(function (p) { var q = byId[p.id]; if (q._ef == null) return; var v = p.type === 'SS' ? q._es + p.lag : p.type === 'FF' ? q._ef + p.lag - t._d : p.type === 'SF' ? q._es + p.lag - t._d : q._ef + p.lag; if (v > es) es = v }); t._es = es; t._ef = es + t._d });
    var end = Math.max.apply(null, order.map(function (t) { return t._ef }));
    var succ = new Map(); order.forEach(function (t) { (t._p || []).forEach(function (p) { var q = byId[p.id]; if (!succ.has(q)) succ.set(q, []); succ.get(q).push({ t: t, type: p.type, lag: p.lag }) }) });
    for (var i = order.length - 1; i >= 0; i--) { var t = order[i], lf = end; (succ.get(t) || []).forEach(function (x) { var u = x.t, v = x.type === 'SS' ? u._ls - x.lag + t._d : x.type === 'FF' ? u._lf - x.lag : x.type === 'SF' ? u._lf - x.lag + t._d : u._ls - x.lag; if (v < lf) lf = v }); t._lf = lf; t._ls = lf - t._d; t.slc = Math.round(t._ls - t._es) }
    return true;
  }

  /* ── data ── */
  function projects() { var L = window.VX_TASKS ? VX_TASKS() : []; return L.map(function (x) { var p = x.p, P = x.P, own = cpm(P.tasks); var root = P.tasks.filter(function (t) { return t.w === '0' || t.lv === 0 })[0] || P.tasks[0]; return { code: p.code, name: p.en || p.fa || P.name, P: P, root: root, own: own, leaves: P.tasks.filter(function (t) { return !t.sum && t.s && t.f }) } }) }
  function slack(t, own) { return own && t.slc != null ? t.slc : (t.sl == null ? null : Math.round(t.sl)) }
  function sig(t, own) { var s = slack(t, own); if (t.p >= 100) return ['done', 'Done']; if (s != null && s < 0) return ['neg', n0(-s) + ' days late']; if (t.crit || s === 0) return ['crit', 'Critical']; if (s != null && s <= NEAR) return ['near', n0(s) + ' days float']; return ['flt', s == null ? '—' : n0(s) + ' days float'] }
  function varDays(t) { return t.bf && t.f ? Math.round((t.f - t.bf) / DAY) : null }

  /* ── styles ── */
  var css = '.vxc .kp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:14px 0}.vxc .kc{padding:16px 18px;border-radius:18px;background:var(--glass2);border:1px solid var(--line)}.vxc .kc small{display:block;opacity:.7;font-size:12px}.vxc .kc b{font-size:28px;font-weight:600;line-height:1.3}'
    + '.vxc .bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}.vxc select{height:34px;border-radius:999px;border:1px solid var(--line2);background:var(--glass2);color:var(--ink);padding:0 12px;font:inherit}.vxc .seg,#critBar .seg,#baseBar .seg{display:inline-flex;gap:4px;padding:3px;border-radius:999px;background:var(--glass2);border:1px solid var(--line)}#critBar .seg button,#baseBar .seg button,.vxc .seg button{border:0;background:none;color:var(--ink);padding:6px 12px;border-radius:999px;font:inherit;font-size:13px;cursor:pointer}#critBar .seg button[aria-pressed=true],#baseBar .seg button[aria-pressed=true],.vxc .seg button[aria-pressed=true]{background:var(--ink);color:var(--bg1)}'
    + '.vxc .tb{border-radius:18px;background:var(--glass2);border:1px solid var(--line);overflow:hidden}.vxc table{width:100%;border-collapse:collapse;font-size:13px}.vxc th{text-align:start;font-weight:600;font-size:12px;opacity:.7;padding:10px 12px;border-bottom:1px solid var(--line)}.vxc td{padding:9px 12px;border-bottom:1px solid var(--line);vertical-align:middle}.vxc tr:last-child td{border-bottom:0}.vxc td.nm{max-width:420px}.vxc td.nm b{font-weight:600;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vxc td.nm small{opacity:.65}'
    + '.vxc .pl{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}.vxc .pl.neg,.vxc .pl.late{background:#fde2e1;color:#b42318}.vxc .pl.crit{background:#fee4e2;color:#d92d20}.vxc .pl.near{background:#fef0c7;color:#b54708}.vxc .pl.flt{background:#dbeafe;color:#1d4ed8}.vxc .pl.done,.vxc .pl.early{background:#dcfae6;color:#067647}.vxc .pl.zero{background:var(--glass);color:var(--ink)}'
    + '.vxc .gb{position:relative;height:10px;border-radius:6px;background:var(--line);min-width:120px}.vxc .gb i{position:absolute;top:0;bottom:0;border-radius:6px}.vxc .gb i.b{background:rgba(120,120,120,.45);top:6px}.vxc .gb i.c{background:var(--brand,#2f78c4);bottom:5px}.vxc .gb i.c.late{background:#d92d20}'
    + '.vxc .nt{font-size:12px;opacity:.7;margin:10px 2px}.vxc .em{padding:40px;text-align:center;opacity:.75}@media(max-width:820px){.vxc .kp{grid-template-columns:repeat(2,minmax(0,1fr))}.vxc td.hm,.vxc th.hm{display:none}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ── export (port of construction-gantt export/xlsx + mspdi/serialize) ── */
  function dl(name, type, data) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove() }, 500) }
  function csv(rows) { return '﻿' + rows.map(function (r) { return r.map(function (c) { c = c == null ? '' : String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c }).join(',') }).join('\r\n') }
  var iso = function (t) { return t ? new Date(t).toISOString().slice(0, 19) : '' };
  var xe = function (s) { return String(s == null ? '' : s).replace(/[<>&'"]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c] }) };
  function mspXml(x) {
    var T = x.P.tasks, h = function (t) { return Math.max(0, Math.round((t.f - t.s) / 36e5 * 8 / 24)) };
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Project xmlns="http://schemas.microsoft.com/project">\n<Name>' + xe(x.name) + '</Name><Title>' + xe(x.name) + '</Title><ScheduleFromStart>1</ScheduleFromStart><StartDate>' + iso(x.P.s) + '</StartDate><FinishDate>' + iso(x.P.f) + '</FinishDate><CalendarUID>1</CalendarUID>\n<Calendars><Calendar><UID>1</UID><Name>Standard</Name><IsBaseCalendar>1</IsBaseCalendar></Calendar></Calendars>\n<Tasks>\n'
      + T.map(function (t, i) { return '<Task><UID>' + (i + 1) + '</UID><ID>' + (i + 1) + '</ID><Name>' + xe(t.n) + '</Name>' + (t.w ? '<WBS>' + xe(t.w) + '</WBS><OutlineNumber>' + xe(t.w) + '</OutlineNumber>' : '') + '<OutlineLevel>' + (t.lv != null ? t.lv : (t.w ? t.w.split('.').length : 1)) + '</OutlineLevel><Summary>' + (t.sum ? 1 : 0) + '</Summary><Critical>' + (t.crit ? 1 : 0) + '</Critical><Start>' + iso(t.s) + '</Start><Finish>' + iso(t.f) + '</Finish><Duration>PT' + h(t) + 'H0M0S</Duration><DurationFormat>7</DurationFormat><PercentComplete>' + Math.round(t.p || 0) + '</PercentComplete>' + (t.sl != null ? '<TotalSlack>' + Math.round(t.sl * 4800) + '</TotalSlack>' : '') + (t.co != null ? '<Cost>' + Math.round(t.co * 100) + '</Cost>' : '') + (t.bs && t.bf ? '<Baseline><Number>0</Number><Start>' + iso(t.bs) + '</Start><Finish>' + iso(t.bf) + '</Finish>' + (t.bc != null ? '<Cost>' + Math.round(t.bc * 100) + '</Cost>' : '') + '</Baseline>' : '') + '</Task>' }).join('\n')
      + '\n</Tasks>\n</Project>\n';
  }
  function expBtns(id) { return '<button type="button" class="xb" data-ex="' + id + ':csv">Export Excel</button><button type="button" class="xb" data-ex="' + id + ':xml">MS Project XML</button><button type="button" class="xb" data-ex="' + id + ':pdf">Print / PDF</button>' }
  var LAST = { crit: [], base: [] };
  function doExport(id, kind) {
    var L = projects(), s = S[id], sel = L.filter(function (x) { return !s.pc || x.code === s.pc }), stamp = new Date().toISOString().slice(0, 10);
    if (kind === 'pdf') { document.documentElement.classList.add('vxprint-' + id); setTimeout(function () { window.print(); setTimeout(function () { document.documentElement.classList.remove('vxprint-' + id) }, 300) }, 50); return }
    if (kind === 'xml') { if (sel.length !== 1) { alert('Choose one project first, then export it as MS Project XML.'); return } dl(sel[0].code + '_' + stamp + '.xml', 'application/xml', mspXml(sel[0])); return }
    var rows = id === 'crit' ? [['Project', 'WBS', 'Activity', 'Start', 'Finish', 'Progress %', 'Float (days)', 'Signal']].concat(LAST.crit.map(function (r) { return [r.x.code + ' ' + r.x.name, r.t.w, r.t.n, jd(r.t.s), jd(r.t.f), Math.round(r.t.p || 0), r.sl, r.g[1]] }))
      : [['Project', 'WBS', 'Activity', 'Baseline start', 'Baseline finish', 'Start', 'Finish', 'Variance (days)']].concat(LAST.base.map(function (r) { return [r.x.code + ' ' + r.x.name, r.t.w, r.t.n, jd(r.t.bs), jd(r.t.bf), jd(r.t.s), jd(r.t.f), r.d] }));
    dl((id === 'crit' ? 'critical-path' : 'baselines') + '_' + (s.pc || 'all') + '_' + stamp + '.csv', 'text/csv;charset=utf-8', csv(rows));
  }
  var st2 = document.createElement('style'); st2.textContent = '.hact{display:flex;gap:8px;flex-wrap:wrap;margin-inline-start:auto}.hact .xb,.vxc .xb{height:34px;padding:0 12px;border-radius:999px;border:1px solid var(--line2);background:var(--glass2);color:var(--ink);font:inherit;font-size:13px;cursor:pointer}'
    + '@media print{html[class*=vxprint] .rail,html[class*=vxprint] .top,html[class*=vxprint] .wkbar>*:not(h1),html[class*=vxprint] .bar,html[class*=vxprint] .hact{display:none!important}html.vxprint-crit .view:not(#v-crit),html.vxprint-base .view:not(#v-base){display:none!important}html[class*=vxprint] .view{opacity:1!important;transform:none!important}html[class*=vxprint] *{color:#000!important}}';
  document.head.appendChild(st2);

  var S = { crit: { pc: '', f: 'open' }, base: { pc: '', f: 'late' } };
  function pick(id, L, cur) { return '<select data-pc="' + id + '" aria-label="Project"><option value="">All projects</option>' + L.map(function (x) { return '<option value="' + esc(x.code) + '"' + (x.code === cur ? ' selected' : '') + '>' + esc(x.code + ' · ' + x.name) + '</option>' }).join('') + '</select>' }
  function seg(id, list, cur) { return '<div class="seg" role="group">' + list.map(function (x) { return '<button type="button" data-f="' + id + ':' + x[0] + '" aria-pressed="' + (x[0] === cur) + '">' + x[1] + '</button>' }).join('') + '</div>' }
  var ICON = { crit: 'M12 3 2 21h20L12 3zM12 10v5M12 18h.01', neg: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18', near: 'M3 17l5-6 4 3 5-8 4 5', worst: 'M12 8v5M12 17h.01', base: 'M4 6h16M4 12h10M4 18h6', ok: 'M20 6 9 17l-5-5' };
  function head(id, stats, bar, act) { var st = document.getElementById(id + 'Stats'), b = document.getElementById(id + 'Bar'), a = document.getElementById(id + 'Act');
    if (st) st.innerHTML = stats.map(function (k) { return '<div class="stat"><span class="ic"><svg viewBox="0 0 24 24"><path d="' + (ICON[k[3]] || ICON.ok) + '"/></svg></span><div><b class="fa" style="color:' + (k[2] || 'inherit') + '">' + k[1] + '</b><small>' + k[0] + '</small></div></div>' }).join('');
    if (b) b.innerHTML = bar; if (a) a.innerHTML = act || '' }
  function kp(list) { return '<div class="kp">' + list.map(function (k) { return '<div class="kc"><small>' + k[0] + '</small><b style="color:' + (k[2] || 'inherit') + '">' + k[1] + '</b></div>' }).join('') + '</div>' }

  function renderCrit() {
    var v = $('#v-crit .vxc'); if (!v) return; var L = projects(), s = S.crit, sel = L.filter(function (x) { return !s.pc || x.code === s.pc });
    if (!L.length) { v.innerHTML = '<div class="em">No schedules yet. Upload MS Project files in the Upload tab.</div>'; return }
    var rows = []; sel.forEach(function (x) { x.leaves.forEach(function (t) { rows.push({ t: t, x: x, sl: slack(t, x.own), g: sig(t, x.own) }) }) });
    var open = rows.filter(function (r) { return r.t.p < 100 }), neg = open.filter(function (r) { return r.sl != null && r.sl < 0 }), crit = open.filter(function (r) { return r.g[0] === 'crit' || r.g[0] === 'neg' }), near = open.filter(function (r) { return r.g[0] === 'near' }), worst = neg.reduce(function (m, r) { return Math.min(m, r.sl) }, 0);
    var f = s.f, list = f === 'neg' ? neg : f === 'near' ? near : f === 'all' ? rows : crit;
    list.sort(function (a, b) { return (a.sl == null ? 1e9 : a.sl) - (b.sl == null ? 1e9 : b.sl) || a.t.s - b.t.s });
    LAST.crit = list;
    var mx = list.slice(0, 150), t0 = Math.min.apply(null, mx.map(function (r) { return r.t.s }).concat([Date.now()])), t1 = Math.max.apply(null, mx.map(function (r) { return r.t.f }).concat([Date.now() + DAY])), W = t1 - t0 || 1;
    head('crit', [['Critical open', n0(crit.length), '#d92d20', 'crit'], ['Negative slack', n0(neg.length), neg.length ? '#b42318' : '', 'neg'], ['Near-critical (≤ ' + NEAR + ' d)', n0(near.length), '#b54708', 'near'], ['Worst slack', worst < 0 ? n0(-worst) + ' d late' : 'None late', worst < 0 ? '#b42318' : '#067647', 'worst']],
      seg('crit', [['open', 'Critical'], ['neg', 'Negative slack'], ['near', 'Near-critical'], ['all', 'All activities']], f) + '<div class="sp"></div>' + pick('crit', L, s.pc), expBtns('crit'));
    v.innerHTML = '<div class="tb"><table><thead><tr><th>Activity</th><th class="hm">Start</th><th class="hm">Finish</th><th>Progress</th><th class="hm">Span</th><th>Float</th></tr></thead><tbody>'
      + (mx.length ? mx.map(function (r) { var t = r.t, a = (t.s - t0) / W * 100, b = Math.max(1, (t.f - t.s) / W * 100); return '<tr><td class="nm"><b>' + esc(t.n) + '</b><small>' + esc(r.x.code + ' · ' + r.x.name) + (t.w ? ' · ' + esc(t.w) : '') + '</small></td><td class="hm">' + jd(t.s) + '</td><td class="hm">' + jd(t.f) + '</td><td>' + Math.round(t.p || 0) + '%</td><td class="hm"><div class="gb"><i class="c' + (r.g[0] === 'neg' ? ' late' : '') + '" style="inset-inline-start:' + a.toFixed(2) + '%;width:' + b.toFixed(2) + '%"></i></div></td><td><span class="pl ' + r.g[0] + '">' + r.g[1] + '</span></td></tr>' }).join('') : '<tr><td colspan="6" class="em">Nothing in this list.</td></tr>')
      + '</tbody></table></div><p class="nt">Float comes from each project\'s latest MS Project version' + (sel.some(function (x) { return x.own }) ? '; where the file includes predecessor links it is recalculated here with the critical-path engine' : '') + '. Showing ' + n0(mx.length) + ' of ' + n0(list.length) + '.</p>';
  }

  function renderBase() {
    var v = $('#v-base .vxc'); if (!v) return; var L = projects(), s = S.base, sel = L.filter(function (x) { return !s.pc || x.code === s.pc });
    if (!L.length) { v.innerHTML = '<div class="em">No schedules yet. Upload MS Project files in the Upload tab.</div>'; return }
    var rows = []; sel.forEach(function (x) { x.leaves.forEach(function (t) { var d = varDays(t); if (d != null) rows.push({ t: t, x: x, d: d }) }) });
    var late = rows.filter(function (r) { return r.d > 0 }), early = rows.filter(function (r) { return r.d < 0 }), avg = late.length ? late.reduce(function (m, r) { return m + r.d }, 0) / late.length : 0;
    var pv = sel.map(function (x) { var r = x.root; return { x: x, d: r && r.bf ? Math.round((r.f - r.bf) / DAY) : null } }).filter(function (y) { return y.d != null });
    var worstP = pv.reduce(function (m, y) { return y.d > m ? y.d : m }, 0);
    var list = s.f === 'early' ? early.sort(function (a, b) { return a.d - b.d }) : s.f === 'all' ? rows.sort(function (a, b) { return b.d - a.d }) : late.sort(function (a, b) { return b.d - a.d });
    LAST.base = list;
    var mx = list.slice(0, 150), t0 = Math.min.apply(null, mx.map(function (r) { return Math.min(r.t.s, r.t.bs || r.t.s) }).concat([Date.now()])), t1 = Math.max.apply(null, mx.map(function (r) { return Math.max(r.t.f, r.t.bf) }).concat([Date.now() + DAY])), W = t1 - t0 || 1;
    var pill = function (d) { return d > 0 ? '<span class="pl late">' + n0(d) + ' days late</span>' : d < 0 ? '<span class="pl early">' + n0(-d) + ' days early</span>' : '<span class="pl zero">On baseline</span>' };
    head('base', [['Finish vs baseline', worstP > 0 ? n0(worstP) + ' d late' : 'On or ahead', worstP > 0 ? '#b42318' : '#067647', 'worst'], ['Activities slipped', n0(late.length), '#b54708', 'near'], ['Average slip', n0(avg) + ' d', '', 'base'], ['Activities ahead', n0(early.length), '#067647', 'ok']],
      seg('base', [['late', 'Slipped'], ['early', 'Ahead'], ['all', 'All activities']], s.f) + '<div class="sp"></div>' + pick('base', L, s.pc), expBtns('base'));
    v.innerHTML = (pv.length > 1 ? '<div class="tb" style="margin-bottom:12px"><table><thead><tr><th>Project</th><th class="hm">Baseline finish</th><th class="hm">Current finish</th><th>Variance</th></tr></thead><tbody>' + pv.sort(function (a, b) { return b.d - a.d }).map(function (y) { return '<tr><td class="nm"><b>' + esc(y.x.code + ' · ' + y.x.name) + '</b></td><td class="hm">' + jd(y.x.root.bf) + '</td><td class="hm">' + jd(y.x.root.f) + '</td><td>' + pill(y.d) + '</td></tr>' }).join('') + '</tbody></table></div>' : '')
      + '<div class="tb"><table><thead><tr><th>Activity</th><th class="hm">Baseline finish</th><th class="hm">Current finish</th><th class="hm">Baseline (grey) vs current</th><th>Variance</th></tr></thead><tbody>'
      + (mx.length ? mx.map(function (r) { var t = r.t, bs = t.bs || t.s, a = (bs - t0) / W * 100, b = Math.max(1, (t.bf - bs) / W * 100), c = (t.s - t0) / W * 100, e = Math.max(1, (t.f - t.s) / W * 100); return '<tr><td class="nm"><b>' + esc(t.n) + '</b><small>' + esc(r.x.code + ' · ' + r.x.name) + (t.w ? ' · ' + esc(t.w) : '') + '</small></td><td class="hm">' + jd(t.bf) + '</td><td class="hm">' + jd(t.f) + '</td><td class="hm"><div class="gb"><i class="b" style="inset-inline-start:' + a.toFixed(2) + '%;width:' + b.toFixed(2) + '%"></i><i class="c' + (r.d > 0 ? ' late' : '') + '" style="inset-inline-start:' + c.toFixed(2) + '%;width:' + e.toFixed(2) + '%"></i></div></td><td>' + pill(r.d) + '</td></tr>' }).join('') : '<tr><td colspan="5" class="em">Nothing in this list.</td></tr>')
      + '</tbody></table></div><p class="nt">Baseline = Baseline 0 saved in MS Project. Showing ' + n0(mx.length) + ' of ' + n0(list.length) + '.</p>';
  }

  document.addEventListener('change', function (e) { var s = e.target.closest && e.target.closest('[data-pc]'); if (!s) return; S[s.dataset.pc].pc = s.value; (s.dataset.pc === 'crit' ? renderCrit : renderBase)() });
  document.addEventListener('click', function (e) { var x = e.target.closest && e.target.closest('[data-ex]'); if (x) { var k2 = x.dataset.ex.split(':'); doExport(k2[0], k2[1]); return } var b = e.target.closest && e.target.closest('#critBar [data-f],#baseBar [data-f]'); if (!b) return; var k = b.dataset.f.split(':'); S[k[0]].f = k[1]; (k[0] === 'crit' ? renderCrit : renderBase)() });
  function watch(id, fn) { var v = document.getElementById(id); if (!v) return; new MutationObserver(function () { if (v.classList.contains('active') && !v._r) { v._r = 1; setTimeout(fn, 30) } if (!v.classList.contains('active')) v._r = 0 }).observe(v, { attributes: true, attributeFilter: ['class'] }); if (v.classList.contains('active')) fn() }
  watch('v-crit', renderCrit); watch('v-base', renderBase);
  window.VXCPM = { mspXml: mspXml, cpm: cpm, renderCrit: renderCrit, renderBase: renderBase };
})();
