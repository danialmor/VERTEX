/* VERTEX · Working calendar tab (VX-050).
   Working-time model ported from construction-gantt (MIT, packages/core/src/working-time.ts): a work week with hours per day,
   part-day shifts and holiday exceptions, and "working days between two dates" arithmetic.
   Iranian official holidays: solar ones are fixed; lunar ones are placed with the Umm al-Qura Hijri calendar, which can differ
   from Iran's official moon-sighting by a day — add or remove a day by clicking it. Shared by everyone through cloud doc "msp-cal". */
(function () {
  'use strict';
  var DAY = 864e5, CLOUD = 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev/doc/msp-cal';
  var $ = function (s, r) { return (r || document).querySelector(s) };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) };
  var WD = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']; /* Iranian week starts on Saturday */
  var DEF = { t: 0, hours: [8, 8, 8, 8, 8, 4, 0], shifts: [['Day', '07:00', '15:00'], ['Concrete', '06:00', '14:00']], add: [], del: [] };
  var C = (function () { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem('vxCal') || 'null') || {}) } catch (e) { return Object.assign({}, DEF) } })();
  var fP = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' }), fI = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' });
  var parts = function (f, d) { var o = {}; f.formatToParts(d).forEach(function (x) { o[x.type] = x.value }); return [+o.year, +o.month, +o.day] };
  var SOLAR = { '1/1': 'Nowruz', '1/2': 'Nowruz', '1/3': 'Nowruz', '1/4': 'Nowruz', '1/12': 'Islamic Republic Day', '1/13': 'Nature Day', '3/14': 'Death of Khomeini', '3/15': '15 Khordad uprising', '11/22': 'Revolution Day', '12/29': 'Oil Nationalisation Day' };
  var LUNAR = { '1/9': 'Tasua', '1/10': 'Ashura', '2/20': 'Arbaeen', '2/28': 'Death of the Prophet', '2/29': 'Martyrdom of Imam Reza', '3/8': 'Martyrdom of Imam Hasan Askari', '3/17': 'Birth of the Prophet', '6/3': 'Martyrdom of Fatima', '7/13': 'Birth of Imam Ali', '7/27': 'Mabath', '8/15': 'Birth of Imam Mahdi', '9/21': 'Martyrdom of Imam Ali', '10/1': 'Eid al-Fitr', '10/2': 'Eid al-Fitr', '10/25': 'Martyrdom of Imam Sadiq', '12/10': 'Eid al-Adha', '12/18': 'Eid al-Ghadir' };
  var key = function (d) { var p = parts(fP, d); return p[0] + '/' + p[1] + '/' + p[2] };
  function holiday(d) { var k = key(d); if (C.del.indexOf(k) >= 0) return null; if (C.add.indexOf(k) >= 0) return 'Company holiday'; var p = parts(fP, d), s = SOLAR[p[1] + '/' + p[2]]; if (s) return s; var q = parts(fI, d); return LUNAR[q[1] + '/' + q[2]] || null }
  var wday = function (d) { return (new Date(d).getUTCDay() + 1) % 7 }; /* 0 = Saturday */
  function hoursOn(d) { return holiday(d) ? 0 : (C.hours[wday(d)] || 0) }
  function workDays(a, b) { var n = 0, full = Math.max.apply(null, C.hours) || 8; for (var t = noon(a); t <= noon(b); t += DAY) n += hoursOn(new Date(t)) / full; return Math.round(n * 10) / 10 }
  function noon(t) { var d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12) }
  function save() { C.t = Date.now(); try { localStorage.setItem('vxCal', JSON.stringify(C)) } catch (e) { } fetch(CLOUD, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { t: 0 } }).catch(function () { return { t: 0 } }).then(function (o) { return fetch(CLOUD, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-If-T': String(o.t || 0) }, body: JSON.stringify(C) }) }).catch(function () { }) }
  fetch(CLOUD, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null }).then(function (o) { if (o && o.t > (C.t || 0)) { C = Object.assign({}, DEF, o); try { localStorage.setItem('vxCal', JSON.stringify(C)) } catch (e) { } if (V()) render() } }).catch(function () { });

  var css = '.vxk .krow{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:12px;margin-top:14px}.vxk .kbx{padding:16px 18px;border-radius:18px;background:var(--glass2);border:1px solid var(--line)}.vxk h3{margin:0 0 10px;font-size:14px}'
    + '#calBar .kmh,.vxk .kmh{display:flex;align-items:center;gap:8px;margin-bottom:10px}#calBar .kmh b,.vxk .kmh b{flex:1;font-size:15px}.vxk .kmh button,#calBar .kmh button,.vxk .kbt{height:32px;min-width:32px;padding:0 10px;border-radius:999px;border:1px solid var(--line2);background:var(--glass2);color:var(--ink);font:inherit;cursor:pointer}'
    + '.vxk .kgr{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.vxk .kgr .h{font-size:11px;opacity:.65;text-align:center}.vxk .kgr button{all:unset;box-sizing:border-box;cursor:pointer;min-height:54px;border-radius:12px;padding:6px 7px;border:1px solid var(--line);font-size:11px;display:flex;flex-direction:column;gap:2px}.vxk .kgr button b{font-size:14px;font-weight:600}'
    + '.vxk .kgr .off{background:rgba(120,120,120,.12);opacity:.7}.vxk .kgr .hal{background:#fef0c7;color:#7a2e0e}.vxk .kgr .hol{background:#fee4e2;color:#912018}.vxk .kgr .now{outline:2px solid var(--brand,#2f78c4);outline-offset:1px}.vxk .kgr i{font-style:normal;opacity:.85;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.vxk .kwk{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.vxk .kwk label{font-size:11px;opacity:.7;display:block;text-align:center}.vxk input{width:100%;box-sizing:border-box;height:32px;border-radius:10px;border:1px solid var(--line2);background:transparent;color:inherit;font:inherit;text-align:center}'
    + '.vxk .ksh{display:grid;grid-template-columns:1.2fr 1fr 1fr 32px;gap:6px;margin-bottom:6px}.vxk .ksm{font-size:12px;opacity:.7;margin-top:8px}.vxk table{width:100%;border-collapse:collapse;font-size:13px}.vxk td,.vxk th{padding:7px 6px;border-bottom:1px solid var(--line);text-align:start}.vxk th{font-size:12px;opacity:.7;font-weight:600}'
    + '.vxk .klg{display:flex;gap:10px;flex-wrap:wrap;font-size:12px;opacity:.8;margin-top:10px}.vxk .klg span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:3px;margin-inline-end:5px;vertical-align:-1px;background:var(--c)}@media(max-width:900px){.vxk .krow{grid-template-columns:1fr}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var M = (function () { var p = parts(fP, new Date()); return [p[0], p[1]] })();
  function firstOf(y, m) { /* find the Gregorian date of Jalali y/m/1 by stepping from a close guess */ var t = Date.UTC(y + 621, 2, 21, 12) + (m - 1) * 30.4 * DAY; for (var i = -40; i < 40; i++) { var d = new Date(t + i * DAY), p = parts(fP, d); if (p[0] === y && p[1] === m && p[2] === 1) return d.getTime() } return t }
  var V = function () { return $('#v-cal .vxk') };
  var MN = ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'];
  function render() {
    var v = V(); if (!v) return; var y = M[0], m = M[1], t0 = firstOf(y, m), today = key(new Date()), cells = '', wd = 0, hol = 0, full = Math.max.apply(null, C.hours) || 8;
    for (var i = 0; i < wday(t0); i++) cells += '<span></span>';
    for (var t = t0; ; t += DAY) { var d = new Date(t), p = parts(fP, d); if (p[1] !== m) break; var h = holiday(d), hr = hoursOn(d), k = key(d), cl = h ? 'hol' : hr === 0 ? 'off' : hr < full ? 'hal' : ''; if (h) hol++; wd += hr / full; cells += '<button type="button" class="' + cl + (k === today ? ' now' : '') + '" data-day="' + k + '" title="' + esc(h || (hr ? hr + ' working hours' : 'Day off')) + '"><b>' + p[2] + '</b><i>' + esc(h || (hr ? hr + ' h' : 'Off')) + '</i></button>' }
    var L = window.VX_TASKS ? VX_TASKS() : [], now = Date.now();
    var pr = L.map(function (x) { var r = x.P.tasks.filter(function (t) { return t.w === '0' || t.lv === 0 })[0] || x.P.tasks[0]; return { n: x.p.code + ' · ' + (x.p.en || x.p.fa || ''), f: r && r.f, cal: r && r.f ? Math.round((r.f - now) / DAY) : null, wk: r && r.f && r.f > now ? workDays(now, r.f) : 0 } }).filter(function (x) { return x.f });
    var st = document.getElementById('calStats'), bar = document.getElementById('calBar'), ic = function (d) { return '<span class="ic"><svg viewBox="0 0 24 24"><path d="' + d + '"/></svg></span>' };
    if (st) st.innerHTML = [['M20 6 9 17l-5-5', Math.round(wd * 10) / 10, 'Working days'], ['M12 8v5M12 17h.01', hol, 'Holidays'], ['M12 7v5l3 2', C.hours.reduce(function (a, b) { return a + b }, 0), 'Hours a week'], ['M4 6h16M4 12h10M4 18h6', C.shifts.length, 'Shifts']].map(function (c) { return '<div class="stat">' + ic(c[0]) + '<div><b class="fa">' + c[1] + '</b><small>' + c[2] + '</small></div></div>' }).join('');
    if (bar) bar.innerHTML = '<div class="kmh" style="margin:0"><button type="button" data-mv="-1" aria-label="Previous month">‹</button><b style="min-width:150px;text-align:center">' + MN[m - 1] + ' ' + y + '</b><button type="button" data-mv="1" aria-label="Next month">›</button><button type="button" data-mv="0">Today</button></div>';
    v.innerHTML = '<div class="krow"><div class="kbx">'
      + '<div class="kgr">' + WD.map(function (w) { return '<span class="h">' + w + '</span>' }).join('') + cells + '</div>'
      + '<div class="klg"><span style="--c:#fee4e2">Holiday</span><span style="--c:#fef0c7">Part day</span><span style="--c:rgba(120,120,120,.25)">Day off</span></div><p class="ksm">' + (Math.round(wd * 10) / 10) + ' working days this month · ' + hol + ' holidays. Click a day to make it a company holiday or a working day.</p></div>'
      + '<div><div class="kbx"><h3>Working week (hours per day)</h3><div class="kwk">' + WD.map(function (w, i) { return '<div><label>' + w + '</label><input type="number" min="0" max="24" step="0.5" data-hr="' + i + '" value="' + C.hours[i] + '"></div>' }).join('') + '</div><p class="ksm">Use fewer hours for a part day, 0 for a day off.</p></div>'
      + '<div class="kbx" style="margin-top:12px"><h3>Shifts</h3>' + C.shifts.map(function (s, i) { return '<div class="ksh"><input data-sh="' + i + ':0" value="' + esc(s[0]) + '" style="text-align:start"><input type="time" data-sh="' + i + ':1" value="' + s[1] + '"><input type="time" data-sh="' + i + ':2" value="' + s[2] + '"><button type="button" class="kbt" data-shx="' + i + '" aria-label="Remove shift">×</button></div>' }).join('') + '<button type="button" class="kbt" data-sha>+ Add shift</button></div>'
      + '<div class="kbx" style="margin-top:12px"><h3>Working days between two dates</h3><div class="ksh" style="grid-template-columns:1fr 1fr"><input type="date" data-wa><input type="date" data-wb></div><p class="ksm" data-wr>Pick two dates.</p></div></div></div>'
      + (pr.length ? '<div class="kbx" style="margin-top:12px"><h3>Time left to each project\'s current finish</h3><table><thead><tr><th>Project</th><th>Calendar days</th><th>Working days</th></tr></thead><tbody>' + pr.map(function (x) { return '<tr><td>' + esc(x.n) + '</td><td>' + (x.cal > 0 ? x.cal : 'Finished') + '</td><td>' + (x.cal > 0 ? x.wk : '—') + '</td></tr>' }).join('') + '</tbody></table></div>' : '');
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#v-cal')) return; var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.mv != null) { var k = +b.dataset.mv; if (!k) { var p = parts(fP, new Date()); M = [p[0], p[1]] } else { M[1] += k; if (M[1] < 1) { M[1] = 12; M[0]-- } if (M[1] > 12) { M[1] = 1; M[0]++ } } render(); return }
    if (b.dataset.day) { var d = b.dataset.day, ai = C.add.indexOf(d), di = C.del.indexOf(d); if (ai >= 0) C.add.splice(ai, 1); else if (di >= 0) C.del.splice(di, 1); else { var pp = d.split('/').map(Number), t = firstOf(pp[0], pp[1]) + (pp[2] - 1) * DAY; if (holiday(new Date(t))) C.del.push(d); else C.add.push(d) } save(); render(); return }
    if (b.hasAttribute('data-sha')) { C.shifts.push(['Shift', '08:00', '16:00']); save(); render(); return }
    if (b.dataset.shx != null) { C.shifts.splice(+b.dataset.shx, 1); save(); render(); return }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.closest || !t.closest('#v-cal')) return;
    if (t.dataset.hr != null) { C.hours[+t.dataset.hr] = Math.max(0, Math.min(24, +t.value || 0)); save(); render(); return }
    if (t.dataset.sh) { var k = t.dataset.sh.split(':'); C.shifts[+k[0]][+k[1]] = t.value; save(); return }
    if (t.hasAttribute('data-wa') || t.hasAttribute('data-wb')) { var a = $('#v-cal [data-wa]').valueAsNumber, b = $('#v-cal [data-wb]').valueAsNumber, r = $('#v-cal [data-wr]'); if (a && b && r) r.textContent = workDays(Math.min(a, b), Math.max(a, b)) + ' working days (' + (Math.round(Math.abs(b - a) / DAY) + 1) + ' calendar days)' }
  });
  var v0 = document.getElementById('v-cal'); if (v0) new MutationObserver(function () { if (v0.classList.contains('active') && !v0._r) { v0._r = 1; render() } if (!v0.classList.contains('active')) v0._r = 0 }).observe(v0, { attributes: true, attributeFilter: ['class'] });
  window.VXWORKCAL = { holiday: holiday, hoursOn: hoursOn, workDays: workDays, render: render };   // not VXCAL: that name is the shared calendar converter (shared/cal.js)
})();
