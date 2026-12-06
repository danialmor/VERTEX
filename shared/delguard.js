/* VX-103 · delete guard (ecosystem-wide).
   Every delete on a page that loads this file needs the subscription's "admin delete password" (set by the owner in
   Control panel › Dashboard access). Without a password set, the person must type DELETE.
   Root hooks, so no single delete button can skip it:
   - window.confirm(...) for any delete/remove question is answered by a password prompt (sync, works on iPad Safari);
   - VX_CLOUD.delFile(...) asks too, unless a delete was confirmed in the last 2 minutes.
   The password is checked against a salted SHA-256 (tenant code + ':' + password) carried in the session (vxSess.dh). */
(function () {
  'use strict';
  if (window.VXDEL) return;
  function sha256(str) { // compact synchronous SHA-256 (UTF-8)
    var b = unescape(encodeURIComponent(str)), K = [], H = [], i, j, w = [], l = b.length * 8, P = function (n) { for (var f = 2; f * f <= n; f++) if (n % f === 0) return 0; return 1 }, frac = function (x) { return ((x - Math.floor(x)) * 4294967296) | 0 };
    for (i = 2, j = 0; j < 64; i++) if (P(i)) { if (j < 8) H[j] = frac(Math.pow(i, 1 / 2)); K[j++] = frac(Math.pow(i, 1 / 3)) }
    b += '\x80'; while (b.length % 64 - 56) b += '\x00';
    for (i = 0; i < b.length; i++) { j = b.charCodeAt(i); w[i >> 2] |= j << ((3 - i) % 4) * 8 }
    w[w.length] = (l / 4294967296) | 0; w[w.length] = l;
    for (j = 0; j < w.length;) { var W = w.slice(j, j += 16), o = H.slice(0); for (i = 0; i < 64; i++) { var a = H[0], e = H[4], R = function (x, n) { return (x >>> n) | (x << (32 - n)) };
      if (i >= 16) { var w15 = W[i - 15], w2 = W[i - 2]; W[i] = (W[i - 16] + (R(w15, 7) ^ R(w15, 18) ^ (w15 >>> 3)) + W[i - 7] + (R(w2, 17) ^ R(w2, 19) ^ (w2 >>> 10))) | 0 }
      var t1 = H[7] + (R(e, 6) ^ R(e, 11) ^ R(e, 25)) + ((e & H[5]) ^ (~e & H[6])) + K[i] + W[i], t2 = (R(a, 2) ^ R(a, 13) ^ R(a, 22)) + ((a & H[1]) ^ (a & H[2]) ^ (H[1] & H[2]));
      H = [(t1 + t2) | 0].concat(H); H[4] = (H[4] + t1) | 0; H.length = 8 } for (i = 0; i < 8; i++) H[i] = (H[i] + o[i]) | 0 }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8) }).join('');
  }
  function sess() { try { return JSON.parse(localStorage.getItem('vxSess') || sessionStorage.getItem('vxSess') || 'null') || {} } catch (e) { return {} } }
  var okUntil = 0, nativeConfirm = window.confirm.bind(window), nativePrompt = window.prompt.bind(window);
  function check(what) {
    if (Date.now() < okUntil) return true;
    var S = sess(), dh = S.dh || '', tc = S.tc || '';
    var q = (what ? what + '\n\n' : '') + (dh ? 'Enter the admin delete password to continue.' : 'Type DELETE to confirm. (Ask the subscription owner to set an admin delete password in the control panel.)');
    var v = nativePrompt(q, ''); if (v == null) return false; v = String(v).trim();
    var ok = dh ? sha256(String(tc).toLowerCase() + ':' + v) === dh : v.toUpperCase() === 'DELETE';
    if (!ok) { try { (window.toast || alert)(dh ? 'Wrong delete password — nothing was deleted.' : 'Not confirmed — nothing was deleted.') } catch (e) { } return false }
    okUntil = Date.now() + 120000; return true;
  }
  var DEL = /\b(delete|deleted|remove|removed|discard|erase|clear all)\b|حذف|پاک/i;
  window.confirm = function (msg) { return DEL.test(String(msg || '')) ? check(String(msg || '')) : nativeConfirm(msg) };
  function hook() { var C = window.VX_CLOUD; if (!C || !C.delFile || C.__del) return !!(C && C.__del); C.__del = 1; var d = C.delFile.bind(C);
    C.delFile = function (site, name) { if (!check('Delete file "' + String(name).replace(/^\d+__/, '') + '"?')) return Promise.reject(new Error('not-confirmed')); return d.apply(null, arguments) }; return true }
  if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 100) clearInterval(iv) }, 50) }
  window.VXDEL = { check: check, sha256: sha256, hash: function (tc, pin) { return sha256(String(tc).toLowerCase() + ':' + String(pin).trim()) } };
})();
