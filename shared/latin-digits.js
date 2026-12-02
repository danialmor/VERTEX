/* VERTEX · Latin digits everywhere (owner rule 2026-12-02): any Persian (۰–۹) or Arabic-Indic (٠–٩) digit in text,
   attributes or inputs is rewritten to 0–9, whatever the page language. Also inside same-origin iframes. */
(function () {
  'use strict';
  var RX = /[۰-۹٠-٩]/, RXG = /[۰-۹٠-٩]/g;
  function conv(c) { var k = c.charCodeAt(0); return String(k - (k >= 0x6F0 ? 0x6F0 : 0x660)); }
  function fix(s) { return s.replace(RXG, conv); }
  function walk(n) {
    if (n.nodeType === 3) { if (RX.test(n.nodeValue)) n.nodeValue = fix(n.nodeValue); return; }
    if (n.nodeType !== 1 || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
    if ((n.tagName === 'INPUT' || n.tagName === 'TEXTAREA') && n.value && RX.test(n.value)) n.value = fix(n.value);
    ['placeholder', 'title', 'aria-label', 'value'].forEach(function (a) { var v = n.getAttribute(a); if (v && RX.test(v)) n.setAttribute(a, fix(v)); });
    if (n.tagName === 'IFRAME') { try { var d = n.contentDocument; if (d) hook(d); n.addEventListener('load', function () { try { hook(n.contentDocument); } catch (e) {} }); } catch (e) {} }
    for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  function hook(doc) {
    if (!doc || doc.__vxLatin || !doc.documentElement) return; doc.__vxLatin = 1;
    walk(doc.documentElement);
    new (doc.defaultView || window).MutationObserver(function (ms) { ms.forEach(function (m) {
      if (m.type === 'characterData') { if (RX.test(m.target.nodeValue)) m.target.nodeValue = fix(m.target.nodeValue); }
      else if (m.type === 'attributes') { var v = m.target.getAttribute(m.attributeName); if (v && RX.test(v)) m.target.setAttribute(m.attributeName, fix(v)); }
      else m.addedNodes.forEach(walk);
    }); }).observe(doc.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'value'] });
    doc.addEventListener('input', function (e) { var t = e.target; if (t && typeof t.value === 'string' && RX.test(t.value)) { var p = t.selectionStart; t.value = fix(t.value); try { t.setSelectionRange(p, p); } catch (x) {} } }, true);
  }
  window.VXLatinDigits = hook;
  if (document.documentElement) hook(document);
  document.addEventListener('DOMContentLoaded', function () { walk(document.documentElement); });
})();
