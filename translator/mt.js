/* VERTEX · Machine translation (ready-made translation services first, AI only as the last step).
   VXMT.translate(lines, from, to, glossary) → Promise<array>  (null where every service failed → the caller asks the AI).
   Order per batch:
   1. Glossary: a line that is exactly a glossary term gets its fixed translation (or stays as is for keep-terms).
   2. The browser's own on-device translator (Chrome Translator API) when the device has the language pair — free, offline, instant.
   3. Google Translate public endpoint (translate.googleapis.com, client=gtx) — batched, CORS-enabled, no key.
   4. MyMemory (api.mymemory.translated.net) — per line, no key.
   Keep-terms (WBS, SPI, VERTEX, product names…) and fixed-translation terms are protected with markers before the service
   sees the text and put back afterwards, so technical words never get mistranslated. */
(function () {
  if (window.VXMT) return;
  var CODE = { fa: 'fa', ar: 'ar', tr: 'tr', ru: 'ru', fr: 'fr', de: 'de', zh: 'zh-CN', ja: 'ja', ka: 'ka', hy: 'hy', az: 'az', ku: 'ckb', ur: 'ur', hi: 'hi', es: 'es', it: 'it', en: 'en' };
  var cache = {}, stat = { glossary: 0, device: 0, google: 0, mymemory: 0, failed: 0 };
  var TO = function (ms) { try { return AbortSignal.timeout(ms) } catch (e) { return undefined } };
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
  function protect(line, glo, to) {
    var marks = [], out = line;
    (glo || []).slice().sort(function (a, b) { return b.en.length - a.en.length }).forEach(function (g) {
      if (!g.en || g.en.length < 2 || g.auto) return; var rep = g.keep ? g.en : null; if (!rep) return;   // only keep-terms are protected; fixed translations apply to exact lines (protecting them breaks word order)
      var re = new RegExp('(^|[^A-Za-z0-9])(' + esc(g.en) + ')(?![A-Za-z0-9])', 'gi');
      out = out.replace(re, function (m, a) { marks.push(rep); return a + '[' + (marks.length - 1) + ']' });
    });
    return { t: out, m: marks };
  }
  function restore(t, marks) { return String(t || '').replace(/\[\s*(\d+)\s*\]/g, function (m, i) { return marks[+i] != null ? marks[+i] : m }) }
  function exact(line, glo, to) { var l = line.trim().toLowerCase(); for (var i = 0; i < (glo || []).length; i++) { var g = glo[i]; if (g.en && g.en.toLowerCase() === l) { if (g.keep) return g.en; if (g[to]) return g[to] } } return null }
  async function device(lines, from, to) {
    try {
      if (!('Translator' in self)) return null;
      var a = await self.Translator.availability({ sourceLanguage: from, targetLanguage: to }); if (a !== 'available' && a !== 'downloadable') return null;
      var tr = await self.Translator.create({ sourceLanguage: from, targetLanguage: to }); var out = [];
      for (var i = 0; i < lines.length; i++) out.push(await tr.translate(lines[i]));
      return out;
    } catch (e) { return null }
  }
  async function google(lines, from, to) {
    var out = new Array(lines.length), i = 0;
    while (i < lines.length) {
      var chunk = [], len = 0; while (i + chunk.length < lines.length && chunk.length < 60 && len + lines[i + chunk.length].length < 3800) { len += lines[i + chunk.length].length + 1; chunk.push(lines[i + chunk.length]) }
      if (!chunk.length) chunk.push(lines[i]);
      try {
        var r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + (CODE[from] || from) + '&tl=' + (CODE[to] || to) + '&q=' + encodeURIComponent(chunk.join('\n')), { signal: TO(9000) });
        if (!r.ok) throw 0; var j = await r.json(); var txt = (j[0] || []).map(function (x) { return x[0] || '' }).join(''); var parts = txt.split('\n');
        if (parts.length === chunk.length) parts.forEach(function (p, k) { out[i + k] = p.trim() || null });
        else for (var k = 0; k < chunk.length; k++) { var r1 = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + (CODE[from] || from) + '&tl=' + (CODE[to] || to) + '&q=' + encodeURIComponent(chunk[k]), { signal: TO(7000) }); var j1 = r1.ok ? await r1.json() : null; out[i + k] = j1 ? (j1[0] || []).map(function (x) { return x[0] || '' }).join('').trim() || null : null }
      } catch (e) { }
      i += chunk.length;
    }
    return out;
  }
  async function mymemory(line, from, to) {
    try { var r = await fetch('https://api.mymemory.translated.net/get?langpair=' + (CODE[from] || from) + '|' + (CODE[to] || to) + '&q=' + encodeURIComponent(line.slice(0, 480)), { signal: TO(7000) }); if (!r.ok) return null; var j = await r.json(); if (j.quotaFinished) return null; var t = j.responseData && j.responseData.translatedText; return t && !/MYMEMORY WARNING|INVALID/i.test(t) ? t : null } catch (e) { return null }
  }
  async function translate(lines, from, to, glo) {
    var res = new Array(lines.length).fill(null), todo = [];
    lines.forEach(function (l, i) { var k = from + '>' + to + ':' + l; if (cache[k]) { res[i] = cache[k]; return } var x = exact(l, glo, to); if (x != null) { res[i] = x; stat.glossary++; return } todo.push(i) });
    if (!todo.length || from === to) return res;
    var P = todo.map(function (i) { return protect(lines[i], glo, to) }), src = P.map(function (p) { return p.t });
    var got = await device(src, from, to), used = 'device';
    if (!got) { got = await google(src, from, to); used = 'google' }
    for (var n = 0; n < todo.length; n++) {
      var t = got && got[n]; if (!t) { t = await mymemory(src[n], from, to); if (t) stat.mymemory++ } else stat[used]++;
      if (t) { t = restore(t, P[n].m); if (/\[\d+\]/.test(t)) t = null }
      if (!t) stat.failed++; else cache[from + '>' + to + ':' + lines[todo[n]]] = t;
      res[todo[n]] = t || null;
    }
    return res;
  }
  window.VXMT = { translate: translate, stats: function () { return Object.assign({}, stat) } };
})();
