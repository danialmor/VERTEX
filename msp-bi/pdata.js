/* VERTEX · Project data tab.
   One place for everything stored under a project code: project information (file or manual),
   schedule versions (MPP / Excel), files on the server named <code>_..., Excel rows that belong
   to the code (delay requests) and saved AI plans. The project follows the site-wide selector. */
(function () {
  'use strict';
  var D = function () { return window.VX_PD };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) };
  var $ = function (q) { return document.querySelector(q) };
  var KIND = function (n) { n = String(n).toLowerCase(); return /\.mpp$/.test(n) ? 'MPP' : /\.(xlsx|xls)$/.test(n) ? 'Excel' : /\.csv$/.test(n) ? 'CSV' : /\.xml$/.test(n) ? 'XML' : /\.pdf$/.test(n) ? 'PDF' : 'File' };
  var INFO = [['name', 'Name'], ['stage', 'Stage'], ['pct', '% complete'], ['pm', 'Project manager'], ['sup', 'Supervisor'], ['emp', 'Employer'], ['user', 'User'], ['start', 'Start'], ['finish', 'Finish'], ['months', 'Months'], ['dur', 'Duration'], ['contract', 'Contract'], ['areaU', 'Area (units)'], ['areaE', 'Land area'], ['roofs', 'Roofs']];
  var CF = { L: null, busy: 0, t: 0 };
  function cloud() { if (CF.busy || (Date.now() - CF.t < 60000) || !window.VX_CLOUD) return; CF.busy = 1; Promise.resolve(VX_CLOUD.ready).then(function () { return VX_CLOUD.listFiles('msp-bi') }).then(function (L) { CF.L = (L || []).map(function (x) { return { name: x.name, by: x.by || '', ts: x.ts ? Math.round(x.ts / 1000) : 0 } }); CF.t = Date.now() }).catch(function () { CF.t = Date.now() }).then(function () { CF.busy = 0; if (vis()) render() }) }
  function filesOf(c) { if (!window.VX_CLOUD) return D().files(c); cloud(); return CF.L === null ? null : CF.L.filter(function (x) { var m = /^(\d{3,6})[_-]/.exec(x.name); return m && m[1] === String(c) }) }

  var css = '#v-pdata .pdx{height:calc(100svh - 200px);min-height:420px;display:flex;flex-direction:column;gap:10px}'
    + '#v-pdata .pdb{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#v-pdata .pdb button{min-height:38px;padding:0 12px;border-radius:999px;border:1px solid var(--line2);background:var(--glass2);color:var(--ink);font:inherit;font-size:12px;cursor:pointer}#v-pdata .pdb button[aria-pressed=true]{background:var(--ink);color:var(--bg1);border-color:transparent}#v-pdata .pdb select{height:30px;border-radius:999px;border:1px solid var(--line2);background:var(--glass2);color:var(--ink);padding:0 10px;font:inherit;font-size:12px}'
    + '#v-pdata .pdg{flex:1;min-height:0;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:10px}#v-pdata .pdg.one{grid-template-columns:1fr}'
    + '#v-pdata .pc{border-radius:16px;background:var(--glass2);border:1px solid var(--line);padding:10px 12px;display:flex;flex-direction:column;min-height:0}#v-pdata .pc h3{margin:0 0 6px;font-size:13px;display:flex;align-items:center;gap:6px}#v-pdata .pc h3 .n{margin-inline-start:auto;font-size:11px;font-weight:600;padding:1px 8px;border-radius:999px;background:var(--glass);border:1px solid var(--line)}#v-pdata .pc h3 .n.z{opacity:.5}#v-pdata .pc .bd{flex:1;min-height:0;overflow:auto;font-size:12px}'
    + '#v-pdata .kv{display:grid;grid-template-columns:auto 1fr;gap:3px 10px}#v-pdata .kv dt{opacity:.6}#v-pdata .kv dd{margin:0;font-weight:600}'
    + '#v-pdata .li{display:flex;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid var(--line)}#v-pdata .li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#v-pdata .li small{opacity:.6;white-space:nowrap}#v-pdata .li span.tg{flex:0 0 auto}#v-pdata .tg{font-size:10px;font-weight:700;padding:1px 6px;border-radius:6px;background:color-mix(in srgb,var(--brand,#2f78c4) 14%,transparent);white-space:nowrap}#v-pdata .tg.r{background:#fee4e2;color:#b42318}#v-pdata .tg.g{background:#dcfae6;color:#067647}'
    + '#v-pdata .em{opacity:.6;font-size:12px;padding:8px 0}#v-pdata .lk{all:unset;cursor:pointer;font-size:11.5px;text-decoration:underline;opacity:.8}'
    + '#v-pdata table{width:100%;border-collapse:collapse;font-size:12px}#v-pdata th{text-align:start;font-size:11px;opacity:.7;font-weight:600;padding:6px 8px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--t-surface,var(--bg1))}#v-pdata td{padding:6px 8px;border-bottom:1px solid var(--line);white-space:nowrap}#v-pdata tr[data-pdo]{cursor:pointer}#v-pdata tr[data-pdo]:hover td{background:var(--glass)}#v-pdata td.c{text-align:center}#v-pdata td .z{opacity:.35}'
    + '@media(max-width:980px){#v-pdata .pdg{grid-template-columns:1fr;grid-auto-rows:minmax(220px,auto)}#v-pdata .pdx{height:auto}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var AIP = function (c) { try { if (window.VXAIPLAN && VXAIPLAN.latest) { var x = VXAIPLAN.latest(c); return x ? [x] : [] } var s = JSON.parse(localStorage.getItem('vxAiPlans') || 'null'); return (s && s.plans && s.plans[c]) || [] } catch (e) { return [] } };
  function counts(c) {
    var d = D(), sc = d.sched(c), f = filesOf(c);
    return { info: d.info(c) ? 1 : 0, ver: sc.hist.length || sc.files.length, files: f ? f.length : null, mpp: f ? f.filter(function (x) { return KIND(x.name) === 'MPP' }).length : 0, xl: f ? f.filter(function (x) { return KIND(x.name) !== 'MPP' }).length : 0, dl: d.delays(c,registry).length, ai: AIP(c).length, sc: sc, f: f };
  }
  var cell = function (n) { return n == null ? '<span class="z">…</span>' : n ? '<b>' + n + '</b>' : '<span class="z">—</span>' };
  var card = function (title, n, body) { return '<div class="pc"><h3>' + title + '<span class="n' + (n ? '' : ' z') + '">' + (n == null ? '…' : n) + '</span></h3><div class="bd">' + body + '</div></div>' };

  var registry=[], view='active', focusCode='', busy=false, notice='';
  function group(x){return x.deleted?'deleted':x.arch?'archive':'active'}
  function actions(x){
    if(window.VX_RO||window.VXDEMO)return '';
    function action(k,label){return '<button type="button" class="btn light" data-pdaction="'+k+'" data-code="'+esc(x.uid)+'"'+(busy?' disabled':'')+'>'+label+'</button>'}
    return (x.deleted||x.arch?action('restore','Restore'):action('archive','Archive'))+(x.deleted?'':' '+action('delete','Delete'))
  }
  async function move(code,action){
    if(busy)return false;
    busy=true;notice='';
    try{
      if(action==='delete'){
        if(!window.VXD)throw Error('Confirmation is unavailable. Reload the page.');
        if(!await VXD.confirm('Move project '+code+' to Deleted? You can restore it later. Schedules, reports and files will be kept.'))return false
      }
      await D().change(code,action);
      focusCode='';
      notice='Project '+code+' '+({delete:'moved to Deleted',archive:'archived',restore:'restored to Active'})[action]+'.';
      return true
    }catch(e){notice='Change not confirmed. '+(e.conflict?'Another user made a change. Refresh and retry.':e.message);throw e}
    finally{busy=false;render()}
  }
  function overview(L) {
    var R = L.map(function (p) { return { p: p, k: counts(p.uid) } });
    return '<div class="pdg one"><div class="pc"><h3>' + ({active:'Active projects',archive:'Archived projects',deleted:'Deleted projects'})[view] + '</h3><div class="bd"><table><thead><tr><th>Code</th><th>Project</th><th>Project info</th><th>Schedule versions</th><th>MPP files</th><th>Excel / other files</th><th>Delay rows</th><th>AI plans</th><th>Actions</th></tr></thead><tbody>'
      + R.map(function (r) { return '<tr data-pdo="' + esc(r.p.uid) + '"><td><b>' + esc(r.p.uid) + '</b></td><td>' + esc(r.p.en || r.p.n) + ' <small style="opacity:.6">' + esc(r.p.en ? r.p.n : '') + '</small>' + (r.p.arch ? ' <small class="tg">archived</small>' : r.p.nosched ? ' <small style="opacity:.6">· no schedule yet</small>' : '') + '</td><td class="c">' + (r.k.info ? '<span class="tg g">yes</span>' : '<span class="tg r">missing</span>') + '</td><td class="c">' + cell(r.k.ver) + '</td><td class="c">' + cell(r.k.f ? r.k.mpp : null) + '</td><td class="c">' + cell(r.k.f ? r.k.xl : null) + '</td><td class="c">' + cell(r.k.dl) + '</td><td class="c">' + cell(r.k.ai) + '</td><td>' + actions(r.p) + '</td></tr>' }).join('')
      + (L.length?'':'<tr><td colspan="9">No projects in this list.</td></tr>') + '</tbody></table><p class="em">Files are matched by the code at the start of their name (for example <b>1007_2026-11-28.xlsx</b>). Click a project to see everything stored for it.</p></div></div></div>';
  }

  function one(p) {
    var d = D(), c = p.uid, k = counts(c), I = d.info(c);
    var info = I ? '<dl class="kv">' + INFO.filter(function (q) { return I[q[0]] != null && I[q[0]] !== '' }).map(function (q) { var v = I[q[0]]; if (/start|finish/.test(q[0]) && typeof v === 'number') v = d.jd(v); if (q[0] === 'pct') v = Math.round(v) + '%'; return '<dt>' + q[1] + '</dt><dd>' + esc(v) + '</dd>' }).join('') + '</dl><p class="em">Source: ' + esc(d.infoSrc() || 'file') + '</p>' : '<p class="em">No project information for code ' + esc(c) + ' yet.</p>';
    if(!p.arch&&!p.deleted&&!window.VX_RO&&!window.VXDEMO)info += '<button type="button" class="lk" data-pded="' + esc(c) + '">' + (I ? 'Edit manually' : 'Add manually') + '</button>';
    var sc = k.sc, ver = sc.hist.slice().reverse();
    var sched = (sc.files.length ? sc.files.map(function (f) { return '<div class="li"><span class="tg">Current</span><span dir="ltr">' + esc(f.file) + '</span><small>' + f.n + ' activities</small></div>' }).join('') : '')
      + (ver.length ? ver.map(function (h) { return '<div class="li"><span>Version ' + esc(d.jd(h.d)) + '</span><small>' + (h.pr != null ? Math.round(h.pr) + '% done' : '') + (h.pl != null ? ' · plan ' + Math.round(h.pl) + '%' : '') + '</small></div>' }).join('') : '')
      || '<p class="em">No schedule loaded for this code.</p>';
    var f = k.f, files = f === null ? '<p class="em">Reading the server list…</p>' : f.length ? f.slice().sort(function (a, b) { return a.name < b.name ? 1 : -1 }).map(function (x) { return '<div class="li"><span class="tg">' + KIND(x.name) + '</span><span dir="ltr">' + esc(x.name) + '</span><small>' + esc(x.by) + (x.ts ? ' · ' + esc(d.jdt(x.ts * 1000)) : '') + '</small></div>' }).join('') : '<p class="em">No files on the server start with ' + esc(c) + '_.</p>';
    var DL = d.delays(c,registry), dl = DL.length ? '<table><thead><tr><th>Activity</th><th>Days</th><th>Cause</th><th>Date</th><th>Status</th></tr></thead><tbody>' + DL.map(function (x) { return '<tr><td style="white-space:normal">' + esc(x.act) + '</td><td>' + esc(x.days) + '</td><td>' + esc(x.cause) + '</td><td>' + esc(x.date) + '</td><td>' + esc(x.st) + '</td></tr>' }).join('') + '</tbody></table>' : '<p class="em">No Excel rows (delay requests) for this project.</p>';
    var A = AIP(c), ai = A.length ? A.map(function (x) { return '<div class="li"><span>' + esc(x.title) + '</span><small>' + (x.at ? esc(d.jdt(x.at)) : '') + '</small></div>' }).join('') : '<p class="em">No saved AI plans.</p>';
    var SR = window.VXSTRUCT ? VXSTRUCT.get(c) : null, AN = window.VXSTRUCT && window.__vxP && __vxP(c) ? VXSTRUCT.analyse(__vxP(c)) : null;
    var struct = AN && AN.levels.length ? AN.levels.slice(0, 5).map(function (x) { var r = (SR && SR.levels && SR.levels[x.L]) || x.role, m = (SR ? SR.main : AN.main) === x.L; return '<div class="li"><span class="tg' + (m ? ' g' : '') + '">L' + x.L + '</span><span>' + esc((VXSTRUCT.ROLES[r] || r).split(' (')[0]) + (m ? ' · <b>main</b>' : '') + ' — <small>' + esc(x.sample.slice(0, 3).join(' · ')) + '</small></span></div>' }).join('') + '<p class="em">' + (SR ? (SR.by === 'user' ? 'Confirmed by you.' : 'Worked out automatically from the activity names.') : 'Not checked yet.') + '</p><button type="button" class="lk" data-pdst="' + esc(c) + '">Review the structure</button>' : '<p class="em">Upload a schedule to see its structure.</p>';
    var gaps = [];
    if (!I) gaps.push('project information'); if (!k.ver) gaps.push('schedule'); if (f && !k.mpp) gaps.push('MPP file');
    var miss = gaps.length ? '<div class="li"><span class="tg r">Missing</span><span>' + gaps.join(', ') + '</span></div>' : '<div class="li"><span class="tg g">Complete</span><span>Information, schedule and MPP file are all present.</span></div>';
    return '<div class="pdg">' + card('Project information', I ? 1 : 0, info) + card('Schedule versions (MPP / Excel)', k.ver, sched) + card('Files on the server', f ? f.length : null, files)
      + card('Excel rows for this code', DL.length, dl) + card('Schedule structure', AN ? AN.levels.length : 0, struct) + card('Saved AI plans', A.length, ai) + card('Status', gaps.length ? gaps.length : 0, miss + '<p class="em">Upload files named <b>' + esc(c) + '_YYYY-MM-DD.xlsx</b> or <b>' + esc(c) + '_name.mpp</b> in the Upload tab and they are filed here automatically.</p>') + '</div>';
  }

  function render() {
    var v = $('#v-pdata .pdx'); if (!v || !D()) return;
    var d = D(), all=registry=d.all(), L=all.filter(function(x){return group(x)===view}), sel = view==='active'?(d.sel()||focusCode):focusCode, p = L.filter(function (x) { return x.uid === sel })[0];
    var sum = L.reduce(function (a, x) { var k = counts(x.uid); a.i += k.info; a.f += k.f ? k.f.length : 0; return a }, { i: 0, f: 0 });
    var stt = $('#pdStats'); if (stt) stt.innerHTML = [['M3 7h18M3 12h18M3 17h18', L.length, 'Projects'], ['M20 6 9 17l-5-5', sum.i, 'With information'], ['M4 4h10l6 6v10H4z', sum.f, 'Files filed']].map(function (c) { return '<div class="stat"><span class="ic"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + c[0] + '"/></svg></span><div><b>' + c[1] + '</b><small>' + c[2] + '</small></div></div>' }).join('');
    var bar='<div class="pdb bar">'+['active','archive','deleted'].map(function(k){
      return '<button type="button" data-pdview="'+k+'" aria-pressed="'+(view===k)+'">'+({active:'Active',archive:'Archive',deleted:'Deleted'})[k]+' ('+all.filter(function(x){return group(x)===k}).length+')</button>'
    }).join('')+'<select data-pdsel aria-label="Project"><option value="">All in this list</option>'+L.map(function(x){
      return '<option value="'+esc(x.uid)+'"'+(x.uid===sel?' selected':'')+'>'+esc(x.uid+' · '+x.n)+'</option>'
    }).join('')+'</select>';
    if(view==='archive')bar+='<label><input type="checkbox" data-pdreview'+(d.reviewing()?' checked':'')+'> Show archived projects in dashboard lists</label>';
    if(p)bar+=actions(p);
    if(!window.VX_RO&&!window.VXDEMO)bar+='<button type="button" data-pded="">Add a project</button>';
    bar+='<span role="status">'+esc(notice||(!d.ready()&&!window.VXDEMO?'Archive status not confirmed.':''))+'</span></div>';
    v.innerHTML=bar+(p?one(p):overview(L));
    if(typeof window.fitBoxes==='function')window.fitBoxes();
  }
  function choose(code){
    focusCode=view==='active'?'':(code||'');
    if(view==='active')D().set(code||'all');
    render()
  }
  var vis = function () { var v = document.getElementById('v-pdata'); return v && v.classList.contains('active') };

  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#v-pdata')) return;
    var a=e.target.closest('[data-pdaction]');
    if(a){move(a.dataset.code,a.dataset.pdaction).catch(function(){});return}
    var r=e.target.closest('[data-pdo]'); if(r){choose(r.dataset.pdo);return}
    var b = e.target.closest('button'); if (!b) return;
    if(b.dataset.pdview){view=b.dataset.pdview;notice='';choose('');return}
    if (b.dataset.pdst != null) { if (window.VXSTRUCT) VXSTRUCT.review(b.dataset.pdst).then(function () { render() }); return }
    if (b.dataset.pded != null) { D().edit(b.dataset.pded || 'new'); return }
  });
  document.addEventListener('change', function (e) { var t = e.target; if(t.hasAttribute('data-pdreview')){D().review(t.checked);return} if (t.closest && t.closest('#v-pdata') && t.hasAttribute('data-pdsel')) { choose(t.value) } });
  var v0 = document.getElementById('v-pdata'); if (v0) new MutationObserver(function () { if (vis() && !v0._r) { v0._r = 1; render(); D().reload().catch(function(){notice='Project refresh failed. Check your connection.';render()}) } if (!vis()) v0._r = 0 }).observe(v0, { attributes: true, attributeFilter: ['class'] });
  window.VXPDATA = { render: render, remove:function(code){return move(code,'delete')},
    selectSaved:function(code){view='active';notice='Project '+code+' saved.';choose(code)}
  };
})();
