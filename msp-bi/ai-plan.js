/* VERTEX · AI Planner tab (VX-057).
   Four ready templates that re-plan a project from its latest MS Project version, deterministically (so the numbers are exact),
   then let the AI assistant explain and refine the result:
     1. Recover lost days before a milestone   2. Finish a milestone by a target date
     3. What-if: an activity slips N days        4. Look-ahead plan (next 2/4 weeks)
   Recovery is offered in several methods: proportional compression, critical-first crashing, longest-activities-first, fast-tracking.
   Remaining work = activities not complete that finish after the data date (the latest actual progress) and before the milestone finish. */
(function () {
  'use strict';
  var DAY = 864e5, $ = function (s, r) { return (r || document).querySelector(s) };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) };
  var fmt; function jd(t) { if (!t) return '—'; try { fmt = fmt || new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }); var p = {}; fmt.formatToParts(new Date(t)).forEach(function (x) { p[x.type] = x.value }); return p.year + '/' + p.month + '/' + p.day } catch (e) { return new Date(t).toISOString().slice(0, 10) } }
  var dd = function (a, b) { return Math.round((b - a) / DAY) };
  var TPL = [
    ['recover', 'Recover lost days before a milestone', 'Example: Farabi is 16 days behind; win them back before the end of the structure.'],
    ['target', 'Finish a milestone by a date', 'Pick a milestone and the date it must finish; the planner finds the days to recover.'],
    ['whatif', 'What-if: an activity slips', 'See how a slip of N days in one activity moves the milestone and the project finish.'],
    ['multi', 'Multi-milestone recovery plan', 'Example: Bolvar Mehr is 77 days behind; recover them across structure, masonry, door frames, plaster and foam concrete by the end of the rough works.'],
    ['ahead', 'Look-ahead plan', 'What must start and finish in the next 2 or 4 weeks, critical items first.']
  ];
  var METHODS = [
    ['prop', 'Proportional compression', 'Every remaining activity is shortened by the same percentage.'],
    ['crit', 'Critical first', 'Only critical / zero-float activities are crashed (max 40% each); the rest move with them.'],
    ['long', 'Longest activities first', 'The longest remaining activities are shortened first (max 35% each).'],
    ['fast', 'Fast-tracking (overlap)', 'Durations stay; later activities start earlier and overlap the work before them.']
  ];
  var S = { tpl: 'recover', pc: '', ms: '', days: 0, target: '', act: '', slip: 10, look: 14, res: null };

  function projects() { return window.VX_TASKS ? VX_TASKS() : [] }
  function proj() { var L = projects(); return L.filter(function (x) { return String(x.p.code) === String(S.pc) })[0] || L[0] }
  function leaves(P) { return P.tasks.filter(function (t) { return !t.sum && t.s && t.f }) }
  function milestones(P) { return P.tasks.filter(function (t) { return t.sum && t.w && t.w.split('.').length <= 3 && t.f }) }
  function under(P, m) { var w = String(m.w) + '.'; return leaves(P).filter(function (t) { return String(t.w || '').indexOf(w) === 0 }) }
  function dataDate(P) { var d = 0; leaves(P).forEach(function (t) { if (t.p > 0) { var x = t.p >= 100 ? t.f : t.s + (t.f - t.s) * t.p / 100; if (x > d) d = x } }); return Math.max(d || 0, 0) || Date.now() }
  function guessMs(P) { var M = milestones(P), r = /اسکلت|structur|frame|skeleton|سفت/i; return (M.filter(function (t) { return r.test(t.n) })[0] || M[0] || {}).w || '' }
  function baseDelay(m) { return m && m.bf ? Math.max(0, dd(m.bf, m.f)) : 0 }

  /* piecewise time-map: compress the given intervals (union) so that the total saving equals N; returns map(d) and the achieved saving */
  function mapper(T0, ivs, N, cap) {
    ivs = ivs.map(function (a) { return [Math.max(a[0], T0), a[1]] }).filter(function (a) { return a[1] > a[0] }).sort(function (a, b) { return a[0] - b[0] });
    var U = []; ivs.forEach(function (a) { var l = U[U.length - 1]; if (l && a[0] <= l[1]) l[1] = Math.max(l[1], a[1]); else U.push([a[0], a[1]]) });
    var len = U.reduce(function (s, a) { return s + (a[1] - a[0]) }, 0), want = N * DAY, k = len ? Math.min(cap, want / len) : 0, got = len * k;
    return { got: Math.round(got / DAY), k: k, f: function (d) { var cut = 0; for (var i = 0; i < U.length; i++) { var a = U[i]; if (d <= a[0]) break; cut += (Math.min(d, a[1]) - a[0]) * k } return d - cut } };
  }
  function plan(P, m, N, method) {
    var T0 = dataDate(P), L = under(P, m).filter(function (t) { return t.p < 100 && t.f > T0 }), F = m.f, rows, M, note = '';
    if (!L.length) return { err: 'No remaining activities under this milestone after the data date ' + jd(T0) + '.' };
    if (method === 'fast') {
      var cutAt = T0 + (F - T0) * 0.35, sh = N * DAY;
      rows = L.map(function (t) { var mv = t.s >= cutAt ? Math.min(sh, Math.max(0, t.s - T0)) : 0; return { t: t, ns: t.s - mv, nf: t.f - mv } });
      var nf = Math.max.apply(null, rows.map(function (r) { return r.nf })); M = { got: Math.max(0, dd(nf, F)) };
      note = 'Activities starting after ' + jd(cutAt) + ' move ' + N + ' days earlier and overlap the work before them. Check that crews, materials and the method statement allow the overlap.';
    } else {
      var ivs = method === 'prop' ? [[T0, F]] : method === 'crit' ? L.filter(function (t) { return t.crit || (t.sl != null && t.sl <= 0) }).map(function (t) { return [t.s, t.f] }) : L.slice().sort(function (a, b) { return (b.f - b.s) - (a.f - a.s) }).slice(0, Math.max(3, Math.ceil(L.length * .3))).map(function (t) { return [t.s, t.f] });
      if (!ivs.length) { ivs = [[T0, F]]; note = 'No critical activities were found in this window, so all remaining work was compressed instead. ' }
      M = mapper(T0, ivs, N, method === 'prop' ? 0.6 : method === 'crit' ? 0.4 : 0.35);
      rows = L.map(function (t) { return { t: t, ns: M.f(t.s), nf: M.f(t.f) } });
      note += method === 'prop' ? 'Every remaining activity is about ' + Math.round(M.k * 100) + '% shorter (more crews, longer shifts or overtime).' : method === 'crit' ? 'Critical activities in the window are about ' + Math.round(M.k * 100) + '% shorter; non-critical work follows the new dates.' : 'The longest remaining activities are about ' + Math.round(M.k * 100) + '% shorter.';
    }
    rows.forEach(function (r) { r.d0 = Math.max(0, dd(r.t.s, r.t.f)); r.d1 = Math.max(0, dd(r.ns, r.nf)); r.cut = r.d0 - r.d1; r.mv = dd(r.ns, r.t.s) });
    var nf2 = Math.max.apply(null, rows.map(function (r) { return r.nf }));
    return { T0: T0, rows: rows, got: Math.min(N, Math.max(0, dd(nf2, F))), want: N, F: F, NF: nf2, note: note, method: method };
  }

  /* ── styles ── */
  var css = '#v-aip .apw{display:grid;grid-template-columns:330px minmax(0,1fr);gap:12px}#v-aip .apc{padding:14px 16px;border-radius:18px;background:var(--glass2);border:1px solid var(--line)}#v-aip h3{margin:0 0 8px;font-size:14px}'
    + '#v-aip .tpl{display:grid;gap:8px}#v-aip .tpl button{all:unset;cursor:pointer;padding:10px 12px;border-radius:14px;border:1px solid var(--line);display:block}#v-aip .tpl button b{display:block;font-size:13px}#v-aip .tpl button small{opacity:.7;font-size:11.5px;line-height:1.5;display:block;margin-top:2px}#v-aip .tpl button[aria-pressed=true]{border-color:var(--brand,#2f78c4);background:color-mix(in srgb,var(--brand,#2f78c4) 10%,transparent)}'
    + '#v-aip label{display:block;font-size:12px;opacity:.75;margin:10px 0 4px}#v-aip select,#v-aip input{width:100%;box-sizing:border-box;height:36px;border-radius:12px;border:1px solid var(--line2);background:var(--glass2);color:var(--ink);padding:0 10px;font:inherit}'
    + '#v-aip .go{margin-top:12px;width:100%;height:40px;border-radius:999px;border:0;background:var(--ink);color:var(--bg1);font:600 14px inherit;cursor:pointer}#v-aip .mt{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}#v-aip .mt button{height:32px;padding:0 12px;border-radius:999px;border:1px solid var(--line2);background:var(--glass2);color:var(--ink);font:inherit;font-size:12.5px;cursor:pointer}#v-aip .mt button[aria-pressed=true]{background:var(--ink);color:var(--bg1);border-color:transparent}'
    + '#v-aip .sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:10px}#v-aip .sum div{padding:8px 12px;border-radius:14px;background:var(--glass);border:1px solid var(--line)}#v-aip .sum small{display:block;font-size:11px;opacity:.7}#v-aip .sum b{font-size:17px}#v-aip .sum .sfp{background:rgba(240,68,56,.07)}#v-aip .sum .sfp b{color:#b42318}'
    + '#v-aip table{width:100%;border-collapse:collapse;font-size:12.5px}#v-aip th{text-align:start;font-size:11.5px;opacity:.7;font-weight:600;padding:7px 8px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--t-surface,var(--bg1))}#v-aip td{padding:6px 8px;border-bottom:1px solid var(--line)}#v-aip tr.g{cursor:pointer}#v-aip td,#v-aip th{vertical-align:middle!important;background:transparent}#v-aip .tw thead th{position:sticky;top:0;z-index:3;background:var(--t-surface,var(--bg1,#fff))!important;box-shadow:0 1px 0 var(--line),0 6px 10px -8px rgba(0,0,0,.25)}html[data-theme=dark] #v-aip .tw thead th{background:var(--t-surface,#111)!important}#v-aip .at td:first-child{white-space:nowrap}#v-aip td.cu{background:rgba(255,255,255,.75)!important}#v-aip td.nw{color:#067647;font-weight:600;background:rgba(18,183,106,.08)!important}#v-aip td.fp{white-space:nowrap;color:#b42318;background:rgba(240,68,56,.07)!important}#v-aip .at tr>td:nth-child(4){color:var(--ink);background:rgba(255,255,255,.75)!important}#v-aip .at tr>td:nth-child(6){color:#067647;font-weight:600;background:rgba(18,183,106,.08)!important}#v-aip .at th:nth-child(3),#v-aip .mt2 th:nth-child(2){color:#b42318}#v-aip .at th:nth-child(6),#v-aip .mt2 th:nth-child(4){color:#067647}#v-aip tr.g>td{background:color-mix(in srgb,var(--brand,#2f78c4) 7%,transparent)}#v-aip tr.g.lv1>td{background:color-mix(in srgb,var(--brand,#2f78c4) 16%,transparent);font-weight:700}#v-aip tr.g.lv2>td{background:color-mix(in srgb,var(--brand,#2f78c4) 10%,transparent)}#v-aip tr.g.lv3>td{background:color-mix(in srgb,var(--brand,#2f78c4) 5%,transparent);font-weight:600}#v-aip td:nth-child(n+3),#v-aip th{white-space:nowrap}#v-aip td{font-size:12px}#v-aip .gt{all:unset;cursor:pointer;width:18px;display:inline-block;text-align:center;margin-inline-end:4px}#v-aip tr.g td{font-weight:600;background:color-mix(in srgb,var(--brand,#2f78c4) 7%,transparent)}#v-aip .tw{max-height:calc(100svh - 360px);overflow:auto;border-radius:14px;border:1px solid var(--line)}'
    + '#v-aip .pl{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:600}#v-aip .pl.g{background:#dcfae6;color:#067647}#v-aip .pl.r{background:#fee4e2;color:#b42318}#v-aip .pl.y{background:#fef0c7;color:#b54708}#v-aip .nt{font-size:12.5px;opacity:.85;line-height:1.7;margin:8px 0}#v-aip .acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}#v-aip .acts button{height:34px;padding:0 14px;border-radius:999px;border:1px solid var(--line2);background:var(--glass2);color:var(--ink);font:inherit;font-size:13px;cursor:pointer}#v-aip .em{padding:40px;text-align:center;opacity:.7}'
    + '@media(max-width:980px){#v-aip .apw{grid-template-columns:1fr}#v-aip .sum{grid-template-columns:repeat(2,minmax(0,1fr))}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function form() {
    var L = projects(); if (!L.length) return '<p class="em">No schedules yet. Upload MS Project files first.</p>';
    if (!S.pc) { var g = window.gsX && gsX(); S.pc = g ? String(g.uid) : String(L[0].p.code) }
    var x = proj(), P = x.P; if (!S.ms || !P.tasks.some(function (t) { return t.w === S.ms })) { S.ms = guessMs(P); var m0 = P.tasks.filter(function (t) { return t.w === S.ms })[0]; S.days = baseDelay(m0) || S.days || 10 }
    var M = milestones(P), m = P.tasks.filter(function (t) { return t.w === S.ms })[0];
    var h = '<div class="tpl" role="group" aria-label="Templates">' + TPL.map(function (t) { return '<button type="button" data-tpl="' + t[0] + '" aria-pressed="' + (S.tpl === t[0]) + '"><b>' + t[1] + '</b><small>' + t[2] + '</small></button>' }).join('') + '</div>'
      + '<label>Project</label><select data-ap="pc">' + L.map(function (y) { return '<option value="' + y.p.code + '"' + (String(y.p.code) === String(S.pc) ? ' selected' : '') + '>' + esc(y.p.code + ' · ' + (y.p.en || y.p.fa)) + '</option>' }).join('') + '</select>';
    if (S.tpl === 'multi') { var PH = P.tasks.filter(function (t) { return t.sum && t.w && t.w.split('.').length <= 2 && t.f }), KW = /اسکلت|دیوار|چهار ?چوب|گچ|فوم|structur|door frame|masonry|plaster|foam/i;
      if (!S.ph || S.phP !== S.pc) { S.ph = PH.filter(function (t) { return KW.test(t.n) && t.w.split('.').length === (t.w.split('.').length) }).filter(function (t) { var par = PH.filter(function (q) { return q.w === t.w.split('.')[0] })[0]; return !(t.w.indexOf('.') > 0 && par && KW.test(par.n) && /اسکلت|structur/i.test(par.n)) }).map(function (t) { return t.w }); S.phP = S.pc; var pxx = (window.PX || []).filter(function (y) { return String(y.uid) === String(S.pc) })[0]; S.mdays = S.mdays || 0 }
      var last = P.tasks.filter(function (t) { return S.ph.indexOf(t.w) >= 0 }).sort(function (a, b) { return b.f - a.f })[0];
      if (!S.mdays) S.mdays = Math.max(1, last && last.bf ? dd(last.bf, last.f) : 30);
      h += '<label>Days to recover in total</label><input type="number" min="1" max="600" data-ap="mdays" value="' + S.mdays + '">'
        + '<label>Phases to recover (milestones)</label><div style="max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:6px 8px">' + PH.map(function (t) { var on = S.ph.indexOf(t.w) >= 0, sub = t.w.indexOf('.') > 0; return '<label style="display:flex;gap:6px;align-items:center;margin:3px 0;opacity:1;font-size:12.5px;padding-inline-start:' + (sub ? 16 : 0) + 'px"><input type="checkbox" data-ph="' + esc(t.w) + '"' + (on ? ' checked' : '') + ' style="width:auto;height:auto"> ' + esc(t.w + ' · ' + t.n) + ' <small style="opacity:.6">' + jd(t.f) + '</small></label>' }).join('') + '</div>';
      return h + '<button type="button" class="go" data-go>Plan it</button>' }
    if (S.tpl !== 'ahead') h += '<label>Milestone (WBS)</label><select data-ap="ms">' + M.map(function (t) { return '<option value="' + esc(t.w) + '"' + (t.w === S.ms ? ' selected' : '') + '>' + esc(t.w + ' · ' + t.n) + ' — ' + jd(t.f) + '</option>' }).join('') + '</select>'
      + (m ? '<p class="nt">Current finish ' + jd(m.f) + (m.bf ? ' · baseline ' + jd(m.bf) + ' · <b>' + baseDelay(m) + ' days</b> behind baseline' : ' · no baseline') + ' · data date ' + jd(dataDate(P)) + '</p>' : '');
    if (S.tpl === 'recover') h += '<label>Days to recover</label><input type="number" min="1" max="400" data-ap="days" value="' + (S.days || 1) + '">';
    if (S.tpl === 'target') h += '<label>Target finish date</label><input type="date" data-ap="target" value="' + (S.target || (m && m.bf ? new Date(m.bf).toISOString().slice(0, 10) : '')) + '">';
    if (S.tpl === 'whatif') { var Lv = m ? under(P, m).filter(function (t) { return t.p < 100 }) : []; if (!S.act && Lv[0]) S.act = Lv[0].w; h += '<label>Activity that slips</label><select data-ap="act">' + Lv.slice(0, 400).map(function (t) { return '<option value="' + esc(t.w) + '"' + (t.w === S.act ? ' selected' : '') + '>' + esc((t.w || '') + ' · ' + t.n) + '</option>' }).join('') + '</select><label>Slip (days)</label><input type="number" min="1" max="400" data-ap="slip" value="' + S.slip + '">' }
    if (S.tpl === 'ahead') h += '<label>Window</label><select data-ap="look"><option value="14"' + (S.look == 14 ? ' selected' : '') + '>Next 2 weeks</option><option value="28"' + (S.look == 28 ? ' selected' : '') + '>Next 4 weeks</option></select>';
    return h + '<button type="button" class="go" data-go>Plan it</button>';
  }

  function table(rows, cols) { return '<div class="tw"><table class="at"><thead><tr>' + cols.map(function (c) { return '<th>' + c[0] + '</th>' }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' }
  function wcmp(a, b) { var x = String(a).split('.'), y = String(b).split('.'); for (var i = 0; i < Math.max(x.length, y.length); i++) { var p = +x[i] || 0, q = +y[i] || 0; if (x[i] == null) return -1; if (y[i] == null) return 1; if (p !== q) return p - q } return 0 }
  function grouped(P, R, cells) { /* full WBS tree: level 1 › 2 › 3 … headers with rolled-up dates; every level folds */
    S.col = S.col || {}; R = R.slice().sort(function (a, b) { return wcmp(a.t.w || '', b.t.w || '') });
    var byW = {}; P.tasks.forEach(function (t) { if (t.w) byW[t.w] = t });
    var anc = function (w) { var p = String(w).split('.'), o = []; for (var i = 1; i < p.length; i++) o.push(p.slice(0, i).join('.')); return o };
    var hid = function (A) { return A.some(function (a) { return S.col[a] }) }, done = {}, out = [];
    var agg = function (w) { var L = R.filter(function (r) { return String(r.t.w || '').indexOf(w + '.') === 0 }), mn = function (f) { var v = L.map(f).filter(Boolean); return v.length ? Math.min.apply(null, v) : 0 }, mx = function (f) { var v = L.map(f).filter(Boolean); return v.length ? Math.max.apply(null, v) : 0 };
      return { n: L.length, s0: mn(function (r) { return r.t.s }), f0: mx(function (r) { return r.t.f }), bs: mn(function (r) { return r.t.bs }), bf: mx(function (r) { return r.t.bf }), s1: L[0] && L[0].ns != null ? mn(function (r) { return r.ns }) : null, f1: L[0] && L[0].ns != null ? mx(function (r) { return r.nf }) : null } };
    R.forEach(function (r) { var A = anc(r.t.w || '');
      A.forEach(function (w, k) { if (done[w]) return; done[w] = 1; var g = byW[w], a = agg(w), up = A.slice(0, k), c = !!S.col[w], pad = 'padding-inline-start:' + (k * 14) + 'px', gain = a.f1 ? dd(a.f1, a.f0) : 0;
        var tog = '<button type="button" class="gt" aria-expanded="' + !c + '" aria-label="' + (c ? 'Expand' : 'Collapse') + '">' + (c ? '▸' : '▾') + '</button>';
        var head = '<tr class="g lv' + Math.min(k + 1, 4) + '" data-gp="' + esc(w) + '" data-anc="' + esc(up.join(' ')) + '"' + (hid(up) ? ' hidden' : '') + '><td style="' + pad + '">' + tog + esc(w) + '</td><td>' + esc(g ? g.n : '') + ' <small style="opacity:.6"><bdi>(' + a.n + ')</bdi></small></td>';
        out.push(a.s1 != null ? head + '<td class="fp">' + (a.bs ? jd(a.bs) + ' → ' + jd(a.bf) : '—') + '</td><td>' + jd(a.s0) + ' → ' + jd(a.f0) + '</td><td>' + dd(a.s0, a.f0) + ' d</td><td>' + jd(a.s1) + ' → ' + jd(a.f1) + '</td><td>' + dd(a.s1, a.f1) + ' d</td><td>' + (gain > 0 ? '<span class="pl g">finishes ' + gain + ' d earlier</span>' : '') + '</td></tr>'
          : head + '<td colspan="4">' + jd(a.s0) + ' → ' + jd(a.f0) + ' · ' + dd(a.s0, a.f0) + ' d</td></tr>') });
      out.push(cells(r).replace('<tr', '<tr data-anc="' + esc(A.join(' ')) + '"' + (hid(A) ? ' hidden' : '')).replace('<td>', '<td style="padding-inline-start:' + (A.length * 14 + 22) + 'px">')) });
    return out }
  function vis() { [].forEach.call(document.querySelectorAll('#v-aip .at tr[data-anc]'), function (r) { var A = (r.dataset.anc || '').split(' ').filter(Boolean); r.hidden = A.some(function (a) { return S.col[a] }) });
    [].forEach.call(document.querySelectorAll('#v-aip .at tr.g[data-gp]'), function (g) { var t = g.querySelector('.gt'), c = !!S.col[g.dataset.gp]; if (t) { t.textContent = c ? '▸' : '▾'; t.setAttribute('aria-expanded', String(!c)); t.setAttribute('aria-label', c ? 'Expand' : 'Collapse') } }) }
  function result() {
    var x = proj(); if (!x) return ''; var P = x.P, m = P.tasks.filter(function (t) { return t.w === S.ms })[0];
    if (S.tpl === 'ahead') {
      var T0 = Date.now(), T1 = T0 + S.look * DAY, R = leaves(P).filter(function (t) { return t.p < 100 && t.s <= T1 && t.f >= T0 }).sort(function (a, b) { return (b.crit ? 1 : 0) - (a.crit ? 1 : 0) || a.s - b.s }).map(function (t) { return { t: t } });
      S.res = { kind: 'ahead', rows: R, P: P, x: x };
      return '<div class="sum"><div><small>Activities in window</small><b>' + R.length + '</b></div><div><small>Critical</small><b style="color:#b42318">' + R.filter(function (r) { return r.t.crit }).length + '</b></div><div><small>Starting</small><b>' + R.filter(function (r) { return r.t.s >= T0 }).length + '</b></div><div><small>Finishing</small><b>' + R.filter(function (r) { return r.t.f <= T1 }).length + '</b></div></div>'
        + table(grouped(P, R, function (r) { var t = r.t; return '<tr><td>' + esc(t.w || '') + '</td><td>' + esc(t.n) + '</td><td>' + jd(t.s) + '</td><td>' + jd(t.f) + '</td><td>' + Math.round(t.p || 0) + '%</td><td>' + (t.crit ? '<span class="pl r">Critical</span>' : t.sl != null ? '<span class="pl g">' + Math.round(t.sl) + ' d float</span>' : '') + '</td></tr>' }), [['WBS'], ['Activity'], ['Start'], ['Finish'], ['Progress'], ['Float']]) + acts();
    }
    if (S.tpl === 'multi') return multi(P, x);
    if (!m) return '<p class="em">Choose a milestone.</p>';
    if (S.tpl === 'whatif') {
      var a = P.tasks.filter(function (t) { return t.w === S.act })[0]; if (!a) return '<p class="em">Choose an activity.</p>';
      var N = +S.slip || 0, crit = a.crit || (a.sl != null && a.sl <= 0), fl = a.sl != null ? Math.round(a.sl) : 0, eff = crit ? N : Math.max(0, N - fl), after = under(P, m).filter(function (t) { return t.s >= a.f && t.p < 100 });
      S.res = { kind: 'whatif', P: P, x: x, a: a, N: N, eff: eff };
      return '<div class="sum"><div><small>Slip</small><b>' + N + ' d</b></div><div><small>Float of the activity</small><b>' + (crit ? '0 (critical)' : fl + ' d') + '</b></div><div><small>Milestone moves</small><b style="color:' + (eff ? '#b42318' : '#067647') + '">' + eff + ' d</b></div><div><small>Milestone finish · new</small><b>' + jd(m.f + eff * DAY) + '</b></div></div>'
        + '<p class="nt">' + (eff ? 'Because the activity has ' + (crit ? 'no float' : 'only ' + fl + ' days of float') + ', ' + after.length + ' later activities under this milestone move ' + eff + ' days, and the milestone finishes ' + eff + ' days later.' : 'The activity has enough float (' + fl + ' days) to absorb the slip; the milestone does not move.') + '</p>'
        + table(grouped(P, after.slice(0, 300).map(function (t) { return { t: t } }), function (r) { var t = r.t; return '<tr><td>' + esc(t.w || '') + '</td><td>' + esc(t.n) + '</td><td>' + jd(t.s) + '</td><td>' + jd(t.s + eff * DAY) + '</td><td>' + jd(t.f + eff * DAY) + '</td><td>' + (eff ? '<span class="pl r">+' + eff + ' d</span>' : '<span class="pl g">No change</span>') + '</td></tr>' }), [['WBS'], ['Activity'], ['Start now'], ['New start'], ['New finish'], ['Change']]) + acts();
    }
    var Nd = S.tpl === 'target' ? Math.max(0, dd(new Date(S.target || m.bf || m.f).getTime(), m.f)) : +S.days || 0;
    if (!Nd) return '<p class="em">' + (S.tpl === 'target' ? 'The milestone already finishes on or before the target date.' : 'Enter the days to recover.') + '</p>';
    var r = plan(P, m, Nd, S.method || 'prop'); if (r.err) return '<p class="em">' + esc(r.err) + '</p>';
    S.res = { kind: 'plan', P: P, x: x, m: m, r: r };
    var ok = r.got >= r.want;
    return '<div class="mt" role="group" aria-label="Method">' + METHODS.map(function (k) { return '<button type="button" data-method="' + k[0] + '" title="' + esc(k[2]) + '" aria-pressed="' + ((S.method || 'prop') === k[0]) + '">' + k[1] + '</button>' }).join('') + '</div>'
      + '<div class="sum"><div><small>Days to recover</small><b>' + r.want + '</b></div><div><small>Recovered</small><b style="color:' + (ok ? '#067647' : '#b54708') + '">' + r.got + '</b></div><div class="sfp"><small>Milestone finish · first plan</small><b>' + jd(m.bf) + '</b></div><div><small>Milestone finish · current</small><b>' + jd(r.F) + '</b></div><div><small>Milestone finish · new</small><b>' + jd(r.NF) + '</b></div></div>'
      + '<p class="nt">' + esc(r.note) + (ok ? '' : ' <b>Only ' + r.got + ' of ' + r.want + ' days can be recovered this way</b>; try another method or combine two.') + ' Window: data date ' + jd(r.T0) + ' → ' + jd(r.F) + ', ' + r.rows.length + ' remaining activities.</p>'
      + table(grouped(P, r.rows.sort(function (a, b) { return a.t.s - b.t.s }), function (q) { var t = q.t; return '<tr><td>' + esc(t.w || '') + '</td><td>' + esc(t.n) + (t.crit ? ' <span class="pl r">C</span>' : '') + '</td><td class="fp">' + (t.bs && t.bf ? jd(t.bs) + ' → ' + jd(t.bf) : '—') + '</td><td>' + jd(t.s) + ' → ' + jd(t.f) + '</td><td>' + q.d0 + ' d</td><td>' + jd(q.ns) + ' → ' + jd(q.nf) + '</td><td>' + q.d1 + ' d</td><td>' + (q.cut > 0 ? '<span class="pl g">−' + q.cut + ' d</span>' : '') + (q.mv > 0 ? ' <span class="pl y">' + q.mv + ' d earlier</span>' : '') + '</td></tr>' }),
        [['WBS'], ['Activity'], ['First plan'], ['Current'], ['Dur.'], ['New'], ['New dur.'], ['Change']]) + acts();
  }
  function multi(P, x) {
    var PH = P.tasks.filter(function (t) { return (S.ph || []).indexOf(t.w) >= 0 }).sort(function (a, b) { return a.f - b.f }); if (!PH.length) return '<p class="em">Tick at least one phase.</p>';
    var T0 = dataDate(P), N = +S.mdays || 0, all = [], seen = {};
    PH.forEach(function (m) { under(P, m).forEach(function (t) { if (t.p < 100 && t.f > T0 && !seen[t.w]) { seen[t.w] = 1; all.push(t) } }) });
    if (!all.length) return '<p class="em">No remaining activities in these phases after the data date ' + jd(T0) + '.</p>';
    var M = mapper(T0, all.map(function (t) { return [t.s, t.f] }), N, 0.4), END = Math.max.apply(null, PH.map(function (m) { return m.f })), got = Math.max(0, dd(M.f(END), END));
    var rows = all.map(function (t) { var ns = M.f(t.s), nf = M.f(t.f), r = { t: t, ns: ns, nf: nf }; r.d0 = Math.max(0, dd(t.s, t.f)); r.d1 = Math.max(0, dd(ns, nf)); r.cut = r.d0 - r.d1; r.mv = dd(ns, t.s); return r });
    var TIP = [[/اسکلت|ستون|سقف|دال|فونداسیون|structur|column|slab/i, 'add a second formwork set and a rebar crew, pour on a fixed cycle, use early-strength concrete where curing allows'], [/دیوار|masonry|wall|بلوک|آجر/i, 'run two masonry crews on alternate floors, keep blocks staged per floor a week ahead'], [/چهار ?چوب|فریم|frame|door/i, 'install frames right behind the masonry crew, floor by floor, with frames delivered in advance'], [/گچ|خاک|plaster/i, 'start plaster on each floor as soon as masonry and duct/chasing finish there; add a night or second shift'], [/فوم|foam/i, 'pour foam concrete floor by floor after services in the floor are signed off; book the pump in blocks']];
    var tip = function (n) { for (var i = 0; i < TIP.length; i++)if (TIP[i][0].test(n)) return TIP[i][1]; return 'add crews or extend shifts on the longest open activities' };
    var ph = PH.map(function (m) { var L = rows.filter(function (r) { return String(r.t.w).indexOf(m.w + '.') === 0 }), nf = M.f(m.f), sv = dd(nf, m.f), d0 = L.reduce(function (a, r) { return a + r.d0 }, 0), d1 = L.reduce(function (a, r) { return a + r.d1 }, 0); return { m: m, L: L, nf: nf, sv: sv, pct: d0 ? Math.round((d0 - d1) / d0 * 100) : 0, base: m.bf ? dd(m.bf, m.f) : null } });
    S.res = { kind: 'multi', P: P, x: x, ph: ph, rows: rows, N: N, got: got, T0: T0 };
    var ok = got >= N;
    return '<div class="sum"><div><small>Days to recover</small><b>' + N + '</b></div><div><small>Recovered by the last milestone</small><b style="color:' + (ok ? '#067647' : '#b54708') + '">' + got + '</b></div><div class="sfp"><small>Last milestone · first plan</small><b>' + jd(Math.max.apply(null, PH.map(function (m) { return m.bf || 0 })) || 0) + '</b></div><div><small>Last milestone · current</small><b>' + jd(END) + '</b></div><div><small>Last milestone · new</small><b>' + jd(M.f(END)) + '</b></div></div>'
      + '<p class="nt">Remaining work in the ticked phases is about <b>' + Math.round(M.k * 100) + '% shorter</b> from the data date ' + jd(T0) + '. Each milestone below shows how much of the ' + N + ' days it wins back.' + (ok ? '' : ' <b>Only ' + got + ' of ' + N + ' days fit in these phases at a maximum of 40% compression</b>; tick more phases (for example services) or accept part of the delay.') + '</p>'
      + '<div class="tw" style="max-height:none;margin-bottom:10px"><table class="mt2"><thead><tr><th>Milestone</th><th>First plan finish</th><th>Current finish</th><th>New finish</th><th>Days recovered</th><th>Work shorter by</th><th>How</th></tr></thead><tbody>'
      + ph.map(function (q) { return '<tr><td><b>' + esc(q.m.w + ' · ' + q.m.n) + '</b> <small style="opacity:.6">(' + q.L.length + ')</small></td><td class="fp">' + jd(q.m.bf) + (q.base != null ? ' <small>(' + (q.base > 0 ? '+' + q.base : q.base) + ' d)</small>' : '') + '</td><td class="cu">' + jd(q.m.f) + '</td><td class="nw">' + jd(q.nf) + '</td><td>' + (q.sv > 0 ? '<span class="pl g">' + q.sv + ' d</span>' : '—') + '</td><td>' + q.pct + '%</td><td style="white-space:normal;font-size:11.5px;min-width:220px">' + esc(tip(q.m.n)) + '</td></tr>' }).join('') + '</tbody></table></div>'
      + table(grouped(P, rows.sort(function (a, b) { return a.t.s - b.t.s }), function (q) { var t = q.t; return '<tr><td>' + esc(t.w || '') + '</td><td>' + esc(t.n) + (t.crit ? ' <span class="pl r">C</span>' : '') + '</td><td class="fp">' + (t.bs && t.bf ? jd(t.bs) + ' → ' + jd(t.bf) : '—') + '</td><td>' + jd(t.s) + ' → ' + jd(t.f) + '</td><td>' + q.d0 + ' d</td><td>' + jd(q.ns) + ' → ' + jd(q.nf) + '</td><td>' + q.d1 + ' d</td><td>' + (q.cut > 0 ? '<span class="pl g">−' + q.cut + ' d</span>' : '') + (q.mv > 0 ? ' <span class="pl y">' + q.mv + ' d earlier</span>' : '') + '</td></tr>' }),
        [['WBS'], ['Activity'], ['First plan'], ['Current'], ['Dur.'], ['New'], ['New dur.'], ['Change']]) + acts();
  }
  function acts() { return '<div class="acts"><button type="button" data-save style="background:var(--ink);color:var(--bg1);border-color:transparent">Save plan to Project Control</button><button type="button" data-colall="1">Level 1</button><button type="button" data-colall="2">Level 2</button><button type="button" data-colall="3">Level 3</button><button type="button" data-colall="0">Expand all</button><button type="button" data-ai>Ask AI to explain and refine</button><button type="button" data-csv>Export Excel</button></div>' }

  function render() {
    var v = $('#v-aip .apx'); if (!v) return; var L = projects();
    var st = document.getElementById('aipStats'); if (st) st.innerHTML = [['M3 17l5-6 4 3 5-8 4 5', TPL.length, 'Templates'], ['M4 6h16M4 12h10M4 18h6', METHODS.length, 'Recovery methods'], ['M20 6 9 17l-5-5', L.length, 'Projects']].map(function (c) { return '<div class="stat"><span class="ic"><svg viewBox="0 0 24 24"><path d="' + c[0] + '"/></svg></span><div><b class="fa">' + c[1] + '</b><small>' + c[2] + '</small></div></div>' }).join('');
    v.innerHTML = '<div class="apw"><div class="apc">' + form() + '</div><div class="apc" id="apOut">' + (S.ran ? result() : '<p class="em">Choose a template on the left and press <b>Plan it</b>.</p>') + '</div></div>';
  }
  function csv() { var R = S.res; if (!R) return; var rows = [];
    if (R.kind === 'plan') { rows.push(['WBS', 'Activity', 'Baseline start', 'Baseline finish', 'Updated start', 'Updated finish', 'Duration', 'Recovery start', 'Recovery finish', 'Recovery duration', 'Days cut', 'Moved earlier']); R.r.rows.forEach(function (q) { rows.push([q.t.w, q.t.n, jd(q.t.bs), jd(q.t.bf), jd(q.t.s), jd(q.t.f), q.d0, jd(q.ns), jd(q.nf), q.d1, q.cut, q.mv]) }) }
    else if (R.kind === 'multi') { rows.push(['Milestone', 'Baseline finish', 'Updated finish', 'Recovery finish', 'Days recovered', 'Work shorter %']); R.ph.forEach(function (q) { rows.push([q.m.w + ' ' + q.m.n, jd(q.m.bf), jd(q.m.f), jd(q.nf), q.sv, q.pct]) }); rows.push([]); rows.push(['WBS', 'Activity', 'Baseline start', 'Baseline finish', 'Updated start', 'Updated finish', 'Duration', 'Recovery start', 'Recovery finish', 'Recovery duration', 'Days cut', 'Moved earlier']); R.rows.forEach(function (q) { rows.push([q.t.w, q.t.n, jd(q.t.bs), jd(q.t.bf), jd(q.t.s), jd(q.t.f), q.d0, jd(q.ns), jd(q.nf), q.d1, q.cut, q.mv]) }) }
    else if (R.kind === 'ahead') { rows.push(['WBS', 'Activity', 'Start', 'Finish', 'Progress', 'Critical']); R.rows.forEach(function (q) { rows.push([q.t.w, q.t.n, jd(q.t.s), jd(q.t.f), q.t.p, q.t.crit ? 'yes' : '']) }) }
    else { rows.push(['Activity', 'Slip', 'Milestone moves']); rows.push([R.a.n, R.N, R.eff]) }
    var t = '﻿' + rows.map(function (r) { return r.map(function (c) { c = c == null ? '' : String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c }).join(',') }).join('\r\n'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = 'ai-plan_' + S.tpl + '_' + new Date().toISOString().slice(0, 10) + '.csv'; a.click() }
  function askAI() { var R = S.res; if (!R || !window.VXAI) return; var x = R.x, q;
    if (R.kind === 'plan') { var top = R.r.rows.filter(function (q) { return q.cut > 0 || q.mv > 0 }).sort(function (a, b) { return (b.cut + b.mv) - (a.cut + a.mv) }).slice(0, 40).map(function (q) { return (q.t.w || '') + ' ' + q.t.n + ': ' + q.d0 + '→' + q.d1 + ' d, ' + jd(q.ns) + '→' + jd(q.nf) }).join('\n');
      q = 'Recovery plan for project ' + x.p.code + ' ' + (x.p.en || x.p.fa) + ': recover ' + R.r.want + ' days before milestone "' + R.m.n + '" (now ' + jd(R.r.F) + '). Method: ' + METHODS.filter(function (k) { return k[0] === R.r.method })[0][1] + '. Recovered ' + R.r.got + ' days, new finish ' + jd(R.r.NF) + '.\nMain changes:\n' + top + '\nExplain this plan, check it is realistic (crews, overtime, materials, curing times, sequence), propose a better mix of methods if needed, and give a short action list for the site team.' }
    else if (R.kind === 'multi') q = 'Multi-milestone recovery for ' + x.p.code + ' ' + (x.p.en || x.p.fa) + ': ' + R.N + ' days behind. Data date ' + jd(R.T0) + '. Plan by milestone:\n' + R.ph.map(function (q) { return q.m.w + ' ' + q.m.n + ': baseline ' + jd(q.m.bf) + ', updated ' + jd(q.m.f) + ', recovery ' + jd(q.nf) + ', recovers ' + q.sv + ' d, work ' + q.pct + '% shorter, ' + q.L.length + ' activities' }).join('\n') + '\nTotal recovered: ' + R.got + ' of ' + R.N + ' days.\nCheck this plan phase by phase (structure, masonry, door frames, plaster, foam concrete): crews, shifts, materials, curing, handover between trades and floors. Propose how to split the ' + R.N + ' days between the milestones, the crew/shift changes per phase, the main risks, and a short weekly action list.';
    else if (R.kind === 'whatif') q = 'What-if for ' + x.p.code + ': activity "' + R.a.n + '" slips ' + R.N + ' days; the milestone moves ' + R.eff + ' days. Explain the impact and how to absorb it.';
    else q = 'Look-ahead for ' + x.p.code + ' ' + (x.p.en || x.p.fa) + ' (next ' + S.look + ' days): ' + R.rows.slice(0, 40).map(function (r) { return r.t.n + (r.t.crit ? ' [critical]' : '') }).join('; ') + '. Turn this into a weekly site plan with priorities and risks.';
    try { VXAI.open(); VXAI.send(q) } catch (e) { } }

  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#v-aip')) return;
    var gr = e.target.closest('.at tr.g[data-gp]'); if (gr) { var k = gr.dataset.gp; S.col = S.col || {}; S.col[k] = !S.col[k]; vis(); return }
    var b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('gt') || (!b.dataset.tpl && false)) { }
    if (b.dataset.tpl) { S.tpl = b.dataset.tpl; S.ran = false; render(); return }
    if (b.hasAttribute('data-go')) { S.ran = true; render(); return }
    if (b.dataset.method) { S.method = b.dataset.method; var o = $('#apOut'); if (o) o.innerHTML = result(); return }
    if (b.dataset.colall != null) { var on = b.dataset.colall, lv = on === '1' ? 1 : on === '2' ? 2 : on === '3' ? 3 : 0; S.col = {}; [].forEach.call(document.querySelectorAll('#v-aip .at tr.g[data-gp]'), function (g) { var d = g.dataset.gp.split('.').length; if (lv && d >= lv) S.col[g.dataset.gp] = true }); vis(); return }
    if (b.hasAttribute('data-save')) return savePlan(b);
    if (b.hasAttribute('data-csv')) return csv();
    if (b.hasAttribute('data-ai')) return askAI();
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (t.closest && t.closest('#v-aip') && t.dataset.ph) { S.ph = S.ph || []; var i = S.ph.indexOf(t.dataset.ph); if (t.checked && i < 0) S.ph.push(t.dataset.ph); if (!t.checked && i >= 0) S.ph.splice(i, 1); if (S.ran) { var o = $('#apOut'); if (o) o.innerHTML = result() } return }
    if (!t.closest || !t.closest('#v-aip') || !t.dataset.ap) return; var k = t.dataset.ap;
    S[k] = t.type === 'number' ? +t.value : t.value; if (k === 'pc') { S.ms = ''; S.act = ''; S.ph = null; S.mdays = 0 } if (k === 'ms') { S.act = ''; var x = proj(), m = x && x.P.tasks.filter(function (q) { return q.w === S.ms })[0]; S.days = baseDelay(m) || S.days }
    render();
  });
  var v0 = document.getElementById('v-aip'); if (v0) new MutationObserver(function () { if (v0.classList.contains('active') && !v0._r) { v0._r = 1; render() } if (!v0.classList.contains('active')) v0._r = 0 }).observe(v0, { attributes: true, attributeFilter: ['class'] });
  /* ── saved plans (cloud doc msp-aiplans, per project) shown in Project Control › AI plans ── */
  var SV = { plans: {}, t: 0 }; (function () { try { var c = JSON.parse(localStorage.getItem('vxAiPlans') || 'null'); if (c) SV = c } catch (e) { } if (window.VX_CLOUD) Promise.resolve(VX_CLOUD.ready).then(function () { return VX_CLOUD.getDoc('msp-aiplans') }).then(function (d) { if (d && d.plans && (d.t || 0) >= (SV.t || 0)) { SV = d; try { localStorage.setItem('vxAiPlans', JSON.stringify(SV)) } catch (e) { } } }).catch(function () { }) })();
  function persist() { SV.t = Date.now(); try { localStorage.setItem('vxAiPlans', JSON.stringify(SV)) } catch (e) { } if (!window.VX_CLOUD) return Promise.resolve(); return VX_CLOUD.getDoc('msp-aiplans').then(function (d) { var t = d && d.t || 0; if (d && d.plans) Object.keys(d.plans).forEach(function (c) { var mine = SV.plans[c] || [], ids = mine.map(function (p) { return p.id }); (d.plans[c] || []).forEach(function (p) { if (ids.indexOf(p.id) < 0 && !(SV.del || {})[p.id]) mine.push(p) }); SV.plans[c] = mine }); return VX_CLOUD.putDoc('msp-aiplans', SV, t || undefined) }) }
  function snapshot() { var R = S.res; if (!R) return null; var x = R.x, base = { id: 'p' + Date.now().toString(36), at: Date.now(), code: String(x.p.code), proj: x.p.en || x.p.fa, tpl: S.tpl, by: (window.VXUSER && VXUSER.name) || '' };
    var row = function (q) { return [q.t.w || '', q.t.n, q.t.bs || 0, q.t.bf || 0, q.t.s, q.t.f, q.ns || 0, q.nf || 0, q.cut || 0, q.mv || 0, q.t.crit ? 1 : 0] };
    if (R.kind === 'plan') return Object.assign(base, { title: 'Recover ' + R.r.want + ' d before ' + R.m.n, method: R.r.method, want: R.r.want, got: R.r.got, ms: [[R.m.w + ' ' + R.m.n, R.m.bf || 0, R.r.F, R.r.NF, R.r.got]], rows: R.r.rows.map(row), note: R.r.note });
    if (R.kind === 'multi') return Object.assign(base, { title: 'Recover ' + R.N + ' d across ' + R.ph.length + ' milestones', method: 'multi', want: R.N, got: R.got, ms: R.ph.map(function (q) { return [q.m.w + ' ' + q.m.n, q.m.bf || 0, q.m.f, q.nf, q.sv] }), rows: R.rows.map(row) });
    if (R.kind === 'ahead') return Object.assign(base, { title: 'Look-ahead ' + S.look + ' days', rows: R.rows.map(row), ms: [] });
    return Object.assign(base, { title: 'What-if: ' + R.a.n + ' slips ' + R.N + ' d', ms: [], rows: [], note: 'Milestone moves ' + R.eff + ' days.' }) }
  function savePlan(b) { var p = snapshot(); if (!p) return; var nm = prompt('Name for this plan', p.title); if (nm === null) return; p.title = nm || p.title; (SV.plans[p.code] = SV.plans[p.code] || []).unshift(p); b.disabled = true; b.textContent = 'Saving…';
    persist().then(function () { b.textContent = 'Saved ✓ — see Project Control › AI plans' }).catch(function () { b.textContent = 'Saved on this device (online save failed)' }).then(function () { b.disabled = false }) }
  var MN = { prop: 'Proportional compression', crit: 'Critical first', long: 'Longest activities first', fast: 'Fast-tracking', multi: 'Multi-milestone' };
  var LASTSEL = null;
  function saved(sel) { LASTSEL = sel; var codes = sel ? [String(sel.uid)] : Object.keys(SV.plans), L = []; codes.forEach(function (c) { (SV.plans[c] || []).forEach(function (p) { L.push(p) }) }); L.sort(function (a, b) { return b.at - a.at });
    var h = '<div class="card" id="aipSaved"><h2>AI plans' + (sel ? ' — ' + esc(sel.n) : '') + '</h2>';
    if (!L.length) return h + '<p class="mut">No saved plans' + (sel ? ' for this project' : '') + ' yet. Make one in the <b>AI Planner</b> tab and press <b>Save plan to Project Control</b>.</p></div>';
    return h + L.map(function (p) { var open = SV.open === p.id; return '<div style="border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin:10px 0;background:var(--glass2)"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><b style="font-size:14px">' + esc(p.title) + '</b><span class="pl g" style="padding:2px 8px;border-radius:999px;background:#dcfae6;color:#067647;font-size:11.5px">' + esc(p.code + ' · ' + p.proj) + '</span>' + (p.method ? '<small style="opacity:.7">' + esc(MN[p.method] || p.method) + '</small>' : '') + (p.want ? '<small style="opacity:.7">· recovers ' + p.got + ' of ' + p.want + ' d</small>' : '') + '<small style="opacity:.6">· saved ' + jd(p.at) + (p.by ? ' by ' + esc(p.by) : '') + '</small><span style="flex:1"></span><button type="button" class="mini2" data-apo="' + p.id + '">' + (open ? 'Hide' : 'Open') + '</button><button type="button" class="mini2" data-apx="' + p.code + ':' + p.id + '">Delete</button></div>'
      + (p.ms && p.ms.length ? '<table class="tbl" style="margin-top:8px;font-size:12px"><thead><tr><th>Milestone</th><th style="color:#b42318">First plan</th><th>Current</th><th style="color:#067647">New</th><th>Days recovered</th></tr></thead><tbody>' + p.ms.map(function (m) { return '<tr><td>' + esc(m[0]) + '</td><td style="color:#b42318">' + jd(m[1]) + '</td><td>' + jd(m[2]) + '</td><td style="color:#067647;font-weight:600">' + jd(m[3]) + '</td><td>' + (m[4] || 0) + ' d</td></tr>' }).join('') + '</tbody></table>' : '') + (p.note ? '<p class="mut" style="font-size:12px;margin:6px 0 0">' + esc(p.note) + '</p>' : '')
      + (open && p.rows.length ? '<div style="max-height:420px;overflow:auto;margin-top:8px"><table class="tbl" style="font-size:12px"><thead><tr><th>WBS</th><th>Activity</th><th style="color:#b42318">First plan</th><th>Current</th><th style="color:#067647">New</th><th>Change</th></tr></thead><tbody>' + p.rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + (r[10] ? ' <b style="color:#d92d20">C</b>' : '') + '</td><td style="color:#b42318;white-space:nowrap">' + (r[2] ? jd(r[2]) + ' → ' + jd(r[3]) : '—') + '</td><td style="white-space:nowrap">' + jd(r[4]) + ' → ' + jd(r[5]) + '</td><td style="color:#067647;white-space:nowrap">' + (r[6] ? jd(r[6]) + ' → ' + jd(r[7]) : '—') + '</td><td>' + (r[8] ? '−' + r[8] + ' d ' : '') + (r[9] ? r[9] + ' d earlier' : '') + '</td></tr>' }).join('') + '</tbody></table></div>' : '') + '</div>' }).join('') + '</div>' }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-apo],[data-apx]'); if (!b) return;
    if (b.dataset.apo) { SV.open = SV.open === b.dataset.apo ? '' : b.dataset.apo } else { if (!confirm('Delete this saved plan?')) return; var k = b.dataset.apx.split(':'); SV.plans[k[0]] = (SV.plans[k[0]] || []).filter(function (p) { return p.id !== k[1] }); (SV.del = SV.del || {})[k[1]] = 1; persist() }
    var box = document.getElementById('aipSaved'); if (box) box.outerHTML = saved(LASTSEL) });
  window.VXAIPLAN = { plan: plan, render: render, saved: function (sel) { return saved(sel) } };
})();
