/* VERTEX · Theme card (VX-048). The only place to choose a theme: a floating card that embeds the Theme project itself
   (github.com/danialmor/theme, its own demos, templates, colours and fonts). Choosing "Use" there applies the theme to every
   VERTEX platform (through shared/theme/bridge.js) and saves it to the person's profile (shared/prefs.js).
   Open from #themeBtn, [data-vxthemecard], or window.VXTHEMECARD.open(). */
(function () {
  if (window.VXTHEMECARD) return;
  var LAB = 'https://danialmor.github.io/theme/', el = document.documentElement, box = null, t0 = 0;
  var css = '#vxtc{position:fixed;z-index:9001;inset-block:14px;inset-inline-end:14px;width:min(720px,calc(100vw - 28px));display:none;flex-direction:column;border-radius:22px;overflow:hidden;background:var(--t-surface,var(--glass2,#fff));color:var(--t-ink,var(--ink,#111));border:1px solid var(--t-line,var(--line,#ddd));box-shadow:0 24px 70px rgba(0,0,0,.3)}#vxtc.on{display:flex}'
    + '#vxtc .hd{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid var(--t-line,var(--line,#ddd))}#vxtc .hd b{font-size:15px}#vxtc .hd .sp{flex:1}#vxtc .hd button,#vxtc .hd a{height:32px;padding:0 12px;border-radius:999px;border:1px solid var(--t-line,var(--line,#ccc));background:transparent;color:inherit;font:inherit;font-size:13px;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}'
    + '#vxtc .hd button.on{background:var(--t-ink,#111);color:var(--t-bg,#fff);border-color:transparent}#vxtc .hd .x{width:32px;padding:0;justify-content:center;font-size:18px}#vxtc .ms{font-size:12px;opacity:.75}#vxtc iframe{flex:1;width:100%;border:0;background:#fff}';
  function build() {
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'vxtc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Themes');
    box.innerHTML = '<div class="hd"><b>Themes</b><span class="ms" data-ms></span><span class="sp"></span><button type="button" data-orig title="The original VERTEX design (warm gradient, no Theme project)">VERTEX original</button><button type="button" data-m="light">Light</button><button type="button" data-m="dark">Dark</button><a href="' + LAB + '" target="_blank" rel="noopener">Open full page ↗</a><button type="button" class="x" data-x aria-label="Close">×</button></div><iframe title="Theme project" loading="lazy"></iframe>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-x')) return close();
      if (b.hasAttribute('data-orig')) { var sd = el.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; if (window.VXTHEME) VXTHEME.set(sd, 'vertex'); var ms0 = box.querySelector('[data-ms]'); if (ms0) ms0.textContent = 'VERTEX original applied (' + sd + ') ✓'; b.classList.add('on'); return }
      if (b.dataset.m) { el.setAttribute('data-theme', b.dataset.m); try { localStorage.setItem('vx.theme', b.dataset.m) } catch (x) { } mark() }
    });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('on')) close() });
  }
  function mark() { if (!box) return; var d = el.getAttribute('data-theme') === 'dark'; try { var c = window.VXTHEME && VXTHEME.get(), ob = box.querySelector('[data-orig]'); if (ob) ob.classList.toggle('on', !!c && (d ? c.dark : c.light) === 'vertex') } catch (x) { }[].forEach.call(box.querySelectorAll('[data-m]'), function (b) { b.classList.toggle('on', (b.dataset.m === 'dark') === d) }) }
  function open() { if (!box) build(); var f = box.querySelector('iframe'); if (!f.src) { f.src = LAB + '?embed=vertex'; t0 = Date.now() } box.classList.add('on'); mark() }
  function close() { if (box) box.classList.remove('on') }
  addEventListener('message', function (e) {
    var m = e.data; if (!m || m.type !== 'theme:use' || !m.id || !box || !box.classList.contains('on')) return;
    if (Date.now() - t0 < 2500) return; /* the lab announces its own current theme while loading; only real choices count */
    var side = m.mode === 'dark' ? 'dark' : 'light';
    if (window.VXTHEME) VXTHEME.set(side, m.id);
    el.setAttribute('data-theme', side); try { localStorage.setItem('vx.theme', side) } catch (x) { } mark();
    var ms = box.querySelector('[data-ms]'); if (ms) ms.textContent = (m.name || m.id) + ' applied ✓';
  });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-vxthemecard]'); if (!a) return; e.preventDefault(); e.stopImmediatePropagation(); open() }, true);
  window.VXTHEMECARD = { open: open, close: close };
})();
