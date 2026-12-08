/* VERTEX · My profile panel (VX-047). Opens for every signed-in person (admin, subscription owner, ordinary user) from any avatar
   (.av, #av, [data-vxprofile]) on any platform. Photo/avatar, name, title, phone, language, calendar and the Theme-project themes.
   Saves to the person's own record (/me/profile); display choices also travel through shared/prefs.js. English source; the translator localises. */
(function () {
  if (window.VXPROFILE) return;
  var me = document.currentScript, ROOT = me ? new URL('../', me.src).href : '/', LS = window.localStorage;
  var tok = function () { try { return LS.getItem('hub.token') || '' } catch (e) { return '' } };
  var api = function (m, b) { return fetch(ROOT + 'api/v1/me' + (m === 'PATCH' ? '/profile' : ''), { method: m, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok() }, body: b ? JSON.stringify(b) : undefined, cache: 'no-store' }).then(function (r) { return r.json() }) };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) };
  var css = '#vxpf{position:fixed;inset:0;z-index:9000;display:none}#vxpf.on{display:block}#vxpf .bk{position:absolute;inset:0;background:rgba(0,0,0,.35);backdrop-filter:blur(3px)}'
    + '#vxpf .pn{position:absolute;top:12px;bottom:12px;inset-inline-end:12px;width:min(460px,calc(100vw - 24px));overflow:auto;border-radius:22px;background:var(--t-surface,var(--glass2,#fff));color:var(--t-ink,var(--ink,#111));border:1px solid var(--t-line,var(--line,#ddd));box-shadow:0 20px 60px rgba(0,0,0,.25);padding:20px;font:14px/1.5 inherit}'
    + '#vxpf h2{margin:0;font-size:18px}#vxpf h3{margin:18px 0 8px;font-size:13px;opacity:.75;font-weight:600}#vxpf .hd{display:flex;align-items:center;gap:12px}#vxpf .hd .x{margin-inline-start:auto;width:34px;height:34px;border-radius:50%;border:1px solid var(--t-line,#ddd);background:none;color:inherit;font-size:18px;cursor:pointer}'
    + '#vxpf .avg{display:grid;grid-template-columns:repeat(auto-fill,52px);gap:8px}#vxpf .avg button{width:52px;height:52px;padding:0;border-radius:50%;border:2px solid transparent;background:none;cursor:pointer}#vxpf .avg button.on{border-color:var(--t-accent,var(--brand,#2f78c4))}'
    + '#vxpf .avg img{width:44px;height:44px;border-radius:50%;object-fit:cover}#vxpf label{display:block;margin:8px 0 3px;font-size:12px;opacity:.75}#vxpf input{width:100%;box-sizing:border-box;padding:9px 12px;border-radius:12px;border:1px solid var(--t-line,#ccc);background:transparent;color:inherit;font:inherit}'
    + '#vxpf .op{display:grid;grid-template-columns:1fr 1fr;gap:6px}#vxpf .op button{padding:8px 10px;border-radius:12px;border:1px solid var(--t-line,#ccc);background:transparent;color:inherit;cursor:pointer;font:inherit;font-size:13px;text-align:start}#vxpf .op button.on{background:var(--t-accent,var(--brand,#2f78c4));border-color:transparent;color:#fff}'
    + '#vxpf .sv{margin-top:18px;width:100%;padding:11px;border-radius:14px;border:0;background:var(--t-ink,#111);color:var(--t-bg,#fff);font:600 14px inherit;cursor:pointer}#vxpf .ms{font-size:12px;opacity:.75;margin-top:8px;min-height:18px}#vxpf .up{font-size:12px;cursor:pointer;text-decoration:underline}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var box = document.createElement('div'); box.id = 'vxpf'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'My profile');
  box.innerHTML = '<div class="bk"></div><div class="pn"></div>'; (document.body || document.documentElement).appendChild(box);
  var U = null, P = {}, pick = '', photo = '', blob = null;
  var site = function () { return 'vxp-' + String((U && (U.ucode || U.code || U.id)) || 'x').toLowerCase().replace(/[^a-z0-9]/g, '') };
  var purl = function (p) { return p && window.VX_CLOUD ? VX_CLOUD.fileUrl(site(), p) + '?v=' + encodeURIComponent(P.photo_t || p) : '' };
  var CAL_READY = ['persian', 'gregory'];   // VX-056: only these are complete everywhere; others are shown switched off until added
  function opts(list, cur, attr) { return '<div class="op">' + list.map(function (x) { var off = attr === 'data-cal' && CAL_READY.indexOf(x[0]) < 0; return '<button type="button" class="' + (x[0] === cur ? 'on' : '') + '" ' + (off ? 'disabled title="Coming in a future version" style="opacity:.4;cursor:not-allowed"' : attr + '="' + x[0] + '"') + '>' + esc(x[1]) + (off ? ' · soon' : '') + '</button>' }).join('') + '</div>' }
  function draw() {
    var nm = (U && U.name) || '', L = (window.VXAV && VXAV.list) || [], T = window.VXTHEME, tc = T ? T.get() : {}, dark = document.documentElement.getAttribute('data-theme') === 'dark';
    var av = L.map(function (a) { return '<button type="button" data-av="' + a.id + '" class="' + (!photo && pick === a.id ? 'on' : '') + '" aria-label="Avatar">' + VXAV.svg(a.id, nm, 44) + '</button>' }).join('');
    if (photo) av = '<button type="button" class="on" data-av="" aria-label="Photo"><img src="' + esc(/^data:/.test(photo) ? photo : purl(photo)) + '" alt=""></button>' + av;
    var h = '<div class="hd"><h2>My profile</h2><button type="button" class="x" data-x aria-label="Close">×</button></div>'
      + '<h3>Picture</h3><div class="avg">' + av + '</div><div style="margin-top:8px"><span class="up" data-up>Upload a photo</span><input type="file" accept="image/*" hidden data-file></div>'
      + '<h3>Details</h3><label>Name</label><input data-f="name" value="' + esc(nm) + '"><label>Job title</label><input data-f="title" value="' + esc(P.title) + '"><label>Phone</label><input data-f="phone" dir="ltr" value="' + esc(P.phone) + '"><label>Email</label><input data-f="email" dir="ltr" value="' + esc(P.email) + '">'
      + '<h3>Theme</h3><button type="button" class="up" style="border:0;background:none;color:inherit;padding:0" data-vxthemecard>Open the Theme card</button>'
      + (window.VXLANG ? '<h3>Language <a href="' + (document.querySelector('script[src*="shared/auth.js"]') ? new URL('../translator/', document.querySelector('script[src*="shared/auth.js"]').src).href : '/translator/') + '" style="font-size:11px;font-weight:500;margin-inline-start:8px;opacity:.75;text-decoration:underline">Open Translator</a></h3>' + opts(Object.keys(VXLANG.LANGS).map(function (k) { return [k, VXLANG.LANGS[k][0]] }), VXLANG.lang(), 'data-lang')
        + '<h3>Calendar</h3>' + opts(Object.keys(VXLANG.CALS).map(function (k) { return [k, VXLANG.CALS[k]] }), VXLANG.cal(), 'data-cal') + '<small class="calsoon" style="display:block;opacity:.6;font-size:12px;margin-top:6px">Solar Hijri and Gregorian are ready. The other calendars are switched off for now and will be added in a future version.</small>' : '')
      + '<button type="button" class="sv" data-save>Save</button><div class="ms" data-ms></div>'
      + '<button type="button" class="so" data-signout style="display:block;width:100%;margin-top:14px;padding:12px;border-radius:12px;border:1px solid rgba(229,72,77,.45);background:transparent;color:#e5484d;font:inherit;font-weight:700;cursor:pointer">Sign out</button>';
    box.querySelector('.pn').innerHTML = h;
  }
  function open() {
    if (!tok()) { location.href = ROOT + 'admin/'; return }
    box.classList.add('on'); box.querySelector('.pn').innerHTML = '<p>Loading…</p>';
    api('GET').then(function (r) { U = r.user || {}; P = r.profile || U.profile || {}; pick = P.avatar || ''; photo = P.photo || ''; blob = null; draw() }).catch(function () { box.querySelector('.pn').innerHTML = '<p>Could not load your profile. Check the connection and try again.</p><button type="button" class="sv" data-x>Close</button>' });
  }
  function close() { box.classList.remove('on') }
  function msg(t) { var m = box.querySelector('[data-ms]'); if (m) m.textContent = t }
  /* sign out from any platform (phone included): ends the session and returns to the sign-in page */
  function signOut() { try { if (window.VX_AUTH && VX_AUTH.logout) { VX_AUTH.logout(); return } } catch (e) { }
    try { ['vxSess', 'vxTok', 'tsuba.tok'].forEach(function (k) { LS.removeItem(k); sessionStorage.removeItem(k) }) } catch (e) { } location.href = ROOT + 'admin/' }
  box.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-signout]')) { if (confirm('Sign out of VERTEX?')) signOut(); return } });
  box.addEventListener('click', function (e) {
    var t = e.target.closest('button,[data-up],.bk'); if (!t) return;
    if (t.classList.contains('bk') || t.hasAttribute('data-x')) return close();
    if (t.hasAttribute('data-up')) return box.querySelector('[data-file]').click();
    if (t.hasAttribute('data-av')) { pick = t.getAttribute('data-av'); if (pick) photo = ''; [].forEach.call(box.querySelectorAll('[data-av]'), function (b) { b.classList.toggle('on', b === t) }); return }
    if (t.dataset.mode) { document.documentElement.setAttribute('data-theme', t.dataset.mode); try { LS.setItem('vx.theme', t.dataset.mode) } catch (x) { } draw(); return }
    if (t.dataset.tl && window.VXTHEME) { VXTHEME.set('light', t.dataset.tl); draw(); return }
    if (t.dataset.td && window.VXTHEME) { VXTHEME.set('dark', t.dataset.td); draw(); return }
    if (t.dataset.lang && window.VXLANG) { msg('Applying…'); VXLANG.set(t.dataset.lang); return }
    if (t.dataset.cal && window.VXLANG) { msg('Applying…'); VXLANG.setCal(t.dataset.cal); return }
    if (t.hasAttribute('data-save')) {
      var b = { avatar: pick, photo: photo }; [].forEach.call(box.querySelectorAll('[data-f]'), function (i) { b[i.dataset.f] = i.value.trim() });
      if (!b.name) delete b.name; t.disabled = true; msg('Saving…');
      var up = Promise.resolve();
      if (blob) { if (!window.VX_CLOUD) { msg('Online storage is not available.'); t.disabled = false; return } up = VX_CLOUD.putFile(site(), new File([blob], 'photo.jpg', { type: 'image/jpeg' })).then(function () { b.photo = 'photo.jpg'; b.photo_t = String(Date.now()); P.photo_t = b.photo_t; photo = 'photo.jpg'; blob = null }) }
      up.then(function () { return api('PATCH', b) }).then(function (r) { if (r && r.error) throw 0; msg('Saved ✓'); try { window.dispatchEvent(new CustomEvent('vx-profile', { detail: b })) } catch (x) { } paint(b) }).catch(function () { msg('Could not save. Try again.') }).then(function () { t.disabled = false });
    }
  });
  box.addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var img = new Image(), rd = new FileReader();
    rd.onload = function () { img.onload = function () { var c = document.createElement('canvas'), s = 320, k = Math.max(s / img.width, s / img.height); c.width = c.height = s; var g = c.getContext('2d'); g.drawImage(img, (s - img.width * k) / 2, (s - img.height * k) / 2, img.width * k, img.height * k); photo = c.toDataURL('image/jpeg', .85); c.toBlob(function (bb) { blob = bb }, 'image/jpeg', .85); pick = ''; draw(); msg('Photo ready — press Save') }; img.src = rd.result }; rd.readAsDataURL(f);
  });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && box.classList.contains('on')) close() });
  function paint(b) {
    [].forEach.call(document.querySelectorAll('.top .av, #av, [data-vxprofile]'), function (el) {
      if (b.photo) el.innerHTML = '<img src="' + esc(purl(b.photo)) + '" alt="" style="width:100%;height:100%;border-radius:50%;object-fit:cover">';
      else if (window.VXAV && b.avatar) { el.style.background = 'none'; el.innerHTML = VXAV.svg(b.avatar, b.name || (U && U.name) || '', el.offsetWidth || 40) }
    });
  }
  /* every avatar opens the panel (capture phase, so older avatar links do not navigate away) */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('.top .av, #av, [data-vxprofile]'); if (!a || !tok()) return;
    e.preventDefault(); e.stopPropagation(); open();
  }, true);
  if (!window.VX_CLOUD) { var sc = document.createElement('script'); sc.src = ROOT + 'shared/cloud.js?v=417'; document.head.appendChild(sc) }
  if (!window.VXAV) { var s = document.createElement('script'); s.src = ROOT + 'shared/avatar.js'; document.head.appendChild(s) }
  if (tok()) { var go = function () { api('GET').then(function (r) { var u = r.user || {}, p = r.profile || u.profile || {}; U = u; P = p; if (p.photo || p.avatar) paint({ photo: p.photo, avatar: p.avatar, name: u.name }) }).catch(function () { }) }; if (document.readyState === 'complete') setTimeout(go, 600); else addEventListener('load', function () { setTimeout(go, 600) }) }
  window.VXPROFILE = { open: open, close: close };
})();
