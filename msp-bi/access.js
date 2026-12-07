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
  var A = S && S.acc, ALL = ['upload', 'files', 'aiplan', 'progress', 'delays', 'answer', 'manage', 'map', 'all'];
  var full = !S || S.role === 'admin' || (A && A.title === 'dadmin') || !S.tc || !A || A.full || A.legacy;
  var perms = full ? ALL.slice() : (A.perms || []).slice(), projects = full ? [] : (A.projects || []).map(String);
  /* VX-187: execution titles always report delays and progress — the site page is useless without them (before: Project manager had no 'delays', so the delay form never showed) */
  if (!full && A && /^(pm|control|sup|eng|expert)$/.test(A.title)) ['delays', 'progress'].forEach(function (k) { if (perms.indexOf(k) < 0) perms.push(k) });
  var api = {
    title: A ? A.title : '', name: A ? A.name : '', full: full, projects: projects,
    can: function (k) { return perms.indexOf(k) >= 0 },
    allProjects: function () { return full || perms.indexOf('all') >= 0 || !projects.length },
    sees: function (code) { return api.allProjects() || projects.indexOf(String(code)) >= 0 },
    /* phone pages each person may open (first = their own):
       execution titles (pm, control, sup, eng) → supervisor + project manager, own first; others 2+ projects → both · all → deputy of execution + both;
       secretary → secretary + CEO · executive affairs expert → own + deputy + supervisor + PM · design manager → own + designer · designer → own */
    phoneRoles: function () {
      if (full) return ['dep', 'exp', 'pm', 'sup', 'ceo', 'sec', 'dm', 'dsg'];
      var t = api.title, all = perms.indexOf('all') >= 0, n = projects.length;
      if (t === 'secretary') return ['sec', 'ceo'];
      if (t === 'expert') return ['exp', 'dep', 'sup', 'pm'];
      if (t === 'dmgr') return ['dm', 'dsg'];
      if (t === 'designer') return ['dsg'];
      if (t === 'director') return ['ceo', 'dep', 'pm', 'sup'];
      if (t === 'deputy' || t === 'dadmin' || all) return ['dep', 'pm', 'sup'];
      /* VX-187: project managers, project control, supervisors and site engineers open both the supervisor and the project-manager page, own page first, whatever the number of projects */
      if (t === 'pm' || t === 'control') return ['pm', 'sup'];
      if (t === 'sup' || t === 'eng' || n >= 2) return ['sup', 'pm'];
      return ['sup'];
    },
    phoneRole: function () { return api.phoneRoles()[0] }
  };
  window.VXACC = api;
  var H = document.documentElement; ALL.forEach(function (k) { if (!api.can(k)) H.classList.add('acc-no-' + k) });
  if (!full) H.classList.add('acc-' + (String(api.title || 'member').trim().replace(/\s+/g, '-') || 'member')); /* VX-184: titles with spaces ("Site supervisor") threw and stopped the page */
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
