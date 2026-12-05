/* VX-099 · shared project work data for msp-bi (desktop + phone /m/).
   1) In-progress activity progress: cloud doc "msp-work" (namespaced per subscription by shared/cloud.js).
      Shape: {t, e:{ "<code>|<wbs or name>": [{d:"YYYY-MM-DD", pc, by, n, w, ts}] }} — one entry per activity per day (same day = overwrite).
   2) Project files (drawings, PDFs, any document): cloud file site "msp-docs" (+ "-<tenant>"), file names "<code>__<original name>".
   Both the phone (Report › Progress, Downloads) and the desktop (Project Control › In-progress work, Upload › Project files) use this. */
(function () {
  'use strict';
  if (window.VXWORK) return;
  var KEY = 'vxWork', D = { t: 0, e: {} }, listeners = [];
  try { var c = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c && c.e) D = c } catch (e) { }
  function C() { return window.VX_CLOUD || null }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(D)) } catch (e) { } listeners.forEach(function (f) { try { f() } catch (e) { } }); try { document.dispatchEvent(new Event('vx:work')) } catch (e) { } }
  function merge(a, b) { var out = { t: Math.max(a.t || 0, b.t || 0), e: {} }; [a.e || {}, b.e || {}].forEach(function (E) { Object.keys(E).forEach(function (k) { var m = {}; (out.e[k] || []).concat(E[k] || []).forEach(function (x) { var o = m[x.d]; if (!o || (x.ts || 0) >= (o.ts || 0)) m[x.d] = x }); out.e[k] = Object.keys(m).sort().map(function (d) { return m[d] }) }) }); return out }
  function load() { var c = C(); if (!c || !c.getDoc) return Promise.resolve(D); return c.getDoc('msp-work').then(function (d) { if (d && d.e) { D = merge(D, d); keep() } return D }).catch(function () { return D }) }
  function save(tries) { var c = C(); if (!c || !c.putDoc) return Promise.resolve(false); tries = tries || 0;
    return c.getDoc('msp-work').catch(function () { return null }).then(function (r) { var base = r && r.e ? r : { t: 0, e: {} }; D = merge(base, D); D.t = Date.now(); return c.putDoc('msp-work', D, base.t || undefined) })
      .then(function () { keep(); return true }).catch(function (e) { if (e && e.conflict && tries < 3) return save(tries + 1); keep(); return false }) }
  function k(code, w) { return String(code) + '|' + String(w) }
  var api = {
    load: load,
    on: function (f) { listeners.push(f) },
    key: k,
    hist: function (code, w) { return (D.e[k(code, w)] || []).slice() },
    last: function (code, w) { var h = D.e[k(code, w)]; return h && h.length ? h[h.length - 1] : null },
    of: function (code) { var p = String(code) + '|', out = []; Object.keys(D.e).forEach(function (key) { if (key.indexOf(p) === 0) { var h = D.e[key]; out.push({ key: key, w: key.slice(p.length), hist: h, last: h[h.length - 1] }) } }); return out },
    put: function (code, w, pc, meta) { meta = meta || {}; var key = k(code, w), h = D.e[key] = D.e[key] || [], d = meta.d || today(), x = { d: d, pc: Math.max(0, Math.min(100, Math.round(+pc || 0))), by: meta.by || '', n: meta.n || '', w: meta.ww || '', ts: Date.now() };
      var i = h.findIndex(function (y) { return y.d === d }); if (i >= 0) h[i] = x; else { h.push(x); h.sort(function (a, b) { return a.d < b.d ? -1 : 1 }) } keep(); return save() },
    today: today,
    /* project files */
    site: function () { var c = C(), t = c && c.tenant ? c.tenant() : ''; return t ? 'msp-docs-' + t : 'msp-docs' },
    docs: function (code) { var c = C(); if (!c || !c.listFiles) return Promise.resolve([]); var p = String(code) + '__';
      return c.listFiles(api.site()).then(function (F) { return F.filter(function (f) { return String(f.name).indexOf(p) === 0 }).map(function (f) { return Object.assign({}, f, { label: f.name.slice(p.length), url: c.fileUrl(api.site(), f.name) }) }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0) }) }) },
    upload: function (code, file, onp) { var c = C(); if (!c || !c.putFile) return Promise.reject(new Error('Online storage is not available'));
      var safe = String(file.name).replace(/[\\/#?]+/g, '_'), f = new File([file], String(code) + '__' + safe, { type: file.type || 'application/octet-stream' });
      return c.putFileP ? c.putFileP(api.site(), f, onp) : c.putFile(api.site(), f) },
    remove: function (name) { var c = C(); return c && c.delFile ? c.delFile(api.site(), name) : Promise.resolve() }
  };
  window.VXWORK = api;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
  setInterval(load, 60000);
})();
