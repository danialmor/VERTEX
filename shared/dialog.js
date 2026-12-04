/* VERTEX · themed dialogs (VX-050). One floating box for every question in the ecosystem, in place of the browser's own
   alert / confirm / prompt boxes (grey, unthemed, "danialmor.github.io says").
   Loaded on every page by shared/auth.js. Two ways to use it:
   1) New code: await VXD.confirm(text) → true/false · await VXD.prompt(text, value) → string|null · await VXD.alert(text).
   2) Old code that still calls window.confirm / window.prompt / window.alert keeps working unchanged (root fix, ~90 call sites):
      - alert(text) just shows the themed box.
      - confirm/prompt inside a user action (click, submit, key, change): the themed box opens and the call returns "no" for now;
        when the person answers OK, the same action is replayed once and the call returns that answer immediately.
        Cancel does nothing more (same result as pressing Cancel on the old box).
      - outside a user action (timers, page unload) the browser's own box is still used, because there is nothing to replay.
   Look: theme tokens only (glass/card, line, ink, primary, radius) — follows light/dark and the Theme project. */
(function () {
  'use strict';
  if (window.VXD) return;
  var N = { alert: window.alert.bind(window), confirm: window.confirm.bind(window), prompt: window.prompt.bind(window) };
  var CSS = '#vxd{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.32);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);animation:vxdIn .14s ease-out}'
    + '#vxd .b{width:min(420px,100%);box-sizing:border-box;display:grid;gap:14px;padding:18px;border-radius:var(--rad,var(--r,18px));border:1px solid var(--line,var(--t-line,rgba(127,127,127,.25)));'
    + 'background:var(--card,var(--glass,var(--t-surface,Canvas)));color:var(--ink,var(--txt,var(--t-ink,CanvasText)));box-shadow:var(--shadow,0 20px 60px rgba(0,0,0,.28));-webkit-backdrop-filter:blur(var(--g-blur,18px));backdrop-filter:blur(var(--g-blur,18px));font:inherit;font-size:14px;line-height:1.7}'
    + '#vxd .t{white-space:pre-wrap;overflow-wrap:anywhere;max-height:50vh;overflow:auto}'
    + '#vxd input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid var(--line,var(--t-line,rgba(127,127,127,.3)));background:transparent;color:inherit;font:inherit;outline:none}'
    + '#vxd input:focus{border-color:var(--primary,var(--blue,var(--t-accent,#2f78c4)))}'
    + '#vxd .r{display:flex;gap:8px;justify-content:flex-end}'
    + '#vxd button{min-width:84px;height:38px;padding:0 16px;border-radius:12px;font:inherit;font-weight:600;cursor:pointer;border:1px solid var(--line,var(--t-line,rgba(127,127,127,.3)));background:transparent;color:inherit}'
    + '#vxd button.ok{border-color:transparent;background:var(--primary,var(--blue,var(--t-accent,#2f78c4)));color:var(--on-primary,var(--t-on-accent,#fff))}'
    + '@keyframes vxdIn{from{opacity:0}to{opacity:1}}';
  function css() { if (document.getElementById('vxdCss')) return; var s = document.createElement('style'); s.id = 'vxdCss'; s.textContent = CSS; (document.head || document.documentElement).appendChild(s) }
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) };
  var Q = [], busy = false;
  function open(kind, text, val) {
    return new Promise(function (res) { Q.push({ kind: kind, text: text, val: val, res: res }); next() });
  }
  function next() {
    if (busy || !Q.length || !document.body) return; busy = true; css();
    var q = Q.shift(), w = document.createElement('div'); w.id = 'vxd'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = '<form class="b" dir="auto"><div class="t" dir="auto">' + esc(q.text) + '</div>'
      + (q.kind === 'prompt' ? '<input dir="auto" autocomplete="off" value="' + esc(q.val == null ? '' : q.val) + '">' : '')
      + '<div class="r">' + (q.kind === 'alert' ? '' : '<button type="button" class="no">Cancel</button>') + '<button type="submit" class="ok">OK</button></div></form>';
    var prev = document.activeElement, f = w.querySelector('form'), inp = w.querySelector('input');
    var done = function (v) { w.remove(); document.removeEventListener('keydown', key, true); busy = false; try { prev && prev.focus && prev.focus() } catch (e) { } q.res(v); setTimeout(next, 0) };
    var no = function () { done(q.kind === 'prompt' ? null : q.kind === 'confirm' ? false : undefined) };
    var key = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); no() } };
    f.onsubmit = function (e) { e.preventDefault(); done(q.kind === 'prompt' ? inp.value : q.kind === 'confirm' ? true : undefined) };
    var nb = w.querySelector('.no'); if (nb) nb.onclick = no;
    w.addEventListener('mousedown', function (e) { if (e.target === w) no() });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(w); setTimeout(function () { if (inp) { inp.focus(); inp.select() } else w.querySelector('.ok').focus() }, 0);
  }
  window.VXD = {
    alert: function (t) { return open('alert', t) },
    confirm: function (t) { return open('confirm', t) },
    prompt: function (t, v) { return open('prompt', t, v) }
  };

  /* ── drop-in replacement for the old sync calls ──
     One action can ask several questions in a row (e.g. a name, then "sure?"): answers are kept in order and the action is
     replayed with all answers so far; each replay consumes them in the same order, then asks the next one. */
  var LAST = null, RUN = null;   // LAST = the user action being handled; RUN = {a, list, i} while a replay is running
  ['click', 'submit', 'change', 'keydown', 'contextmenu', 'dblclick'].forEach(function (t) {
    document.addEventListener(t, function (e) { if (e.isTrusted && !(e.target && e.target.closest && e.target.closest('#vxd'))) { LAST = { type: t, el: e.target, key: e.key, t: Date.now() }; RUN = null } }, true);
  });
  function replay(a) {
    var el = a.el; if (!el || !el.isConnected) return false;
    if (a.type === 'submit') { var fm = el.closest ? el.closest('form') || el : el; if (fm.requestSubmit) fm.requestSubmit(); else fm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); return true }
    if (a.type === 'change') { el.dispatchEvent(new Event('change', { bubbles: true })); return true }
    if (a.type === 'keydown') { el.dispatchEvent(new KeyboardEvent('keydown', { key: a.key, bubbles: true, cancelable: true })); return true }
    el.dispatchEvent(new MouseEvent(a.type, { bubbles: true, cancelable: true, view: window })); return true;
  }
  function sync(kind, text, val) {
    text = String(text == null ? '' : text);
    if (RUN && RUN.live && RUN.i < RUN.list.length) { var x = RUN.list[RUN.i++]; if (x.kind === kind && x.text === text) return x.v; RUN = null }   // replay: answer at once
    var run = RUN && RUN.live ? RUN : null, a = run ? run.a : LAST; LAST = null;
    if (!a || (!run && Date.now() - a.t > 8000) || !document.body) return N[kind](text, val);   // no user action to replay → browser box
    var list = run ? run.list.slice(0, run.i) : [];
    open(kind, text, val).then(function (v) {
      if (kind === 'confirm' ? !v : v === null) return;   // Cancel: nothing more, the action already stopped
      list.push({ kind: kind, text: text, v: v }); RUN = { a: a, list: list, i: 0, live: true };
      try { if (!replay(a)) RUN = null } finally { if (RUN) RUN.live = false }
    });
    return kind === 'confirm' ? false : null;
  }
  window.alert = function (t) { if (!document.body) return N.alert(t); open('alert', t) };
  window.confirm = function (t) { return sync('confirm', t) };
  window.prompt = function (t, v) { return sync('prompt', t, v) };
})();
