/* TSUBA · IV — کنترل پنل کاربران · افزونه‌ی 1.1
   دسترسی‌ها، «نیاز به تصمیم شما» و اعلان‌ها، جست‌وجوی سریع، ورود گروهی کاربران، فعالیت‌ها،
   امنیت حساب، فروش اشتراک و پرداخت‌ها. فقط از توابع پنل اصلی (api, head, openDlg, …) استفاده می‌کند. */
(function () {
  'use strict';
  var P = window.TSP; if (!P) return;
  var api = P.api, head = P.head, openDlg = P.openDlg, closeDlg = P.closeDlg, go = P.go, esc = P.esc, emsg = P.emsg, toast = P.toast, isAdmin = P.isAdmin, modName = P.modName, lvName = P.lvName, logout = P.logout, fa = P.fa, fmtD = P.fmtD, $ = P.$, $$ = P.$$, NAV_ADMIN = P.NAV_ADMIN, NAV_OWNER = P.NAV_OWNER, A = P.A, O = P.O;
  var N = function (n) { return typeof fa === 'function' ? fa(n) : String(n) };
  var D = function (ts) { return typeof fmtD === 'function' ? fmtD(ts) : new Date(ts * 1000).toLocaleDateString('fa-IR') };
  var DL = function (ends) { if (!ends) return null; return Math.ceil((ends - Date.now() / 1000) / 86400) };
  var ACT = { 'login': 'Sign in', 'auth.login': 'Sign in', 'login-fail': 'Sign-in failed', 'logout-all': 'Sign out of all devices', 'panel.perms': 'Change permissions', 'panel-user-create': 'Create user', 'panel-user-update': 'Edit user', 'panel-user-reset': 'Reset password', 'tenant.create': 'Create subscription', 'change-pin': 'Change password' };
  var actName = function (a) { return ACT[a] || a };
  // ذخیره‌ی عمومی روی هاب (سایت admin): روی سرور واقعی با base_rev، در حالت نمایشی در مرورگر
  var store = {
    list: function (coll) { return api('GET', '/data/admin/' + coll).then(function (r) { return (r.items || []).filter(function (x) { return !x.deleted }) }) },
    put: function (coll, id, data) { return api('GET', '/data/admin/' + coll + '/' + id).then(function (r) { return r.rev || 0 }, function () { return 0 }).then(function (rev) { return api('PUT', '/data/admin/' + coll + '/' + id, { data: data, base_rev: rev, op_id: 'p' + Date.now() + Math.random().toString(36).slice(2, 7) }) }) },
    del: function (coll, id) { return api('GET', '/data/admin/' + coll + '/' + id).then(function (r) { return api('DELETE', '/data/admin/' + coll + '/' + id, { base_rev: r.rev || 0 }) }) }
  };
  var uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
  var money = function (v) { return Math.round(+v || 0).toLocaleString('fa-IR') + ' Toman' };

  /* ═════════ ۱. نیاز به تصمیم شما + اعلان‌ها ═════════ */
  function decisions() {
    if (isAdmin()) return Promise.all([api('GET', '/admin/signups'), api('GET', '/admin/tenants'), api('GET', '/admin/audit?limit=200').catch(function () { return { items: [] } })]).then(function (r) {
      var L = [], day = Date.now() / 1000 - 86400;
      (r[0].items || []).filter(function (s) { return s.status === 'new' }).forEach(function (s) { L.push({ k: 'su' + s.id, ic: '📝', t: 'درخواست اشتراک: ' + (s.company || s.name), d: (s.name || '') + (s.phone ? ' · ' + s.phone : '') + ' · ' + D(s.ts), go: 'signups', lv: 'warn' }) });
      (r[1].tenants || []).forEach(function (t) {
        var s = t.sub || t, d = DL(s.ends);
        if (t.status === 'suspended') L.push({ k: 'ts' + t.id, ic: '⏸', t: 'اشتراک معلق: ' + t.name, d: 'Code ' + t.code, go: 'tenants', lv: 'bad' });
        else if (d !== null && d < 0) L.push({ k: 'te' + t.id, ic: '⛔', t: 'اشتراک تمام شده: ' + t.name, d: N(-d) + ' days ago', go: 'billing', lv: 'bad' });
        else if (d !== null && d <= 30) L.push({ k: 'tn' + t.id, ic: '⏳', t: 'تمدید نزدیک: ' + t.name, d: N(d) + ' days left', go: 'billing', lv: 'warn' });
        var used = t.used != null ? t.used : t.users, seats = s.seats; if (seats && used >= seats) L.push({ k: 'tf' + t.id, ic: '👥', t: 'ظرفیت کاربران پر: ' + t.name, d: N(used) + ' from ' + N(seats), go: 'tenants', lv: 'warn' });
      });
      var fails = (r[2].items || []).filter(function (a) { return a.action === 'login-fail' && a.ts > day });
      if (fails.length >= 3) L.push({ k: 'lf' + Math.floor(day / 86400), ic: '🔐', t: N(fails.length) + ' Failed sign-ins in the last 24 hours', d: 'بیشترین: ' + topOf(fails.map(function (a) { return a.user })), go: 'security', lv: 'bad' });
      return L;
    });
    return Promise.all([api('GET', '/panel/overview'), api('GET', '/panel/users')]).then(function (r) {
      var o = r[0], L = [], d = DL(o.sub.ends);
      if (!o.active) L.push({ k: 'in', ic: '⛔', t: 'Subscription not active', d: 'Users can’t sign in; request a renewal.', go: 'plan', lv: 'bad' });
      else if (d !== null && d <= 30) L.push({ k: 'ex' + o.sub.ends, ic: '⏳', t: 'Subscription ' + N(d) + ' days until it ends', d: 'Request a renewal.', go: 'plan', lv: 'warn' });
      if (o.sub.seats && o.used >= o.sub.seats) L.push({ k: 'full', ic: '👥', t: 'User capacity full', d: N(o.used) + ' from ' + N(o.sub.seats) + '; upgrade for more users.', go: 'plan', lv: 'warn' });
      var never = r[1].users.filter(function (u) { return u.active && !u.last_login && u.role !== 'owner' });
      if (never.length) L.push({ k: 'nv' + never.length, ic: '👤', t: N(never.length) + ' users haven’t signed in yet', d: never.slice(0, 3).map(function (u) { return u.name }).join(', '), go: 'users', lv: 'warn' });
      var lv = (o.tenant.levels || []).filter(Boolean).length; if (!lv) L.push({ k: 'lv', ic: '🏷', t: 'Level names not set', d: 'Name the levels so permissions are clear.', go: 'levels', lv: 'warn' });
      return L;
    });
  }
  function topOf(a) { var c = {}, b = '', n = 0; a.forEach(function (x) { c[x] = (c[x] || 0) + 1; if (c[x] > n) { n = c[x]; b = x } }); return b + ' (' + N(n) + ')' }
  var seenK = 'tsuba.seen'; function seen() { try { return JSON.parse(localStorage.getItem(seenK) || '{}') } catch (e) { return {} } }
  function markSeen(k) { var s = seen(); s[k] = 1; try { localStorage.setItem(seenK, JSON.stringify(s)) } catch (e) { } }
  function decHtml(L, all) {
    var s = seen(), V = all ? L : L.filter(function (x) { return !s[x.k] });
    if (!V.length) return '<p class="empty">Nothing here; all in order.</p>';
    return '<div class="xdec">' + V.map(function (x) { return '<div class="xd ' + x.lv + (s[x.k] ? ' seen' : '') + '" data-k="' + esc(x.k) + '"><span class="xi">' + x.ic + '</span><div class="xt"><b>' + esc(x.t) + '</b><small>' + esc(x.d) + '</small></div><button class="btn s" type="button" data-xgo="' + x.go + '">Review</button><button class="btn s" type="button" data-xok>Seen</button></div>' }).join('') + '</div>';
  }
  function bindDec(root, L, rerender) {
    root.onclick = function (e) {
      var g = e.target.closest('[data-xgo]'), ok = e.target.closest('[data-xok]'); if (!g && !ok) return; var row = e.target.closest('.xd');
      markSeen(row.dataset.k); if (g) { closeDlg(); go(g.dataset.xgo) } else { rerender(); refreshBell() }
    };
  }
  function decCard() {
    return decisions().then(function (L) {
      var host = document.createElement('div'); host.className = 'card mb xdc'; var draw = function () { var s = seen(), n = L.filter(function (x) { return !s[x.k] }).length; host.innerHTML = '<h2>Needs your decision <span class="chip ' + (n ? 'warn' : 'ok') + '">' + N(n) + '</span></h2>' + decHtml(L); bindDec(host, L, draw) }; draw(); return host;
    });
  }
  function refreshBell() {
    var b = $('#xBell'); if (!b) return; decisions().then(function (L) { var s = seen(), n = L.filter(function (x) { return !s[x.k] }).length; b.querySelector('em').textContent = n ? N(n) : ''; b.classList.toggle('on', !!n) }).catch(function () { });
  }
  function openBell() {
    decisions().then(function (L) {
      openDlg('<div class="dl"><h2>Notifications</h2><div id="xbl"></div><div class="row" style="margin-top:12px"><button class="btn s" type="button" id="xall">Seen all</button><span style="flex:1"></span><button class="btn" type="button" data-close>Close</button></div></div>', function (d) {
        var draw = function () { $('#xbl').innerHTML = decHtml(L, true); bindDec($('#xbl'), L, draw) }; draw();
        $('#xall').onclick = function () { L.forEach(function (x) { markSeen(x.k) }); draw(); refreshBell() };
      });
    });
  }

  /* ═════════ ۲. جست‌وجوی سریع (⌘K) ═════════ */
  function palette() {
    var list = (isAdmin() ? NAV_ADMIN : NAV_OWNER).map(function (x) { return { ic: '↪', t: x[1], s: 'Go to page', run: function () { go(x[0]) } } });
    if (isAdmin()) list.push({ ic: '＋', t: 'New subscription', s: 'Quick task', run: function () { go('tenants'); setTimeout(function () { var b = document.querySelector('#pg [data-new],#pg #nt,#pg .head .btn.p'); b && b.click() }, 400) } });
    else list.push({ ic: '＋', t: 'New user', s: 'Quick task', run: function () { go('users'); setTimeout(function () { var b = document.querySelector('#pg .head .btn.p'); b && b.click() }, 400) } }, { ic: '⬆', t: 'Bulk user import', s: 'Quick task', run: function () { go('users'); setTimeout(importDlg, 400) } });
    var src = isAdmin() ? Promise.all([api('GET', '/admin/tenants'), api('GET', '/admin/users')]).then(function (r) {
      return (r[0].tenants || []).map(function (t) { return { ic: '🏢', t: t.name, s: t.code + ' · اشتراک', q: t.code, run: function () { go('tenants'); setTimeout(function () { var x = document.querySelector('#pg [data-id="' + t.id + '"]'); x && x.click() }, 450) } } }).concat((r[1].users || []).map(function (u) { return { ic: '👤', t: u.name, s: u.code + ' · دفتر مرکزی', q: u.code, run: function () { go('staff') } } }))
    }) : api('GET', '/panel/users').then(function (r) { return r.users.map(function (u) { return { ic: '👤', t: u.name, s: (u.ucode || '') + ' · ' + u.code, q: u.code + ' ' + u.ucode, run: function () { go('users') } } }) });
    openDlg('<div class="dl xpal"><input type="search" id="xq" placeholder="Search company, user, code or task…" autocomplete="off" aria-label="Search"><div id="xr" role="listbox"></div><small class="xh">↑ ↓ برای حرکت · Enter برای باز کردن · Esc برای بستن</small></div>', function () {
      var all = list, sel = 0, q = $('#xq'), out = $('#xr'), V = [];
      var draw = function () {
        var s = q.value.trim().toLowerCase(); V = all.filter(function (x) { return !s || (x.t + ' ' + x.s + ' ' + (x.q || '')).toLowerCase().indexOf(s) >= 0 }).slice(0, 12); if (sel >= V.length) sel = 0;
        out.innerHTML = V.length ? V.map(function (x, i) { return '<button type="button" role="option" class="xo' + (i === sel ? ' on' : '') + '" data-i="' + i + '" aria-selected="' + (i === sel) + '"><span>' + x.ic + '</span><b>' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></button>' }).join('') : '<p class="empty">Nothing found.</p>';
      };
      var run = function (i) { var x = V[i]; if (!x) return; closeDlg(); x.run() };
      q.oninput = function () { sel = 0; draw() };
      q.onkeydown = function (e) { if (e.key === 'ArrowDown') { sel = Math.min(V.length - 1, sel + 1); draw(); e.preventDefault() } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault() } else if (e.key === 'Enter') { run(sel); e.preventDefault() } };
      out.onclick = function (e) { var b = e.target.closest('[data-i]'); if (b) run(+b.dataset.i) };
      draw(); setTimeout(function () { q.focus() }, 30);
      src.then(function (more) { all = list.concat(more); draw() }).catch(function () { });
    });
  }
  addEventListener('keydown', function (e) { if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K') && P.S && !$('#app').hidden) { e.preventDefault(); palette() } });

  /* ═════════ ۳. دسترسی‌ها (سطح × ماژول) ═════════ */
  function permsPage() {
    return api('GET', '/panel/perms').then(function (r) {
      var mx = r.max_levels, lv = function (n) { return (r.levels[n - 1] || ('Level ' + N(n))) }, opt = function (cur, min) { var h = ''; for (var i = min || 1; i <= mx; i++)h += '<option value="' + i + '"' + (i === cur ? ' selected' : '') + '>' + (i === 1 ? 'Only ' + esc(lv(1)) : 'Level 1 to ' + esc(lv(i))) + '</option>'; return h };
      var R = [['view', 'View'], ['edit', 'Edit'], ['approve', 'Approve / answer']];
      $('#pg').innerHTML = head('Permissions', 'For each part, set up to which level can view, edit and approve/answer. Level 1 is highest; the subscription admin always has all rights.', '<button class="btn p" type="button" id="xps">Save</button>')
        + '<div class="card"><div class="tw"><table class="tbl xperm"><thead><tr><th>Part</th>' + R.map(function (x) { return '<th>' + x[1] + '</th>' }).join('') + '</tr></thead><tbody>'
        + r.modules.map(function (m) { var p = r.perms[m.slug] || {}; return '<tr data-m="' + m.slug + '"><td><b>' + esc(modName(m.slug)) + '</b></td>' + R.map(function (x) { return '<td><select data-r="' + x[0] + '" aria-label="' + x[1] + ' — ' + esc(modName(m.slug)) + '">' + opt(p[x[0]]) + '</select></td>' }).join('') + '</tr>' }).join('')
        + '</tbody></table></div><p class="xnote">نمونه: برای «I — کنترل پروژه» اگر «تأیید / پاسخ» را «فقط ' + esc(lv(1)) + '» بگذارید، فقط همان سطح به درخواست‌های تأخیر پاسخ می‌دهد. ویرایش هیچ‌وقت از دیدن بازتر نمی‌شود.</p></div>'
        + '<div class="card mb"><h2>Levels overview</h2><div class="xlv">' + Array.apply(null, Array(mx)).map(function (_, i) { var n = i + 1; return '<div><b>' + esc(lv(n)) + '</b>' + r.modules.map(function (m) { var p = r.perms[m.slug] || {}, t = []; if (n <= p.view) t.push('View'); if (n <= p.edit) t.push('Edit'); if (n <= p.approve) t.push('Approve'); return '<small>' + esc(modName(m.slug)) + ': ' + (t.length ? t.join(', ') : '—') + '</small>' }).join('') + '</div>' }).join('') + '</div></div>';
      $('#xps').onclick = function () {
        var out = {}; $$('#pg tr[data-m]').forEach(function (tr) { var o = {}; $$('select', tr).forEach(function (s) { o[s.dataset.r] = +s.value }); out[tr.dataset.m] = o });
        api('PUT', '/panel/perms', { perms: out }).then(function () { toast('Permissions saved.'); go('perms') }).catch(function (x) { toast(emsg(x)) });
      };
    });
  }

  /* ═════════ ۴. ورود گروهی کاربران و فعالیت‌ها ═════════ */
  function parseCSV(t) { return t.replace(/\r/g, '').split('\n').map(function (l) { return l.split(/[,;\t،]/).map(function (c) { return c.trim().replace(/^"|"$/g, '') }) }).filter(function (r) { return r.join('') }) }
  function importDlg() {
    Promise.all([api('GET', '/panel/overview')]).then(function (r) {
      var o = r[0], mods = o.modules.map(function (m) { return m.slug }), free = Math.max(0, o.sub.seats - o.used);
      openDlg('<div class="dl"><h2>Bulk user import</h2><p class="xnote">در اکسل چهار ستون بسازید: <b>Name</b>, <b>Username</b> (لاتین)، <b>Level</b> (عدد)، <b>Initial password</b> (اختیاری). سپس «ذخیره به‌صورت CSV» کنید و فایل را این‌جا بدهید، یا ردیف‌ها را مستقیم بچسبانید. ظرفیت خالی: <b>' + N(free) + '</b> users.</p>'
        + '<input type="file" id="xf" accept=".csv,.txt,text/csv"><textarea id="xt" rows="7" class="ltr" placeholder="Ali Ahmadi,ali_a,3,&#10;Sara Karimi,sara_k,2,Pass-1234"></textarea><div id="xpv"></div><p class="err" id="xer"></p>'
        + '<div class="row"><button class="btn p" type="button" id="xgo" disabled>Create users</button><button class="btn" type="button" data-close>Cancel</button></div></div>', function () {
        var rows = [];
        var prev = function () {
          rows = parseCSV($('#xt').value).filter(function (r) { return !/^(نام|name)$/i.test(r[0]) }).map(function (r) { return { name: r[0], username: (r[1] || '').toLowerCase(), level: +r[2] || o.sub.max_levels, password: r[3] || undefined } });
          var bad = rows.filter(function (r) { return !r.name || !/^[a-z0-9_.-]{3,32}$/.test(r.username) || r.level < 1 || r.level > o.sub.max_levels });
          $('#xpv').innerHTML = rows.length ? '<div class="tw"><table class="tbl"><thead><tr><th>Name</th><th>Username</th><th>Level</th><th></th></tr></thead><tbody>' + rows.slice(0, 50).map(function (r) { var ok = bad.indexOf(r) < 0; return '<tr><td>' + esc(r.name) + '</td><td class="mono">' + esc(r.username) + '</td><td>' + esc(lvName(r.level)) + '</td><td>' + (ok ? '<span class="chip ok">Ready</span>' : '<span class="chip bad">Incorrect</span>') + '</td></tr>' }).join('') + '</tbody></table></div>' : '';
          $('#xer').textContent = rows.length > free ? 'تعداد ردیف‌ها (' + N(rows.length) + ') از ظرفیت خالی بیشتر است.' : (bad.length ? N(bad.length) + ' Invalid row (Latin username 3–32 characters, level 1 to ' + N(o.sub.max_levels) + ').' : '');
          $('#xgo').disabled = !rows.length || !!bad.length || rows.length > free;
        };
        $('#xt').oninput = prev;
        $('#xf').onchange = function () { var f = this.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { $('#xt').value = rd.result; prev() }; rd.readAsText(f, 'utf-8') };
        $('#xgo').onclick = function () {
          var done = [], fail = [], i = 0; $('#xgo').disabled = true;
          var next = function () {
            if (i >= rows.length) { $('#dlg').innerHTML = '<div class="dl"><h2>Result</h2><p>' + N(done.length) + ' User created' + (fail.length ? ', ' + N(fail.length) + ' Failed' : '') + '.</p>' + (done.length ? '<div class="tw"><table class="tbl"><thead><tr><th>Name</th><th>Personal code</th><th>Initial password</th></tr></thead><tbody>' + done.map(function (d) { return '<tr><td>' + esc(d.name) + '</td><td class="mono">' + esc(d.ucode) + '</td><td class="mono">' + esc(d.password) + '</td></tr>' }).join('') + '</tbody></table></div><p class="xnote">These passwords are shown only once; each user sets their own at first sign-in.</p>' : '') + (fail.length ? '<p class="err">' + fail.map(function (f) { return esc(f.username + ': ' + f.err) }).join('<br>') + '</p>' : '') + '<button class="btn" type="button" data-close>Close</button></div>'; $$('#dlg [data-close]').forEach(function (b) { b.onclick = function () { closeDlg(); go('users') } }); return }
            var r = rows[i++]; api('POST', '/panel/users', { name: r.name, username: r.username, level: r.level, mods: mods, home: mods[0], password: r.password }).then(function (x) { done.push({ name: r.name, ucode: x.ucode, password: x.password }); next() }).catch(function (x) { fail.push({ username: r.username, err: emsg(x) }); next() });
          }; next();
        };
      });
    });
  }
  function activityPage() {
    var src = isAdmin() ? api('GET', '/admin/audit?limit=200') : api('GET', '/panel/activity');
    return src.then(function (r) {
      var it = r.items || [], who = {}; it.forEach(function (a) { who[a.user] = 1 });
      $('#pg').innerHTML = head('Activity', isAdmin() ? 'Sign-ins and actions of all ecosystem users.' : 'Sign-ins and actions of this subscription’s users.', '<select id="xwho" aria-label="User"><option value="">All users</option>' + Object.keys(who).map(function (u) { return '<option>' + esc(u) + '</option>' }).join('') + '</select>')
        + '<div class="card"><div class="tw"><table class="tbl"><thead><tr><th>Time</th><th>User</th><th>Work</th><th>item</th></tr></thead><tbody id="xab"></tbody></table></div></div>';
      var draw = function () { var w = $('#xwho').value, V = it.filter(function (a) { return !w || a.user === w }); $('#xab').innerHTML = V.length ? V.map(function (a) { return '<tr><td>' + esc(D(a.ts)) + '</td><td class="mono">' + esc(a.user) + '</td><td>' + (a.action === 'login-fail' ? '<span class="chip bad">' + esc(actName(a.action)) + '</span>' : esc(actName(a.action))) + '</td><td class="mono">' + esc(a.target || '') + '</td></tr>' }).join('') : '<tr><td colspan="4" class="empty">No activity recorded.</td></tr>' };
      $('#xwho').onchange = draw; draw();
    });
  }

  /* ═════════ ۵. امنیت حساب ═════════ */
  function strength(p) { var s = 0; if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++; return Math.min(4, s) }
  function securityPage() {
    return Promise.all([api('GET', '/me/activity').catch(function () { return { items: [] } }), isAdmin() ? api('GET', '/admin/clients').catch(function () { return { items: [] } }) : Promise.resolve({ items: [] })]).then(function (r) {
      var mine = r[0].items || [], ins = mine.filter(function (a) { return /login/.test(a.action) }).slice(0, 15), fails = mine.filter(function (a) { return a.action === 'login-fail' }).length;
      $('#pg').innerHTML = head('Account security', 'Your password, devices and sign-in history.')
        + '<div class="g2"><div class="card"><h2>Change password</h2><form id="xpw" class="xg"><label class="f">Current password<input type="password" name="old" required autocomplete="current-password"></label><label class="f">New password<input type="password" name="new" required minlength="8" autocomplete="new-password"></label><div class="xbar" aria-hidden="true"><i></i><i></i><i></i><i></i></div><small id="xsl" class="xnote">At least 8 characters; mixing upper/lower case, digits and symbols is safer.</small><label class="f">Repeat new password<input type="password" name="rep" required autocomplete="new-password"></label><p class="err"></p><button class="btn p" type="submit">Change password</button></form></div>'
        + '<div class="card"><h2>Devices</h2><p class="xnote">If a phone or computer is lost or you signed in on another device, sign out of all devices. You will need to sign in again.</p><button class="btn d" type="button" id="xlo">Sign out of all devices</button>'
        + (isAdmin() && r[1].items.length ? '<h3 class="xh3">Active ecosystem devices</h3><div class="tw"><table class="tbl"><thead><tr><th>User</th><th>Last activity</th><th>IP</th></tr></thead><tbody>' + r[1].items.slice(0, 15).map(function (c) { return '<tr><td class="mono">' + esc(c.user) + '</td><td>' + esc(D(c.last_seen)) + '</td><td class="mono">' + esc(c.ip || '') + '</td></tr>' }).join('') + '</tbody></table></div>' : '')
        + '<h3 class="xh3">Password rules</h3><ul class="xul"><li>At least 8 characters, different from username and old password</li><li>Simple, common passwords are not accepted</li><li>After 5 failed attempts, locked for 10 minutes</li><li>A new user must set their own password at first sign-in</li></ul></div></div>'
        + '<div class="card mb"><h2>تاریخچه‌ی ورود ' + (fails ? '<span class="chip bad">' + N(fails) + ' ناموفق</span>' : '') + '</h2>' + (ins.length ? '<div class="tw"><table class="tbl"><thead><tr><th>Time</th><th>Result</th><th>دستگاه / IP</th></tr></thead><tbody>' + ins.map(function (a) { return '<tr><td>' + esc(D(a.ts)) + '</td><td>' + (a.action === 'login-fail' ? '<span class="chip bad">Failed</span>' : '<span class="chip ok">Success</span>') + '</td><td class="mono">' + esc((a.target || '') + (a.ip ? ' · ' + a.ip : '')) + '</td></tr>' }).join('') + '</tbody></table></div>' : '<p class="empty">No sign-ins recorded.</p>') + '</div>';
      var f = $('#xpw'), bars = $$('.xbar i'), lab = ['Very weak', 'Weak', 'Medium', 'Good', 'Strong'];
      f.new.oninput = function () { var s = strength(f.new.value); bars.forEach(function (b, i) { b.className = i < s ? 'on s' + s : '' }); $('#xsl').textContent = f.new.value ? 'قدرت رمز: ' + lab[s] : 'At least 8 characters.' };
      f.onsubmit = function (e) {
        e.preventDefault(); var er = f.querySelector('.err'); if (f.new.value !== f.rep.value) { er.textContent = 'Passwords don’t match.'; return }
        api('POST', '/auth/change-pin', { old: f.old.value, new: f.new.value }).then(function (x) { if (x.token) { try { P.T = x.token; localStorage.setItem('hub.token', x.token) } catch (e) { } } toast('Password changed.'); f.reset() }).catch(function (x) { er.textContent = emsg(x) });
      };
      $('#xlo').onclick = function () { if (!confirm('Sign out of all devices? This device will be signed out too.')) return; api('POST', '/auth/logout-all', {}).then(function () { toast('Signed out of all devices.'); setTimeout(logout, 600) }).catch(function (x) { toast(emsg(x)) }) };
    });
  }

  /* ═════════ ۶. فروش اشتراک و پرداخت (مدیر اکوسیستم) + اشتراک من (مدیر اشتراک) ═════════ */
  function billingPage() {
    return Promise.all([api('GET', '/admin/tenants'), store.list('plans').catch(function () { return [] }), store.list('payments').catch(function () { return [] })]).then(function (r) {
      var T = r[0].tenants || [], PL = r[1].map(function (x) { return Object.assign({ id: x.id }, x.data) }), Y = r[2].map(function (x) { return Object.assign({ id: x.id }, x.data) }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0) });
      var tName = function (id) { var t = T.filter(function (x) { return String(x.id) === String(id) })[0]; return t ? t.name + ' (' + t.code + ')' : '—' };
      var rem = T.map(function (t) { var s = t.sub || t; return { t: t, d: DL(s.ends), ends: s.ends } }).filter(function (x) { return x.d !== null && x.d <= 30 }).sort(function (a, b) { return a.d - b.d });
      var sum = Y.reduce(function (a, y) { return a + (+y.amount || 0) }, 0), m30 = Y.filter(function (y) { return y.ts > Date.now() / 1000 - 30 * 86400 }).reduce(function (a, y) { return a + (+y.amount || 0) }, 0);
      $('#pg').innerHTML = head('Sales & payments', 'Plan price list, recorded payments and renewal reminders.', '<button class="btn" type="button" id="xnp">New plan</button><button class="btn p" type="button" id="xny">Record payment</button>')
        + '<div class="grid g4 mb"><div class="card kpi"><b>' + money(m30) + '</b><span>Received, last 30 days</span></div><div class="card kpi"><b>' + money(sum) + '</b><span>Total recorded income</span></div><div class="card kpi"><b>' + N(rem.length) + '</b><span>Renewals in next 30 days</span></div><div class="card kpi"><b>' + N(PL.length) + '</b><span>Plan in price list</span></div></div>'
        + '<div class="card mb"><h2>Renewal reminder</h2>' + (rem.length ? '<div class="tw"><table class="tbl"><thead><tr><th>Subscription</th><th>End</th><th>left</th><th></th></tr></thead><tbody>' + rem.map(function (x) { return '<tr><td><b>' + esc(x.t.name) + '</b> <span class="mono">' + esc(x.t.code) + '</span></td><td>' + esc(D(x.ends)) + '</td><td>' + (x.d < 0 ? '<span class="chip bad">' + N(-x.d) + ' روز گذشته</span>' : '<span class="chip warn">' + N(x.d) + ' روز</span>') + '</td><td><button class="btn s" type="button" data-msg="' + x.t.id + '">Reminder message</button></td></tr>' }).join('') + '</tbody></table></div>' : '<p class="empty">No subscription ends in the next 30 days.</p>') + '</div>'
        + '<div class="card mb"><h2>Plan price list</h2>' + (PL.length ? '<div class="xplans">' + PL.map(function (p) { return '<div class="xplan"><b>' + esc(p.name) + '</b><strong>' + money(p.price) + '</strong><small>برای ' + N(p.months || 12) + ' ماه · ' + N(p.seats || 0) + ' کاربر · ' + N(p.levels || 1) + ' سطح</small><small>' + esc((p.mods || []).map(modName).join(', ')) + '</small><div class="row"><button class="btn s" type="button" data-ep="' + esc(p.id) + '">Edit</button><button class="btn s d" type="button" data-dp="' + esc(p.id) + '">Delete</button></div></div>' }).join('') + '</div>' : '<p class="empty">No plans yet; press "New plan".</p>') + '</div>'
        + '<div class="card mb"><h2>Payments</h2>' + (Y.length ? '<div class="tw"><table class="tbl"><thead><tr><th>Date</th><th>Subscription</th><th>Amount</th><th>Method / reference</th><th>Details</th><th></th></tr></thead><tbody>' + Y.map(function (y) { return '<tr><td>' + esc(D(y.ts)) + '</td><td>' + esc(tName(y.tenant)) + '</td><td><b>' + money(y.amount) + '</b></td><td>' + esc((y.method || '') + (y.ref ? ' · ' + y.ref : '')) + '</td><td>' + esc(y.note || '') + '</td><td><button class="btn s" type="button" data-inv="' + esc(y.id) + '">Invoice</button></td></tr>' }).join('') + '</tbody></table></div>' : '<p class="empty">No payments recorded.</p>') + '<p class="xnote">Online payment isn’t connected yet; record card-to-card or in-person payments here to keep history and invoices.</p></div>';
            var planDlg = function (p) {
        p = p || {}; api('GET', '/modules').then(function (mr) {
          var all = (mr.modules || []).filter(function (m) { return m.status !== 'planned' }).map(function (m) { return m.slug });
          openDlg('<div class="dl"><h2>' + (p.id ? 'Edit plan' : 'New plan') + '</h2><form class="xg"><label class="f">Plan name<input name="name" required value="' + esc(p.name || '') + '" placeholder="e.g. Professional"></label><div class="g2"><label class="f">Price (Toman)<input name="price" type="number" min="0" required value="' + esc(p.price || '') + '"></label><label class="f">Duration (months)<input name="months" type="number" min="1" max="36" value="' + esc(p.months || 12) + '"></label><label class="f">Users<input name="seats" type="number" min="1" value="' + esc(p.seats || 10) + '"></label><label class="f">Levels<input name="levels" type="number" min="1" max="10" value="' + esc(p.levels || 3) + '"></label></div><fieldset class="xmods"><legend>Parts</legend>' + all.map(function (s) { return '<label><input type="checkbox" name="mods" value="' + s + '"' + ((p.mods || []).indexOf(s) >= 0 ? ' checked' : '') + '> ' + esc(modName(s)) + '</label>' }).join('') + '</fieldset><p class="err"></p><div class="row"><button class="btn p" type="submit">Save</button><button class="btn" type="button" data-close>Cancel</button></div></form></div>', function (f) {
            f.onsubmit = function (e) { e.preventDefault(); var d = { name: f.name.value.trim(), price: +f.price.value, months: +f.months.value, seats: +f.seats.value, levels: +f.levels.value, mods: $$('input[name=mods]:checked', f).map(function (i) { return i.value }) }; store.put('plans', p.id || uid(), d).then(function () { closeDlg(); toast('Plan saved.'); go('billing') }).catch(function (x) { f.querySelector('.err').textContent = emsg(x) }) };
          });
        });
      };
      $('#xnp').onclick = function () { planDlg() };
      $('#xny').onclick = function () {
        openDlg('<div class="dl"><h2>Record payment</h2><form class="xg"><label class="f">Subscription<select name="tenant" required>' + T.map(function (t) { return '<option value="' + t.id + '">' + esc(t.name + ' (' + t.code + ')') + '</option>' }).join('') + '</select></label><div class="g2"><label class="f">Amount (Toman)<input name="amount" type="number" min="1" required></label><label class="f">Method<select name="method"><option>Card-to-card</option><option>Bank transfer</option><option>In person</option><option>Online gateway</option></select></label></div><label class="f">Reference number<input name="ref" class="ltr"></label><label class="f">Details<input name="note" placeholder="e.g. 12-month renewal"></label>' + (PL.length ? '<label class="f">Plan (optional)<select name="plan"><option value="">—</option>' + PL.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.name + ' — ' + money(p.price)) + '</option>' }).join('') + '</select></label>' : '') + '<p class="err"></p><div class="row"><button class="btn p" type="submit">Save</button><button class="btn" type="button" data-close>Cancel</button></div></form></div>', function (f) {
          if (f.plan) f.plan.onchange = function () { var p = PL.filter(function (x) { return x.id === f.plan.value })[0]; if (p) { f.amount.value = p.price; f.note.value = 'Plan ' + p.name + ' — ' + N(p.months || 12) + ' Month' } };
          f.onsubmit = function (e) { e.preventDefault(); var d = { tenant: f.tenant.value, amount: +f.amount.value, method: f.method.value, ref: f.ref.value.trim(), note: f.note.value.trim(), plan: f.plan ? f.plan.value : '', ts: Math.floor(Date.now() / 1000), by: P.S.user.code, no: Y.length + 1 }; store.put('payments', uid(), d).then(function () { closeDlg(); toast('Payment recorded.'); go('billing') }).catch(function (x) { f.querySelector('.err').textContent = emsg(x) }) };
        });
      };
      $('#pg').onclick = function (e) {
        var b;
        if ((b = e.target.closest('[data-ep]'))) planDlg(PL.filter(function (p) { return p.id === b.dataset.ep })[0]);
        else if ((b = e.target.closest('[data-dp]'))) { if (confirm('Delete this plan?')) store.del('plans', b.dataset.dp).then(function () { go('billing') }) }
        else if ((b = e.target.closest('[data-msg]'))) { var t = T.filter(function (x) { return String(x.id) === b.dataset.msg })[0], s = t.sub || t, d = DL(s.ends), msg = 'سلام، اشتراک «' + t.name + '» در ' + BRAND.name + ' ' + (d < 0 ? N(-d) + ' days, ended' : N(d) + ' روز دیگر (' + D(s.ends) + ') تمام می‌شود') + '. برای تمدید با ما در تماس باشید.'; openDlg('<div class="dl"><h2>Reminder message</h2><textarea rows="5" id="xmsg">' + esc(msg) + '</textarea><div class="row"><button class="btn p" type="button" id="xcp">Copy</button><button class="btn" type="button" data-close>Close</button></div></div>', function () { $('#xcp').onclick = function () { var t2 = $('#xmsg'); t2.select(); try { navigator.clipboard.writeText(t2.value).then(function () { toast('Copied.') }) } catch (er) { document.execCommand('copy'); toast('Copied.') } } }) }
        else if ((b = e.target.closest('[data-inv]'))) invoice(Y.filter(function (y) { return y.id === b.dataset.inv })[0], tName);
      };
    });
  }
  function invoice(y, tName) {
    var w = window.open('', '_blank'); if (!w) { toast('Allow pop-up windows.'); return }
    w.document.write('<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>صورت‌حساب ' + N(y.no || '') + '</title><style>body{font-family:Vazirmatn,Tahoma,sans-serif;padding:40px;color:#1d1640}h1{margin:0}table{width:100%;border-collapse:collapse;margin-top:24px}td,th{border:1px solid #ddd;padding:10px;text-align:right}.t{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #6c3cf0;padding-bottom:12px}.m{color:#7a7396}</style></head><body><div class="t"><div><h1>' + esc(BRAND.name) + '</h1><span class="m">' + esc(BRAND.tagline_fa || '') + '</span></div><div><b>صورت‌حساب شماره ' + N(y.no || 1) + '</b><br><span class="m">' + esc(D(y.ts)) + '</span></div></div>'
      + '<p>مشتری: <b>' + esc(tName(y.tenant)) + '</b></p><table><tr><th>Details</th><th>Payment method</th><th>Reference number</th><th>Amount</th></tr><tr><td>' + esc(y.note || 'Subscription') + '</td><td>' + esc(y.method || '') + '</td><td>' + esc(y.ref || '') + '</td><td><b>' + money(y.amount) + '</b></td></tr></table><p class="m">This invoice confirms the payment made.</p><script>print()<\/script></body></html>'); w.document.close();
  }
  function planPage() {
    return api('GET', '/panel/overview').then(function (o) {
      var s = o.sub, d = DL(s.ends);
      $('#pg').innerHTML = head('My subscription', 'Your company’s plan, capacity and subscription end date.')
        + '<div class="grid g4 mb"><div class="card kpi"><b>' + esc(s.plan || '—') + '</b><span>Plan</span></div><div class="card kpi"><b>' + (d === null ? 'Unlimited' : (d < 0 ? 'Ended' : N(d) + ' day')) + '</b><span>left until end</span></div><div class="card kpi"><b>' + N(o.used) + ' from ' + N(s.seats) + '</b><span>Users</span></div><div class="card kpi"><b>' + N(s.max_levels) + '</b><span>Level</span></div></div>'
        + '<div class="card mb"><h2>Parts of this subscription</h2><p>' + o.modules.map(function (m) { return '<span class="chip">' + esc(modName(m.slug)) + '</span>' }).join(' ') + '</p></div>'
        + '<div class="card mb"><h2>Renewal or upgrade request</h2><form id="xup" class="xg"><label class="f">What do you want?<select name="kind"><option>Renew same plan</option><option>More users</option><option>More levels</option><option>More parts (modules)</option><option>Higher plan</option></select></label><label class="f">Description<textarea name="note" rows="3" placeholder="e.g. 10 more users and File Manager"></textarea></label><label class="f">Contact phone<input name="phone" class="ltr" value="' + esc((P.S.profile && P.S.profile.phone) || '') + '"></label><p class="err"></p><button class="btn p" type="submit">Send request</button></form></div>';
      var f = $('#xup');
      f.onsubmit = function (e) { e.preventDefault(); api('POST', '/signup', { name: P.S.user.name, company: o.tenant.name + ' (' + o.tenant.code + ')', phone: f.phone.value, email: (P.S.profile && P.S.profile.email) || '', note: '[' + f.kind.value + '] ' + f.note.value }).then(function () { toast('Your request was sent to the ecosystem admin.'); f.reset() }).catch(function (x) { f.querySelector('.err').textContent = emsg(x) }) };
    });
  }

  /* ═════════ اتصال به پنل ═════════ */
  NAV_ADMIN.splice(NAV_ADMIN.length - 1, 0, ['billing', 'Sales & payments'], ['activity', 'Activity'], ['security', 'Account security']);
  NAV_OWNER.splice(NAV_OWNER.length - 1, 0, ['perms', 'Permissions'], ['activity', 'Activity'], ['plan', 'My subscription'], ['security', 'Account security']);
  A.billing = billingPage; A.activity = activityPage; A.security = securityPage;
  O.perms = permsPage; O.activity = activityPage; O.plan = planPage; O.security = securityPage;
  var wrapOv = function (M) { var f = M.overview; M.overview = function () { return f.apply(this, arguments).then(function (x) { return decCard().then(function (card) { var h = $('#pg .head'); if (h && h.parentNode) h.parentNode.insertBefore(card, h.nextSibling); refreshBell(); return x }).catch(function () { return x }) }) } };
  wrapOv(A); wrapOv(O);
  var u0 = O.users; O.users = function () { return u0.apply(this, arguments).then(function (x) { var r = $('#pg .head .row'); if (r && !$('#xim')) { var b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.id = 'xim'; b.textContent = 'ورود گروهی (اکسل / CSV)'; b.onclick = importDlg; r.insertBefore(b, r.firstChild) } return x }) };
  P.onNav = function () {
    var br = $('#nav .brand');
    if (br && !$('#xtools')) { var t = document.createElement('div'); t.id = 'xtools'; t.innerHTML = '<button type="button" class="xs" id="xSrch"><span>⌕ جست‌وجو</span><kbd>⌘K</kbd></button><button type="button" class="xb" id="xBell" aria-label="Notifications">🔔<em></em></button>'; br.parentNode.insertBefore(t, br.nextSibling); $('#xSrch').onclick = palette; $('#xBell').onclick = openBell; refreshBell() }
  };
  if (P.S && $('#nav .brand')) P.onNav();

  var css = document.createElement('style'); css.textContent = [
    '#xtools{display:flex;gap:6px;margin:0 0 8px}#xtools button{border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#fff;border-radius:11px;min-height:38px;cursor:pointer;font:inherit;font-size:13px}',
    '#xtools .xs{flex:1;display:flex;align-items:center;justify-content:space-between;padding:0 10px}#xtools kbd{font:11px ui-monospace,monospace;opacity:.7;border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:0 5px}',
    '#xtools .xb{width:42px;position:relative}#xtools .xb em{position:absolute;top:-5px;left:-5px;min-width:18px;height:18px;border-radius:9px;background:var(--lime,#c6f432);color:#141a05;font:700 11px/18px Vazirmatn,sans-serif;font-style:normal;display:none}#xtools .xb.on em{display:block}',
    '.xdec{display:grid;gap:8px}.xd{display:grid;grid-template-columns:36px minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:14px;background:var(--card2)}.xd.seen{opacity:.55}',
    '.xd .xi{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--card);font-size:17px}.xd.bad{border-inline-start:3px solid var(--bad)}.xd.warn{border-inline-start:3px solid var(--warn)}.xt b{display:block;font-size:14px}.xt small{color:var(--muted);font-size:12px}',
    '.xdc h2,.card h2{display:flex;align-items:center;gap:8px}',
    '.xpal{width:min(620px,92vw)}.xpal input{font-size:16px;min-height:48px}#xr{display:grid;gap:4px;margin:10px 0;max-height:52vh;overflow:auto}.xo{display:grid;grid-template-columns:28px 1fr auto;gap:8px;align-items:center;text-align:right;border:0;background:transparent;border-radius:10px;padding:9px 10px;cursor:pointer;font:inherit;color:var(--ink)}.xo.on,.xo:hover{background:var(--card2)}.xo small{color:var(--muted)}.xh{color:var(--muted);font-size:11px}',
    '.xperm select{min-height:36px;font-size:13px}.xnote{color:var(--muted);font-size:12.5px}.xlv{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}.xlv>div{border:1px solid var(--line);border-radius:12px;padding:10px;background:var(--card2)}.xlv small{display:block;color:var(--muted);font-size:12px}',
    '.g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;margin-bottom:14px}.xg{display:grid;gap:10px}.xh3{font-size:14px;margin:16px 0 8px}.xul{margin:0;padding-inline-start:18px;color:var(--muted);font-size:13px}',
    '.xbar{display:grid;grid-template-columns:repeat(4,1fr);gap:4px}.xbar i{height:5px;border-radius:3px;background:var(--line2)}.xbar i.on.s1{background:var(--bad)}.xbar i.on.s2{background:var(--warn)}.xbar i.on.s3,.xbar i.on.s4{background:var(--ok)}',
    '.xplans{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}.xplan{border:1px solid var(--line);border-radius:16px;padding:14px;background:var(--card2);display:grid;gap:4px}.xplan strong{font-size:20px}.xplan small{color:var(--muted);font-size:12px}',
    '.xmods{border:1px solid var(--line);border-radius:12px;display:flex;flex-wrap:wrap;gap:8px 14px;padding:10px}.xmods label{display:flex;gap:6px;align-items:center;font-size:13px}#xt{margin-top:8px;font-family:ui-monospace,monospace;font-size:13px}'
  ].join('\n'); document.head.appendChild(css);
})();
