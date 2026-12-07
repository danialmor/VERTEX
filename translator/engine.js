/* VERTEX · XIII — Translator (ترجمه‌گر) engine (VX-042). No UI of its own.
   Design rule: every page is designed in ENGLISH only. This engine shows it in the person's language:
   en (source) · fa · ar · tr · ru · fr · de.  fa/ar switch the page to RTL.
   - Finds English text (text nodes + placeholder/title/aria-label/alt) on the page and in anything added later.
   - Each string is translated once by the ecosystem AI (platform II, window.VXAI) with the technical glossary,
     then stored in the cloud memory (doc "tr-<lang>"), so later visits and other people get it instantly;
     only strings not in memory are sent to the AI, in small batches.
   - Technical terms: the cloud glossary (doc "tr-glossary") lists terms that stay as they are (WBS, SPI, EVM…) or have a fixed
     translation per language; the AI also reports new technical terms it notices, which are added to the glossary.
   Language = localStorage "vx.lang" (saved in the user's profile by shared/prefs.js) or ?lang=xx in the address.
   Opt out: translate="no", class "notranslate", data-notr, <code>/<pre>/<script>/<style>, inputs' values, numbers. */
(function () {
  if (window.VXLANG) return;
  var me = document.currentScript, ROOT = me ? new URL('../', me.src).href : '/';
  var LANGS = { en: ['English', 'ltr'], fa: ['فارسی', 'rtl'], ar: ['العربية', 'rtl'], tr: ['Türkçe', 'ltr'], ru: ['Русский', 'ltr'], fr: ['Français', 'ltr'], de: ['Deutsch', 'ltr'], zh: ['中文', 'ltr'], ja: ['日本語', 'ltr'], ka: ['ქართული', 'ltr'], hy: ['Հայերեն', 'ltr'], az: ['Azərbaycanca', 'ltr'], ku: ['کوردی', 'rtl'], ur: ['اردو', 'rtl'], hi: ['हिन्दी', 'ltr'], es: ['Español', 'ltr'], it: ['Italiano', 'ltr'] };
  var NAMES = { zh: 'Simplified Chinese', ja: 'Japanese', ka: 'Georgian', hy: 'Armenian', az: 'Azerbaijani (Latin script)', ku: 'Central Kurdish (Sorani, Arabic script)', ur: 'Urdu', hi: 'Hindi', es: 'Spanish', it: 'Italian', en: 'English (clear, short UI English)', fa: 'Persian (Farsi, Iran)', ar: 'Arabic (Modern Standard)', tr: 'Turkish', ru: 'Russian', fr: 'French', de: 'German' };
  // Default language = English (owner rule 1405/09/10): pages still written in Persian are shown in English by this engine.
  var q = /[?&]lang=([a-z]{2})/.exec(location.search), lang = (q && q[1]) || (function () { try { return localStorage.getItem('vx.lang') || 'en' } catch (e) { return 'en' } })();
  if (q && LANGS[q[1]]) try { localStorage.setItem('vx.lang', q[1]) } catch (e) { }
  if (!LANGS[lang]) lang = 'en';
  /* calendar (VX-044): dates written in the app as Jalali yyyy/mm/dd are shown in the person's calendar (localStorage vx.cal) */
  var CALS = { persian: 'Solar Hijri (Jalali)', gregory: 'Gregorian', 'islamic-umalqura': 'Lunar Hijri', hebrew: 'Hebrew', chinese: 'Chinese', japanese: 'Japanese', buddhist: 'Buddhist', indian: 'Indian national' };
  var cal = (function () { try { return localStorage.getItem('vx.cal') || 'persian' } catch (e) { return 'persian' } })(); if (!CALS[cal] || (cal !== 'persian' && cal !== 'gregory')) cal = 'persian';
  function j2g(jy, jm, jd) { jy += 1595; var days = -355668 + 365 * jy + ~~(jy / 33) * 8 + ~~(((jy % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186); var gy = 400 * ~~(days / 146097); days %= 146097; if (days > 36524) { gy += 100 * ~~(--days / 36524); days %= 36524; if (days >= 365) days++ } gy += 4 * ~~(days / 1461); days %= 1461; if (days > 365) { gy += ~~((days - 1) / 365); days = (days - 1) % 365 } var gd = days + 1, sal = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], gm = 0; for (gm = 0; gm < 13 && gd > sal[gm]; gm++) gd -= sal[gm]; return [gy, gm, gd] }
  var DATE_RE = /(^|[^\d\/])(1[2-4]\d\d)\/(\d{1,2})\/(\d{1,2})(?![\d\/])/g, fmt = null;
  function calStr(t) { return window.VXCAL ? VXCAL.conv(t) : t }   // VX-056: one calendar engine for every date form (shared/cal.js)
  var API = {
    LANGS: LANGS, lang: function () { return lang },
    set: function (l) { if (!LANGS[l]) return; try { localStorage.setItem('vx.lang', l); localStorage.setItem('vxLang', l === 'en' ? 'en' : 'fa') } catch (e) { } setTimeout(function () { location.reload() }, window.VXPREFS ? 1900 : 0) },  // waits for the profile save (shared/prefs.js)
    CALS: CALS, READY: ['persian', 'gregory'], ready: function (c) { return c === 'persian' || c === 'gregory' }, cal: function () { return cal }, setCal: function (c) { if (!CALS[c] || (c !== 'persian' && c !== 'gregory')) return; try { localStorage.setItem('vx.cal', c) } catch (e) { } setTimeout(function () { location.reload() }, window.VXPREFS ? 1900 : 0) },
    sources: function () { return SRC },
    retry: function () { PEND.forEach(function (p) { p.fail = 0; p.wait = 0 }); pump() }, sys: function () { return sys() }, key: function (t) { return key(String(t).trim()) },
    stats: function () { return { lang: lang, memory: Object.keys(MEM).length, pending: PEND.size, translated: done } }
  };
  window.VXLANG = API;

  var de = document.documentElement; de.setAttribute('lang', lang); de.classList.add('vx-tr');
  if (de.getAttribute('data-vxui') !== 'panel') de.setAttribute('dir', LANGS[lang][1]);   // English and other LTR languages lay pages out left-to-right
  var CLOUD = 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev'; try { CLOUD = (localStorage.getItem('vxCloud') || CLOUD).replace(/\/+$/, '') } catch (e) { }
  var DOC = 'tr-' + lang, LK = 'vxTr:' + lang;
  var MEM = {}, GLO = { t: 0, terms: [] }, ver = 0, PEND = new Map(), done = 0, busy = false, dirty = {};
  try { MEM = JSON.parse(localStorage.getItem(LK) || '{}') } catch (e) { MEM = {} }
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'], SKIP = /^(SCRIPT|STYLE|CODE|PRE|NOSCRIPT|TEXTAREA|SVG|MATH|KBD|SAMP)$/;
  var src = new WeakMap(); // node -> original English (for re-translation)

  /* VX-123: exact glossary terms win over the memory (e.g. Dashboard => «داشبورد», never «صفحه‌ی داشبورد») */
  /* VX-153 batch numbers ("12. ") leaked into translations of short labels: drop a leading list number the source does not have */
  function unnum(tr, src) { tr = String(tr == null ? '' : tr); if (/^\s*[\d۰-۹]+[.)]/.test(String(src || ''))) return tr; return tr.replace(/^\s*[\d۰-۹]+[.)]\s*/, '') }
  var FIXED = { fa: { 'dashboard': 'داشبورد', 'intelligence': 'هوشمندسازی', 'plugin': 'افزونه', 'ai screen': 'صفحه نمایش AI', 'mine': 'مال من', 'v': 'V', 'talk to v': 'با V صحبت کنید' } };
  function fixedTr(t) { var l0 = t.toLowerCase(); if (FIXED[lang] && FIXED[lang][l0]) return FIXED[lang][l0]; var l = l0, g = (GLO.terms || []).filter(function (x) { return x && x.en && x.en.toLowerCase() === l })[0]; if (g) return g.keep ? t : (g[lang] || null); return (FIXED[lang] && FIXED[lang][l]) || null }
  function key(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + ':' + s.length }
  function srcLang(t) { if (/[\u0600-\u06FF]/.test(t)) return 'fa'; if (/[\u0400-\u04FF]/.test(t)) return 'ru'; if (/[A-Za-z]{2}/.test(t)) return 'en'; return null }
  function english(s) { var t = s.trim(); if (t.length < 2 || t.length > 2000) return false; if (/^(https?:|www\.|[\w.+-]+@[\w-]+\.|[A-Z0-9_-]{2,}$|v?\d+([.\/]\d+)+)/.test(t)) return false; var sl = srcLang(t); if (!sl || sl === 'ru') return false;
    if (sl === lang || (lang === 'ar' && sl === 'fa' && !/[پچژگ]/.test(t))) return false;   // already in the target language (or its script)
    if ((lang === 'fa' || lang === 'ar') && sl === 'fa') return mixed(t); return true }
  /* mixed line: target-language text that still carries English words (built from two sources) → translate the whole line */
  function mixed(t) { var w = t.match(/[A-Za-z][A-Za-z'-]{2,}/g); if (!w) return false; var keep = {}; (GLO.terms || []).forEach(function (g) { if (g.keep) keep[g.en.toLowerCase()] = 1 });
    return w.some(function (x) { return !keep[x.toLowerCase()] && !/^[A-Z0-9]{2,6}$/.test(x) && !/^(VERTEX|MSP|MPP|BIM|WBS|SPI|CPI|EVM|PDF|Excel|Revit|AutoCAD|Cloudflare|GitHub|AI)$/i.test(x) }) }
  function skipEl(el) { for (var e = el; e && e !== de; e = e.parentElement) { if (SKIP.test(e.tagName) || e.getAttribute('translate') === 'no' || e.hasAttribute('data-notr') || (e.classList && e.classList.contains('notranslate')) || e.isContentEditable) return true } return false }
  var SRC = {}, srcDirty = 0;
  /* one waiting callback per target (node or node+attribute), not one per re-render: big pages re-render the same
     nodes many times; keeping every callback grew memory until the tab crashed. Targets that left the page are dropped. */
  var PMAX = 4000;
  function want(s, apply, tgt, slot) { var t = s.trim(), k = key(t); if (!SRC[k]) { SRC[k] = t; srcDirty = 1 } var fx = fixedTr(t); if (fx != null) { apply(fx); return } if (MEM[k] != null) { var c = unnum(MEM[k], t); if (c !== MEM[k]) { MEM[k] = c; dirty[k] = c } apply(c); return }
    var p = PEND.get(k); if (!p) { if (PEND.size >= PMAX) return; PEND.set(k, p = { s: t, cb: new Map() }) }
    p.cb.set(tgt ? (slot ? tgt[slot] || (tgt[slot] = {}) : tgt) : apply, apply);
    if (p.cb.size > 50) { for (var e of p.cb) { var n = e[0]; if (n && n.nodeType && !n.isConnected) p.cb.delete(n) } } }

  function scan(root) {
    if (!root || (root.nodeType === 1 && skipEl(root))) return;
    if (root.nodeType === 3) { text(root); return }
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n = root.nodeType === 1 ? root : w.nextNode();
    for (; n; n = w.nextNode()) {
      if (n.nodeType === 1) { if (SKIP.test(n.tagName)) continue; attrs(n) } else text(n);
    }
  }
  var DIG = /[\u06F0-\u06F9\u0660-\u0669]/, latin = function (t) { return t.replace(/[\u06F0-\u06F9]/g, function (d) { return d.charCodeAt(0) - 0x6F0 }).replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 0x660 }).replace(/\u066B/g, '.').replace(/\u066C/g, ',').replace(/٪/g, '%') };
  function text(n) {
    if (!n.parentElement || skipEl(n.parentElement)) return;
    if (lang !== 'fa' && lang !== 'ar' && DIG.test(n.nodeValue) && !/[\u0600-\u06EF\u06FA-\u06FF]/.test(n.nodeValue.replace(/[٪٫٬]/g, ''))) { n.__vx = 1; n.nodeValue = latin(n.nodeValue); return }   // Persian digits only → Latin digits, no AI needed
    var orig = src.has(n) ? src.get(n) : n.nodeValue; if (!english(orig)) { if (DATE_RE.test(n.nodeValue)) { DATE_RE.lastIndex = 0; var cv = calStr(n.nodeValue); if (cv !== n.nodeValue) { n.__vx = 1; n.nodeValue = cv } } DATE_RE.lastIndex = 0; return } src.set(n, orig);
    var lead = orig.match(/^\s*/)[0], tail = orig.match(/\s*$/)[0];
    want(orig, function (tr) { if (!n.isConnected) return; var v = calStr(lead + tr + tail); if (n.nodeValue !== v) { n.__vx = 1; n.nodeValue = v; done++ } }, n);
  }
  function attrs(el) {
    if (skipEl(el)) return;
    ATTRS.forEach(function (a) { var v = el.getAttribute(a), sk = '__vxa_' + a; if (!v) return; if (el[sk] && el[sk].tr === v) return; var orig = (el[sk] && el[sk].tr !== v) ? v : (el[sk] ? el[sk].o : v); if (!english(orig)) return; want(orig, function (tr) { el[sk] = { o: orig, tr: tr }; el.setAttribute(a, tr) }, el, '__vxk_' + a) });
    if (el.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && english(el.value || '')) { var ov = el.value; want(ov, function (tr) { el.value = tr }) }
  }

  /* AI translation of the strings not yet in memory */
  function gloss() { return (GLO.terms || []).slice(0, 200).map(function (g) { var tr = g.keep ? '(keep as is)' : (g[lang] || ''); return g.en + (tr ? ' => ' + tr : '') + (g.fa && lang === 'en' ? ' (Persian: ' + g.fa + ')' : '') }).join('\n') }
  function sys() {
    return 'You are the VERTEX translation engine for a construction project-management and BIM software ecosystem (project control, scheduling, MS Project, WBS, EVM, Gantt, design planning, subscriptions). '
      + 'Translate user-interface strings (each line is in English or Persian) into ' + NAMES[lang] + '. Rules: natural, short UI wording as a native professional would write it; keep meaning exact; keep placeholders like {name}, %s, numbers, dates, URLs, file names, product names (VERTEX, Microsoft Project, Revit, AutoCAD, Excel, GitHub, Cloudflare) unchanged; '
      + (lang === 'fa' ? 'use correct Persian zero-width non-joiner (half-space) e.g. «می‌شود», Persian punctuation; ' : '') + (lang === 'ar' ? 'use Modern Standard Arabic; ' : '')
      + 'follow the glossary exactly. Glossary (English => translation, "(keep as is)" means do not translate):\n' + (gloss() || '(empty)')
      + '\nAnswer with JSON only: {"t":["translation 1","translation 2",…],"terms":["new technical term in English that should stay consistent", …]} — "t" has exactly one item per input line, in the same order.';
  }
  function needAI() {
    if (window.VXAI && window.VXAI.ask) return Promise.resolve(window.VXAI);
    return new Promise(function (res) { var s = document.querySelector('script[src*="shared/ai/ai.js"]'); if (!s) { s = document.createElement('script'); s.src = ROOT + 'shared/ai/ai.js?v=437'; document.head.appendChild(s) } var n = 0, iv = setInterval(function () { if (window.VXAI && window.VXAI.ask) { clearInterval(iv); res(window.VXAI) } else if (++n > 60) { clearInterval(iv); res(null) } }, 500) });
  }
  function parse(a, n) { var m = String(a || '').match(/\{[\s\S]*\}/); if (!m) return null; try { var j = JSON.parse(m[0]); if (!Array.isArray(j.t) || j.t.length !== n) return null; return j } catch (e) { return null } }
  function needMT() { if (window.VXMT) return Promise.resolve(window.VXMT); return new Promise(function (res) { var s = document.createElement('script'); s.src = ROOT + 'translator/mt.js?v=1'; s.onload = function () { res(window.VXMT || null) }; s.onerror = function () { res(null) }; document.head.appendChild(s) }) }
  /* step 1: ready-made translation services (device translator, Google, MyMemory) — step 2: the AI only for what they could not do */
  async function runMT(batch) {
    var MT = await needMT(); if (!MT) return batch; var left = [], by = {};
    batch.forEach(function (b) { var sl = srcLang(b[1].s) || 'en'; (by[sl] = by[sl] || []).push(b) });
    for (var sl in by) { var B = by[sl], out = []; try { out = await MT.translate(B.map(function (b) { return b[1].s }), sl, lang === 'en' ? 'en' : lang, GLO.terms || []) } catch (e) { out = [] }
      B.forEach(function (b, i) { var t = out[i]; if (t && !((lang === 'fa' || lang === 'ar') && mixed(t))) learn(b[0], t, b[1]); else left.push(b) }) }
    return left;
  }
  async function run(AI, batch, depth) {
    var lines = batch.map(function (b, i) { return (i + 1) + '. ' + b[1].s.replace(/\s+/g, ' ') }).join('\n'), j = null;
    try { j = parse(await AI.ask(lines, sys(), { raw: true, task: 'translate', max: Math.min(4000, 400 + lines.length * 3) }), batch.length) } catch (er) { j = null }
    if (j) { batch.forEach(function (b, i) { learn(b[0], String(j.t[i] || '').replace(/^\d+\.\s*/, '').trim() || b[1].s, b[1]) }); if (Array.isArray(j.terms) && j.terms.length) addTerms(j.terms); return }
    if (batch.length > 1 && depth < 5) { var h = Math.ceil(batch.length / 2); await run(AI, batch.slice(0, h), depth + 1); await run(AI, batch.slice(h), depth + 1); return }
    batch.forEach(function (b) { b[1].fail = (b[1].fail || 0) + 1; b[1].wait = Date.now() + 15000 * b[1].fail });   // failed: retry later (up to 3 times this visit)
  }
  async function pump() {
    if (busy || !PEND.size) return; busy = true;
    try {
      var depth0 = 0, AI = await needAI();
      for (var guard = 0; PEND.size && guard < 40; guard++) {
        var batch = [], chars = 0; for (var e of PEND) { if (e[1].fail >= 3 || e[1].wait > Date.now()) continue; if (batch.length >= 24 || chars > 2000) break; batch.push(e); chars += e[1].s.length }
        if (!batch.length) break;
        var rest = depth0 ? batch : await runMT(batch); if (rest.length && AI) await run(AI, rest, 0); if (rest.length && !AI) rest.forEach(function (b) { b[1].fail = 3 }); batch.forEach(function (b) { if (MEM[b[0]] != null || b[1].fail >= 3) PEND.delete(b[0]) }); save();
      }
    } finally { busy = false; var nx = [...PEND.values()].filter(function (p) { return (p.fail || 0) < 3 }); if (nx.length) setTimeout(pump, nx.some(function (p) { return !(p.wait > Date.now()) }) ? 500 : 15000) }
  }
  function learn(k, tr, p) { tr = unnum(tr, p && p.s); if (lang !== 'fa' && lang !== 'ar') tr = latin(tr); MEM[k] = tr; dirty[k] = tr; (p.cb || new Map()).forEach(function (f) { try { f(tr) } catch (e) { } }) }
  function addTerms(L) { var have = {}; (GLO.terms || []).forEach(function (g) { have[g.en.toLowerCase()] = 1 }); var add = L.filter(function (x) { return typeof x === 'string' && x.length < 60 && !have[x.toLowerCase()] }).slice(0, 20); if (!add.length) return; GLO.terms = (GLO.terms || []).concat(add.map(function (x) { return { en: x, auto: 1 } })); GLO.dirty = 1 }

  /* cloud memory: merge with what others saved meanwhile (compare-and-set on t) */
  var saveT = 0;
  function save() { try { localStorage.setItem(LK, JSON.stringify(MEM)) } catch (e) { } clearTimeout(saveT); saveT = setTimeout(push, 2500) }
  async function push(retry) {
    if (!Object.keys(dirty).length && !GLO.dirty && !srcDirty) return;
    try {
      var cur = await get(DOC) || { t: 0, m: {} }, m = Object.assign({}, cur.m || {}, dirty), t = Math.max(Date.now(), (cur.t || 0) + 1);
      var r = await fetch(CLOUD + '/doc/' + DOC, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-If-T': String(cur.t || 0) }, body: JSON.stringify({ t: t, lang: lang, m: m }) });
      var ack = {}; try { ack = await r.json() } catch (e) { }
      if (ack && ack.ok === false && !retry) return push(1);
      if (r.ok) { dirty = {}; Object.assign(MEM, m); try { localStorage.setItem(LK, JSON.stringify(MEM)) } catch (e) { } }
      if (srcDirty) { srcDirty = 0; var sd = await get('tr-src') || { t: 0, s: {} }, ss = Object.assign({}, sd.s || {}, SRC); if (Object.keys(ss).length > Object.keys(sd.s || {}).length) await fetch(CLOUD + '/doc/tr-src', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-If-T': String(sd.t || 0) }, body: JSON.stringify({ t: Math.max(Date.now(), (sd.t || 0) + 1), s: ss }) }) }
      if (GLO.dirty) { var g = await get('tr-glossary') || { t: 0, terms: [] }, have = {}; (g.terms || []).forEach(function (x) { have[x.en.toLowerCase()] = 1 }); var terms = (g.terms || []).concat((GLO.terms || []).filter(function (x) { return !have[x.en.toLowerCase()] })); await fetch(CLOUD + '/doc/tr-glossary', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: Date.now(), terms: terms }) }); GLO = { t: Date.now(), terms: terms } }
    } catch (e) { }
  }
  function get(name) { return fetch(CLOUD + '/doc/' + name, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null }).catch(function () { return null }) }

  /* start: hide English flashes briefly, load memory + glossary, translate, keep watching */
  var st = document.createElement('style'); st.textContent = 'html.vx-tr-wait body{opacity:.01}'; document.head.appendChild(st);
  if (Object.keys(MEM).length) de.classList.add('vx-tr-wait');
  var obs = new MutationObserver(function (L) { L.forEach(function (r) { if (r.type === 'characterData') { var n = r.target; if (n.__vx) { n.__vx = 0; return } src.delete(n); text(n) } else if (r.type === 'attributes') attrs(r.target); else r.addedNodes.forEach(function (n) { scan(n) }) }); clearTimeout(obs.t); obs.t = setTimeout(pump, 400) });
  function go() {
    Promise.all([get(DOC), get('tr-glossary')]).then(function (r) {
      if (r[0] && r[0].m) { Object.assign(MEM, r[0].m); try { localStorage.setItem(LK, JSON.stringify(MEM)) } catch (e) { } }
      if (r[1] && r[1].terms) GLO = r[1];
      scan(document.body); de.classList.remove('vx-tr-wait');
      obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
      var t0 = document.title; if (english(t0)) want(t0, function (tr) { document.title = tr });
      pump(); setTimeout(function () { if (srcDirty) push() }, 6000);
    });
    setTimeout(function () { de.classList.remove('vx-tr-wait') }, 1800);
  }
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();
