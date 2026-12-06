/* VERTEX · personal display settings in the user profile (VX-040).
   One reference for every person: light/dark (vx.theme), Project Control display settings (dsDisp2) and the Theme-project choice
   (vxThemeRepo) are saved in the user's own record (/me/profile → prefs) and restored on every page and every device after sign-in. */
(function () {
  if (window.VXPREFS) return;
  var me = document.currentScript, ROOT = me ? new URL('../', me.src).href : '/', LS = window.localStorage, KEYS = ['vx.theme', 'dsDisp2', 'vxThemeRepo', 'vx.lang', 'vx.cal', 'vxTabsOff', 'vxMotion', 'vxCols', 'vxMine', 'lvColors5'];
  var tok = function () { try { return LS.getItem('hub.token') || '' } catch (e) { return '' } };
  var sess = function () { try { return JSON.parse(LS.getItem('vxSess') || sessionStorage.getItem('vxSess') || 'null') } catch (e) { return null } };
  if (!tok() || !sess()) return;
  var api = function (m, b) { return fetch(ROOT + 'api/v1/me' + (m === 'PATCH' ? '/profile' : ''), { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok() }, body: b ? JSON.stringify(b) : undefined, cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw Error(j && j.error || 'HTTP ' + r.status); return j }) }) };
  var raw = Storage.prototype.setItem, stamp = function () { return +(LS.getItem('vxPrefsT') || 0) }, snap = function () { var o = { t: Date.now() }; KEYS.forEach(function (k) { var v = LS.getItem(k); if (v != null) o[k] = v }); return o };
  var timer = 0, pulling = true, name = '';
  function push() { clearTimeout(timer); timer = setTimeout(function () { var o = snap(); raw.call(LS, 'vxPrefsT', String(o.t)); api('PATCH', { name: name || undefined, prefs: JSON.stringify(o) }).catch(function () { }) }, 1500) }
  var wrapped = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { wrapped.call(this, k, v); if (this === LS && !pulling && (KEYS.indexOf(k) >= 0 || ['dsTheme', 'tsuba.theme', 'vx.fm.theme'].indexOf(k) >= 0)) push() };
  try { new MutationObserver(function () { if (!pulling) push() }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }) } catch (e) { }
  function apply(P) {
    var changed = false; KEYS.forEach(function (k) { if (P[k] != null && LS.getItem(k) !== P[k]) { raw.call(LS, k, P[k]); changed = true } });
    raw.call(LS, 'vxPrefsT', String(P.t || Date.now()));
    if (P['vx.theme']) { document.documentElement.setAttribute('data-theme', P['vx.theme']); var s0 = sess(); if (s0 && s0.u) raw.call(LS, 'vx.theme:' + s0.u, P['vx.theme']) }
    if (changed) { try { var g = 'vxPrefsR' + P.t; if (!sessionStorage.getItem(g)) { sessionStorage.setItem(g, '1'); location.reload() } } catch (e) { } }
  }
  var go = function () {
    api('GET').then(function (r) {
      var u = r.user || {}, pr = r.profile || u.profile || {}; name = u.name || '';
      var P = null; try { P = pr.prefs ? JSON.parse(pr.prefs) : null } catch (e) { }
      if (P && (P.t || 0) > stamp()) apply(P); else if (!P && KEYS.some(function (k) { return LS.getItem(k) != null })) { pulling = false; push() }
    }).catch(function () { }).then(function () { pulling = false });
  };
  if (document.readyState === 'complete') setTimeout(go, 300); else addEventListener('load', function () { setTimeout(go, 300) });
  window.VXPREFS = { push: push };
})();
