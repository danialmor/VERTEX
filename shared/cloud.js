/* VERTEX Cloud client — the ecosystem's online store on Cloudflare (Worker + KV, see cloud/worker.js).
   No key in the browser: the Worker holds the storage. Every page and every device reads/writes the same data.
   URL: set CLOUD below after deploying the Worker (or localStorage.vxCloud for tests). */
(function () {
  var CLOUD = 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev'; // VERTEX Cloud (Cloudflare Worker, cloud/)
  try { CLOUD = localStorage.getItem('vxCloud') || CLOUD } catch (e) { }
  CLOUD = String(CLOUD || '').replace(/\/+$/, '');
  var who = function () { try { var s = JSON.parse(localStorage.getItem('vxSess') || sessionStorage.getItem('vxSess') || 'null'); return (s && s.u) || '' } catch (e) { return '' } };
  var _f = window.fetch.bind(window);
  function req(path, o) { o = o || {}; o.headers = Object.assign({ 'X-By': who() }, o.headers || {}); o.cache = 'no-store'; return _f(CLOUD + path, o) }
  var WS = {};
  var C = {
    url: CLOUD, on: !!CLOUD,
    ready: null,
    async getDoc(name) { var r = await req('/doc/' + encodeURIComponent(name)); if (r.status === 404) return null; if (!r.ok) { var dt = ''; try { dt = (await r.json()).detail || '' } catch (x) { } if (/limit exceeded/i.test(dt)) { try { localStorage.setItem('vxCloudFull', new Date().toISOString().slice(0, 10)) } catch (x) { } throw new Error('daily write limit of the free cloud reached — saved on this device, sent automatically after 03:30 Tehran') } throw new Error('cloud ' + r.status) } return r.json() },
    putDoc: function (name, obj, ifT) { var body = JSON.stringify(obj), L = WS[name] || (WS[name] = {}), key = body.replace(/"t":\d+,?/g, '');
      if (key === L.last) return Promise.resolve({ ok: true, t: L.t || Date.now(), same: true });
      var wait = name === 'vertex' ? 0 : Math.max(0, (L.at || 0) + 30000 - Date.now());
      if (!wait && !L.p) return C._put(name, obj, ifT).then(function (j) { L.at = Date.now(); L.last = key; L.t = j && j.t; return j });
      L.nx = [obj, ifT]; if (!L.p) L.p = new Promise(function (res, rej) { setTimeout(function () { var a = L.nx; L.p = null; L.nx = null; C._put(name, a[0], a[1]).then(function (j) { L.at = Date.now(); L.last = JSON.stringify(a[0]).replace(/"t":\d+,?/g, ''); L.t = j && j.t; res(j) }, rej) }, wait || 30000) }); return L.p },
    async _put(name, obj, ifT) { var h = { 'Content-Type': 'application/json' }; if (ifT != null && C.ver >= 1.2) h['X-If-T'] = String(ifT); var r = await req('/doc/' + encodeURIComponent(name), { method: 'PUT', headers: h, body: JSON.stringify(obj) }); if (r.status === 409) { var e = new Error('conflict'); e.conflict = true; throw e } if (!r.ok) throw new Error('cloud ' + r.status); return r.json() },
    async listFiles(site) { var r = await req('/files/' + site); if (!r.ok) throw new Error('cloud ' + r.status); return (await r.json()).files || [] },
    async putFile(site, file) { var r = await req('/files/' + site + '/' + encodeURIComponent(file.name), { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream' }, body: file }); var j = {}; try { j = await r.json() } catch (e) { } if (!r.ok) throw new Error(j.error || ('cloud ' + r.status)); return j },
    // Upload with progress (XMLHttpRequest gives upload progress; fetch does not). onp(loaded,total)
    putFileP(site, file, onp) { return new Promise(function (res, rej) { var x = new XMLHttpRequest(); x.open('PUT', CLOUD + '/files/' + site + '/' + encodeURIComponent(file.name)); x.setRequestHeader('Content-Type', 'application/octet-stream'); x.setRequestHeader('X-By', who());
      x.upload.onprogress = function (e) { if (onp && e.lengthComputable) onp(e.loaded, e.total) }; x.onload = function () { var j = {}; try { j = JSON.parse(x.responseText) } catch (e) { } x.status >= 200 && x.status < 300 ? res(j) : rej(new Error(j.error || ('cloud ' + x.status))) }; x.onerror = function () { rej(new Error('network')) }; file.arrayBuffer().then(function (b) { x.send(b) }, rej) }) },
    fileUrl(site, name) { return CLOUD + '/files/' + site + '/' + encodeURIComponent(name) },
    async getFile(site, name) { var r = await req('/files/' + site + '/' + encodeURIComponent(name)); if (!r.ok) throw new Error('cloud ' + r.status); return r.blob() },
    async delFile(site, name) { var r = await req('/files/' + site + '/' + encodeURIComponent(name), { method: 'DELETE' }); if (!r.ok) throw new Error('cloud ' + r.status); return true }
  };
  /* Per-subscription store (feature VX-014): the Project Control dashboard of each subscription has its own docs and files.
     Ecosystem admin / head office: docs "msp-<name>", files site "msp-bi". Subscription T002: docs "msp-t002-<name>", files site "msp-bi-t002". */
  C.tenant = function () { try { var s = JSON.parse(localStorage.getItem('vxSess') || sessionStorage.getItem('vxSess') || 'null'); return s && s.role !== 'admin' && s.tc ? String(s.tc).toLowerCase().replace(/[^a-z0-9]/g, '') : '' } catch (e) { return '' } };
  /* VX-166 each subscription has its own space: msp-* documents AND the AI log are kept per subscription */
  var nsDoc = function (n) { var t = C.tenant(); if (t && (n === 'ai-log' || n === 'ai-kb')) return 'msp-' + t + '-' + n; return t && /^msp-/.test(n) && n.indexOf('msp-' + t + '-') !== 0 ? 'msp-' + t + '-' + n.slice(4) : n };
  var nsSite = function (s) { var t = C.tenant(); return t && s === 'msp-bi' ? 'msp-bi-' + t : s };
  C.getDocGlobal = C.getDoc;   /* un-namespaced read, for one-time moves into a subscription's space */
  ['getDoc', 'putDoc'].forEach(function (k) { var f = C[k]; C[k] = function (n) { var a = [].slice.call(arguments); a[0] = nsDoc(n); return f.apply(C, a) } });
  // VX-204: direct write for project schedules — no 30 s queue and no 'same as last time' skip, so errors always reach the page
  C.putDocNow = function (n, obj, ifT) { return C._put(nsDoc(n), obj, ifT) };
  ['listFiles', 'putFile', 'putFileP', 'fileUrl', 'getFile', 'delFile'].forEach(function (k) { var f = C[k]; C[k] = function (s) { var a = [].slice.call(arguments); a[0] = nsSite(s); return f.apply(C, a) } });
  C.ready = C.on ? _f(CLOUD + '/health', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null }).then(function (j) { C.up = !!(j && j.ok && j.kv); C.ver = parseFloat((j && j.version) || '0'); return C.up }).catch(function () { C.up = false; return false }) : Promise.resolve(false);
  window.VX_CLOUD = C;
})();
