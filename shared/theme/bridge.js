/* VERTEX · Theme bridge (VX-040). Connects the owner's Theme project (github.com/danialmor/theme, served at danialmor.github.io/theme/v1)
   to every VERTEX page. Choice is per browser: localStorage vxThemeRepo = {light:'ice'|…|'', dark:'aurora'|…|''}; empty = VERTEX's own look.
   VERTEX keeps its own light/dark switch (html[data-theme]); the bridge tells the Theme engine which side to paint (Theme.setDark).
   The adapter (shared/theme/adapter.css) maps the Theme tokens (--t-*) onto VERTEX tokens only while html[data-vxt] is set. */
(function () {
  if (window.VXTHEME) return;
  var BASE = 'https://danialmor.github.io/theme/v1/', me = document.currentScript, ROOT = me ? new URL('../../', me.src).href : '/';
  var LIGHT = [['ice', 'Ice'], ['candy', 'Candy'], ['cacao', 'Cacao'], ['lagoon', 'Lagoon']], DARK = [['obsidian', 'Obsidian (pure black)'], ['onyx', 'Onyx (pure black, violet)'], ['aurora', 'Aurora'], ['midnight', 'Midnight plum']];
  var get = function () { var d = { light: 'ice', dark: 'obsidian' }; try { var x = JSON.parse(localStorage.getItem('vxThemeRepo') || 'null'); if (x && typeof x === 'object') { if (!x.light) x.light = d.light; if (!x.dark) x.dark = d.dark; return x } } catch (e) { } return d };
  var cfg = get(), el = document.documentElement, ready = null;
  var isDark = function () { return el.getAttribute('data-theme') === 'dark' };
  var on = function () { var id = isDark() ? cfg.dark : cfg.light; return !!id && id !== 'vertex' };   /* 'vertex' = VERTEX's own original look, chosen on purpose */
  function load() {
    if (ready) return ready;
    ready = new Promise(function (res) {
      var a = document.createElement('link'); a.rel = 'stylesheet'; a.href = BASE + 'theme.css'; document.head.appendChild(a);
      var b = document.createElement('link'); b.rel = 'stylesheet'; b.href = ROOT + 'shared/theme/adapter.css?v=3'; document.head.appendChild(b);
      var s = document.createElement('script'); s.src = BASE + 'theme.js'; s.onload = function () { res(window.Theme || null) }; s.onerror = function () { res(null) }; document.head.appendChild(s);
    });
    return ready;
  }
  function sync() {
    if (!on()) { el.removeAttribute('data-vxt'); el.classList.remove('vxt-wait'); return }
    load().then(function (T) {
      if (!T) { el.removeAttribute('data-vxt'); el.classList.remove('vxt-wait'); return }
      try { if (!sync.inited) { T.init({ light: cfg.light || 'ice', dark: cfg.dark || 'aurora', mode: 'auto' }); sync.inited = 1 } T.use(isDark() ? (cfg.dark || 'aurora') : (cfg.light || 'ice')); T.setDark(isDark()) } catch (e) { }
      if (on()) el.setAttribute('data-vxt', isDark() ? cfg.dark : cfg.light); else el.removeAttribute('data-vxt');
      requestAnimationFrame(function () { el.classList.remove('vxt-wait') });
    });
  }
  new MutationObserver(sync).observe(el, { attributes: true, attributeFilter: ['data-theme'] });
  window.VXTHEME = {
    LIGHT: LIGHT, DARK: DARK, get: get,
    set: function (side, id) { cfg = get(); cfg[side] = id || (side === 'dark' ? 'obsidian' : 'ice'); try { localStorage.setItem('vxThemeRepo', JSON.stringify(cfg)) } catch (e) { } sync(); try { window.dispatchEvent(new CustomEvent('vx-theme', { detail: cfg })) } catch (e) { } },
    lab: 'https://danialmor.github.io/theme/'
  };
  addEventListener('storage', function (e) { if (e.key === 'vxThemeRepo') { cfg = get(); sync() } });
  sync();
})();
