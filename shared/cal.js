/* VERTEX · one calendar for the whole ecosystem (VX-056, 1405/09/14).
   Each person chooses a calendar in their profile (localStorage vx.cal, synced by shared/prefs.js):
   'persian' (Solar Hijri, default) or 'gregory' (Gregorian); other Intl calendars also work.
   Every date on every page is shown in that calendar — whatever form the page or the data wrote it in:
     numeric Jalali   1405/09/14            ⇄  numeric Gregorian 2026-12-05 / 2026/12/05
     day month year   14 آذر 1405 / 14 Azar 1405  ⇄  5 Dec 2026
     month year       آذر 05 / Azar 1405 (chart axes)  ⇄  Nov 26 / Dec 2026
   Digits are always Latin. Runs on all text, SVG chart labels included; inputs and editable text are left alone.
   Loaded early by shared/auth.js (and directly by pages without auth.js). translator/engine.js uses VXCAL.conv too.
   API: VXCAL.cal() · VXCAL.set(c) · VXCAL.conv(text) · VXCAL.fmt(date, 'num'|'dmy'|'my') · VXCAL.g2j(y,m,d) · VXCAL.j2g(y,m,d) */
(function () {
  'use strict';
  if (window.VXCAL) return;
  var cal = 'persian'; try { cal = localStorage.getItem('vx.cal') || 'persian' } catch (e) { }
  if (cal !== 'persian' && cal !== 'gregory') cal = 'persian';   // other calendars are not finished yet (shown off in the profile, coming later)
  function g2j(gy, gm, gd) { var g = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334], gy2 = gm > 2 ? gy + 1 : gy, days = 355666 + 365 * gy + ~~((gy2 + 3) / 4) - ~~((gy2 + 99) / 100) + ~~((gy2 + 399) / 400) + gd + g[gm - 1], jy = -1595 + 33 * ~~(days / 12053); days %= 12053; jy += 4 * ~~(days / 1461); days %= 1461; if (days > 365) { jy += ~~((days - 1) / 365); days = (days - 1) % 365 } var jm = days < 186 ? 1 + ~~(days / 31) : 7 + ~~((days - 186) / 30), jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30); return [jy, jm, jd] }
  function j2g(jy, jm, jd) { jy += 1595; var days = -355668 + 365 * jy + ~~(jy / 33) * 8 + ~~(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186), gy = 400 * ~~(days / 146097); days %= 146097; if (days > 36524) { gy += 100 * ~~(--days / 36524); days %= 36524; if (days >= 365) days++ } gy += 4 * ~~(days / 1461); days %= 1461; if (days > 365) { gy += ~~((days - 1) / 365); days = (days - 1) % 365 } var gd = days + 1, sal = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], gm; for (gm = 0; gm < 13 && gd > sal[gm]; gm++) gd -= sal[gm]; return [gy, gm, gd] }
  var JFA = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  var JEN = ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'];
  var JALT = { amordad: 5, dei: 10, day: 10, esfand: 12, esfend: 12, ordibehesht: 2, ordibehest: 2, khordaad: 3 };
  var GEN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var GFULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var p2 = function (n) { return ('0' + n).slice(-2) };
  function jMonth(w) { var i = JFA.indexOf(w); if (i >= 0) return i + 1; var l = String(w).toLowerCase(); for (i = 0; i < 12; i++) if (JEN[i].toLowerCase() === l) return i + 1; return JALT[l] || 0 }
  function gMonth(w) { var l = String(w).toLowerCase().slice(0, 3); for (var i = 0; i < 12; i++) if (GEN[i].toLowerCase() === l) return i + 1; return 0 }
  function yJ(y) { y = +y; return y < 100 ? (y < 50 ? 1400 + y : 1300 + y) : y }
  function yG(y) { y = +y; return y < 100 ? 2000 + y : y }
  var other = {}; function ifmt(kind) { var k = cal + kind; if (!other[k]) { var o = kind === 'num' ? { year: 'numeric', month: '2-digit', day: '2-digit' } : kind === 'dmy' ? { year: 'numeric', month: 'short', day: 'numeric' } : { year: '2-digit', month: 'short' }; try { other[k] = new Intl.DateTimeFormat('en-GB-u-ca-' + cal + '-nu-latn', o) } catch (e) { other[k] = null } } return other[k] }
  /* g = [gy, gm, gd]; long = keep 4-digit year in month-year form */
  function out(g, kind, long) {
    if (cal === 'persian') { var j = g2j(g[0], g[1], g[2]); return kind === 'num' ? j[0] + '/' + p2(j[1]) + '/' + p2(j[2]) : kind === 'dmy' ? j[2] + ' ' + JEN[j[1] - 1] + ' ' + j[0] : JEN[j[1] - 1] + ' ' + (long ? j[0] : p2(j[0] % 100)) }
    if (cal === 'gregory') return kind === 'num' ? g[0] + '-' + p2(g[1]) + '-' + p2(g[2]) : kind === 'dmy' ? g[2] + ' ' + GEN[g[1] - 1] + ' ' + g[0] : GEN[g[1] - 1] + ' ' + (long ? g[0] : p2(g[0] % 100));
    var f = ifmt(kind); return f ? f.format(new Date(Date.UTC(g[0], g[1] - 1, g[2], 12))) : g.join('-');
  }
  var FAD = /[۰-۹٠-٩]/g, lat = function (t) { return t.replace(FAD, function (d) { var c = d.charCodeAt(0); return String(c >= 0x6F0 ? c - 0x6F0 : c - 0x660) }) };
  var JM = '(' + JFA.join('|') + '|' + JEN.join('|') + '|Amordad|Dei)', GM = '(' + GFULL.join('|') + '|' + GEN.join('|') + ')';
  var R = {
    jnum: /(^|[^\d\/.:-])(1[34]\d\d)\/(\d{1,2})\/(\d{1,2})(?![\d\/])/g,
    gnum: /(^|[^\d\/.:-])((?:19|20)\d\d)([-\/])(\d{1,2})\3(\d{1,2})(?![\d\/-])/g,
    jdmy: new RegExp('(^|[^\\d\\w])(\\d{1,2})\\s+' + JM + '\\s+(\\d{4}|\\d{2})(?![\\d])', 'g'),
    jmy: new RegExp('(^|[^\\d\\w])' + JM + '[\\s\\u2019\']+(\\d{4}|\\d{2})(?![\\d\\/])', 'g'),
    gdmy: new RegExp('(^|[^\\d\\w])(\\d{1,2})\\s+' + GM + ',?\\s+(\\d{4})(?![\\d])', 'g'),
    gmy: new RegExp('(^|[^\\d\\w])' + GM + '[\\s\\u2019\']+(\\d{4}|\\d{2})(?![\\d\\/])', 'g')
  };
  var ok = function (m, d) { return m >= 1 && m <= 12 && d >= 1 && d <= 31 };
  function conv(t) {
    if (!t || !/[\d۰-۹]/.test(t)) return t;
    var s = FAD.test(t) ? lat(t) : t; FAD.lastIndex = 0;
    if (cal !== 'persian') {
      s = s.replace(R.jnum, function (m, a, y, mo, d) { return ok(+mo, +d) ? a + out(j2g(+y, +mo, +d), 'num') : m })
        .replace(R.jdmy, function (m, a, d, mn, y) { var mo = jMonth(mn); return mo && ok(mo, +d) ? a + out(j2g(yJ(y), mo, +d), 'dmy') : m })
        .replace(R.jmy, function (m, a, mn, y) { var mo = jMonth(mn); return mo ? a + out(j2g(yJ(y), mo, 15), 'my', y.length === 4) : m });
    }
    if (cal === 'persian') {   // Shamsi written in Latin too: Persian month names become their Latin names (آذر → Azar)
      s = s.replace(R.jdmy, function (m, a, d, mn, y) { var mo = jMonth(mn); return mo && JFA.indexOf(mn) >= 0 ? a + d + ' ' + JEN[mo - 1] + ' ' + y : m })
        .replace(R.jmy, function (m, a, mn, y) { var mo = jMonth(mn); return mo && JFA.indexOf(mn) >= 0 ? a + JEN[mo - 1] + ' ' + y : m });
    }
    if (cal !== 'gregory') {
      s = s.replace(R.gnum, function (m, a, y, sep, mo, d) { return ok(+mo, +d) ? a + out([+y, +mo, +d], 'num') : m })
        .replace(R.gdmy, function (m, a, d, mn, y) { var mo = gMonth(mn); return mo && ok(mo, +d) ? a + out([+y, mo, +d], 'dmy') : m })
        .replace(R.gmy, function (m, a, mn, y) { var mo = gMonth(mn); return mo ? a + out([yG(y), mo, 15], 'my', y.length === 4) : m });
    }
    return s;
  }
  function fmt(d, kind) { d = d instanceof Date ? d : new Date(d); return out([d.getFullYear(), d.getMonth() + 1, d.getDate()], kind || 'num', true) }

  /* ── page pass: every text node (SVG chart labels too) and title/aria-label/placeholder ── */
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|CODE|PRE|NOSCRIPT)$/, ATTR = ['title', 'aria-label', 'placeholder'];
  function skip(el) { for (var e = el; e && e.nodeType === 1; e = e.parentNode) { if (SKIP.test(e.tagName) || e.isContentEditable || e.hasAttribute('data-nocal')) return true } return false }
  function textNode(n) { var v = n.nodeValue; if (!v || !/\d|[۰-۹]/.test(v) || skip(n.parentNode)) return; var c = conv(v); if (c !== v) n.nodeValue = c }
  function el(e) { ATTR.forEach(function (a) { var v = e.getAttribute && e.getAttribute(a); if (v && /\d/.test(v)) { var c = conv(v); if (c !== v) e.setAttribute(a, c) } }) }
  function scan(root) {
    if (!root) return; if (root.nodeType === 3) return textNode(root); if (root.nodeType !== 1 && root.nodeType !== 9) return;
    if (root.nodeType === 1) { if (skip(root)) return; el(root) }
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else if (!SKIP.test(n.tagName)) el(n) }
  }
  var Q = [], tq = 0;
  function flush() { tq = 0; var L = Q; Q = []; L.forEach(function (n) { if (n.isConnected) scan(n) }) }
  function start() {
    scan(document.body);
    new MutationObserver(function (M) { M.forEach(function (r) { if (r.type === 'characterData') Q.push(r.target); else if (r.type === 'attributes') Q.push(r.target); else r.addedNodes.forEach(function (n) { Q.push(n) }) }); if (!tq) tq = setTimeout(flush, 30) })
      .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  window.VXCAL = {
    cal: function () { return cal }, conv: conv, fmt: fmt, g2j: g2j, j2g: j2g, JEN: JEN, GEN: GEN,
    set: function (c) { try { localStorage.setItem('vx.cal', c) } catch (e) { } setTimeout(function () { location.reload() }, window.VXPREFS ? 1900 : 0) }
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
