/* پنل کاربری — تب «فایل منیجر» (فقط مدیر اکوسیستم): بخش‌های پلتفرم VII، وضعیت هر بخش و اتصال آن به پلتفرم‌های دیگر.
   داده‌ی زنده از  /data/file-manager/state/main ؛ یادداشت‌های شما در  /data/admin/filemap/main */
(function () {
  'use strict';
  var P = window.TSP; if (!P) return;
  var $ = P.$, esc = P.esc, api = P.api, head = P.head, fa = P.fa, toast = P.toast, B = window.BRAND || { platforms: [] };
  var fsz = function (b) { b = +b || 0; var u = ['B', 'KB', 'MB', 'GB'], i = 0; while (b >= 1024 && i < 3) { b /= 1024; i++ } return (i ? b.toFixed(1) : b) + ' ' + u[i] };
  var SEC = [
    ['browse', 'Browse files', 'Coloured glass folders with count and size, tile and list views, group by type or date, path at the top.', 'ready'],
    ['tidy', 'One-tap sort', 'Loose files in each folder go to their type folder; the plan is shown first and can be undone.', 'ready'],
    ['clean', 'Free up space', 'Duplicates, installers, unfinished downloads, old and large files and old map revisions; each suggestion says why.', 'ready'],
    ['ws', 'Workspaces', 'Folders and files of one job from anywhere in File Manager on one page, without copying or moving.', 'ready'],
    ['search', 'Search everywhere', 'با ⌘K: اول پوشه‌ها، بعد فایل‌ها، بعد کلمه‌ی داخل یادداشت‌ها و نشانک‌ها.', 'ready'],
    ['dual', 'Two panes', 'دو پوشه کنار هم؛ کپی (F5) و انتقال (F6) انتخاب‌شده‌ها به سمت دیگر.', 'ready'],
    ['peek', 'Quick look and text edit', 'تصویر، ویدیو، صدا و PDF بدون دانلود باز می‌شوند؛ یادداشت‌های متنی (Markdown) همان‌جا ویرایش می‌شوند.', 'ready'],
    ['bm', 'Bookmarks', 'Work links with category and tag, beside files.', 'ready'],
    ['links', 'Connect to platforms', 'Each folder or file links to a project, letter, client… and shows on the Connections page.', 'part'],
    ['store', 'Store the files themselves on the server', 'The list and details are on the hub, but the files stay on the uploader’s device. After the server is set up, files move to the server and are shared between users.', 'todo'],
    ['perm', 'Folder access by level', 'Each folder visible only to allowed levels and roles (from the Permissions tab).', 'todo'],
    ['ver', 'Versions of each file', 'Keep version history of drawings and schedules and compare them.', 'todo']
  ];
  var FLOW = {
    'project-control': ['پوشه‌ی هر پروژه، نسخه‌های برنامه (MPP) و نقشه‌ها', 'part'], mail: ['Letter attachments are picked from File Manager', 'todo'], messenger: ['Files sent in chat', 'todo'],
    'users-panel': ['Single sign-in and (later) folder access', 'part'], 'executive-desk': ['Meeting documents', 'todo'], crm: ['Client contracts and documents', 'todo'], designer: ['Design and render files', 'todo'], portfolio: ['Portfolio images', 'todo'], training: ['Handouts and videos', 'todo']
  };
  var ST = { ready: ['Ready', 'ok'], part: ['Part ready', 'warn'], todo: ['Planned', ''] };
  var pill = function (s) { return '<span class="pill ' + ST[s][1] + '" style="font-size:11px;border-radius:99px;padding:2px 10px;background:' + (s === 'ready' ? 'rgba(53,194,122,.18);color:#1f9d6b' : s === 'part' ? 'rgba(240,165,58,.2);color:#b8741a' : 'rgba(127,127,140,.18);color:inherit') + '">' + ST[s][0] + '</span>' };
  function page() {
    return Promise.all([api('GET', '/data/file-manager/state/main').catch(function () { return null }), api('GET', '/data/admin/filemap/main').catch(function () { return null })]).then(function (r) {
      var D = r[0] && r[0].data, notes = (r[1] && r[1].data) || {}, rev = (r[1] && r[1].rev) || 0, nodes = D ? Object.keys(D.nodes).map(function (k) { return D.nodes[k] }) : [];
      var files = nodes.filter(function (n) { return n.type === 'file' && !n.trash }), by = {}; nodes.forEach(function (n) { (n.links || []).forEach(function (l) { by[l.p] = (by[l.p] || 0) + 1 }) });
      var kpi = function (v, t) { return '<div class="card kpi"><b>' + v + '</b><span>' + t + '</span></div>' };
      var h = head('File Manager', 'پلتفرم VII — بخش‌ها، وضعیت هر کدام و اتصالش به بقیه‌ی اکوسیستم. یادداشت خودتان را کنار هر بخش بنویسید.', '<a class="btn pri" href="../files/" target="_blank" rel="noopener">Open File Manager</a>');
      h += '<div class="grid g4 mb">' + kpi(fa(files.length), 'File') + kpi('<span dir="ltr">' + fsz(files.reduce(function (s, f) { return s + (f.size || 0) }, 0)) + '</span>', 'Recorded size') + kpi(fa(D ? D.ws.length : 0), 'Workspace') + kpi(fa(Object.keys(by).reduce(function (s, k) { return s + by[k] }, 0)), 'Connect to platforms') + '</div>';
      if (!D) h += '<div class="card mb">Nobody has opened File Manager yet; sample data is created at first sign-in.</div>';
      h += '<div class="card mb"><h2 style="margin:0 0 12px;font-size:16px">Parts</h2><div class="grid g2">' + SEC.map(function (s) { return '<div class="card" style="background:var(--card2);display:grid;gap:8px"><div style="display:flex;gap:8px;align-items:center;justify-content:space-between"><b>' + s[1] + '</b>' + pill(s[3]) + '</div><small style="color:var(--muted);line-height:1.8">' + s[2] + '</small><input class="fmN" data-k="' + s[0] + '" value="' + esc(notes[s[0]] || '') + '" placeholder="Your note for this part…" aria-label="یادداشت ' + s[1] + '" style="width:100%"></div>' }).join('') + '</div></div>';
      h += '<div class="card"><h2 style="margin:0 0 12px;font-size:16px">Connections to other platforms</h2><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr style="text-align:start;color:var(--muted);font-size:12px"><th style="text-align:start;padding:8px">Platform</th><th style="text-align:start;padding:8px">What is exchanged</th><th style="text-align:start;padding:8px">Saved connection</th><th style="text-align:start;padding:8px">Status</th></tr></thead><tbody>' +
        (B.platforms || []).filter(function (p) { return FLOW[p.slug] }).map(function (p) { return '<tr style="border-top:1px solid var(--line)"><td style="padding:10px 8px;white-space:nowrap"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + p.color + ';margin-inline-end:8px"></i><b>' + p.n + ' — ' + esc(p.fa) + '</b></td><td style="padding:10px 8px">' + FLOW[p.slug][0] + '</td><td style="padding:10px 8px">' + fa(by[p.slug] || 0) + '</td><td style="padding:10px 8px">' + pill(FLOW[p.slug][1]) + '</td></tr>' }).join('') + '</tbody></table></div></div>';
      $('#pg').innerHTML = h;
      var t = 0; $('#pg').addEventListener('input', function (e) { if (!e.target.classList.contains('fmN')) return; notes[e.target.dataset.k] = e.target.value; clearTimeout(t); t = setTimeout(function () { api('PUT', '/data/admin/filemap/main', { data: notes, base_rev: rev, op_id: 'fmn' + Date.now() }).then(function (x) { rev = x.rev || rev + 1 }, function () { toast('Note not saved.') }) }, 600) });
    });
  }
  var at = 2; P.NAV_ADMIN.forEach(function (x, i) { if (x[0] === 'sitemap') at = i + 1 });
  P.NAV_ADMIN.splice(at, 0, ['filemap', 'File Manager']); P.A.filemap = page;
})();
