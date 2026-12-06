/* VX-102 · msp-bi access from the control panel (Dashboard access): job title → permissions + assigned projects.
   Session (vxSess.acc, set at sign-in): {title, name, perms:[upload, files, aiplan, progress, delays, answer, manage, all], projects:[codes], full}.
   Effects (root, not per page):
   - html.acc-no-<perm> classes hide what the person may not do (CSS below);
   - without "all", only the assigned projects' data is loaded at all (file lists of msp-bi / msp-docs are filtered by code);
   - read-only (VX_RO) when the title has no upload / manage / files;
   - phone: the title picks the phone role (site supervisor / engineer → supervisor view on one project, project manager → PM board). */
(function () {
  'use strict';
  var S = null; try { S = JSON.parse(localStorage.getItem('vxSess') || sessionStorage.getItem('vxSess') || 'null') } catch (e) { }
  var A = S && S.acc, ALL = ['upload', 'files', 'aiplan', 'progress', 'delays', 'answer', 'manage', 'all'];
  var full = !S || S.role === 'admin' || !S.tc || !A || A.full || A.legacy;
  var perms = full ? ALL.slice() : (A.perms || []), projects = full ? [] : (A.projects || []).map(String);
  var api = {
    title: A ? A.title : '', name: A ? A.name : '', full: full, projects: projects,
    can: function (k) { return perms.indexOf(k) >= 0 },
    allProjects: function () { return full || perms.indexOf('all') >= 0 || !projects.length },
    sees: function (code) { return api.allProjects() || projects.indexOf(String(code)) >= 0 },
    phoneRole: function () { var t = api.title; return t === 'sup' || t === 'eng' ? 'sup' : t === 'pm' || t === 'control' ? 'pm' : t === 'director' ? 'ceo' : '' }
  };
  window.VXACC = api;
  var H = document.documentElement; ALL.forEach(function (k) { if (!api.can(k)) H.classList.add('acc-no-' + k) });
  if (!full) H.classList.add('acc-' + (api.title || 'member'));
  var css = 'html.acc-no-upload #fiTabs [data-ft=dc],html.acc-no-upload #fiTabs [data-ft=st],html.acc-no-upload #fiTabs [data-ft=mpp],html.acc-no-upload #dcIn,html.acc-no-upload #fiIn{display:none!important}' +
    'html.acc-no-files .fdz[for=vxDocIn],html.acc-no-files [data-vxdocdel]{display:none!important}' +
    'html.acc-no-aiplan #v-aip [data-save]{display:none!important}' +
    'html.acc-no-progress .vxwi,html.acc-no-progress [data-vxws],html.acc-no-progress .mrec,html.acc-no-progress .mpgi,html.acc-no-progress [data-mpgsave]{display:none!important}' +
    'html.acc-no-delays [data-mrs=dl]{display:none!important}' +
    'html.acc-no-answer [data-mdok],html.acc-no-answer [data-mdno],html.acc-no-answer [data-mans]{display:none!important}';
  var st = document.createElement('style'); st.id = 'vxAccCss'; st.textContent = css; (document.head || H).appendChild(st);
  /* only assigned projects: filter file lists at the source, so nothing of other projects is ever loaded */
  if (!api.allProjects()) {
    var hook = function () {
      var C = window.VX_CLOUD; if (!C || !C.listFiles || C.__acc) return !!(C && C.__acc); C.__acc = 1; var L = C.listFiles.bind(C);
      C.listFiles = function (site) { return L.apply(null, arguments).then(function (F) { if (!/^msp-(bi|docs)/.test(String(site))) return F; return (F || []).filter(function (f) { var m = /^(\d{3,6})(?:[_-]|__)/.exec(String(f.name)); return !m || api.sees(m[1]) }) }) };
      return true
    };
    if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 100) clearInterval(iv) }, 50) }
  }
})();
(function(){var st=document.createElement('style');st.textContent='html.acc-lockrole [data-mrole]{pointer-events:none}html.acc-lockrole [data-mrole] svg,html.acc-lockrole [data-mrole] .chev{display:none}';(document.head||document.documentElement).appendChild(st)})();
