/* VX-150 The assistant asks — one question at a time, in the red box of the AI start page (desktop and phone).
   Sources of questions (all go through one queue, shown one by one; after an answer the next one appears):
   1. Admin only: proposed question templates (TPL) — "Ask the team this?" Approve / Not needed. Danial picks the good ones.
   2. Team question bank (cloud doc msp-ask, src:'bank'): a question someone asked that the AI could not answer
      ("Ask the team" under an AI answer). It is routed to the people of that project; their answers are weighed
      by how reliable the role is for site facts: site supervisor 3 > project manager 2 > deputy/executive 1.5 > others 1.
   3. Approved templates, asked once a week per project to the people of that project.
   4. Data questions from the schedule: an activity that should have started, or one that is overdue (VX-140).
   Every answer is stored in msp-ask (who, role, answer, time); VX_CTX gives the AI the weighted team answers,
   so the AI screen, Mine and the chat use knowledge that is not in the dashboard numbers. */
(function () {
  var D = 864e5, REASONS = ['Materials', 'Labour', 'Drawing or design', 'Permit', 'Client', 'Payments', 'Equipment', 'Weather'];
  /* proposed questions for Danial to choose from (admin approves each one inside the app) */
  var TPL = [
    { id: 't-crew', q: 'How many workers are on the structure (frame) today?', o: ['0–5', '6–10', '11–20', 'More than 20'], f: 1 },
    { id: 't-exc', q: 'Why did excavation take longer than planned?', o: ['Soil harder than expected', 'Water / wall stability', 'Machines not available', 'Permits or neighbours', 'Not longer than planned'], f: 1 },
    { id: 't-norec', q: 'Productivity is low but no delays were recorded — why?', o: ['Delays happened but were not recorded', 'Progress not entered yet', 'The plan is too tight', 'Productivity is actually fine'], f: 1 },
    { id: 't-low', q: 'Why do you think performance on this project is low?', o: ['Not enough labour', 'Materials late', 'Payments late', 'Design changes', 'Weather', 'Coordination / management'], f: 1 },
    { id: 't-block', q: 'What is the main bottleneck on site this week?', o: ['Labour', 'Materials', 'Equipment', 'Drawings', 'Money', 'Nothing'], f: 1 },
    { id: 't-mat', q: 'Are the materials for the next two weeks ordered?', o: ['Yes, all', 'Partly', 'No'], f: 1 },
    { id: 't-pour', q: 'Is the next concrete pour confirmed for its planned date?', o: ['Yes', 'No — it will move', 'No pour soon'], f: 1 },
    { id: 't-wx', q: 'Will this week’s weather stop any work on site?', o: ['No', 'Yes, concrete', 'Yes, work at height', 'Yes, earthwork'], f: 1 },
    { id: 't-plan', q: 'Is the current plan realistic for the remaining work?', o: ['Yes', 'Needs small changes', 'Needs a new plan'], f: 1 },
    { id: 't-dash', q: 'Do you have a suggestion to improve the dashboard?', o: [], f: 1 }
  ];
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function day() { return new Date().toISOString().slice(0, 10) }
  function week() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 1) % 7); return d.toISOString().slice(0, 10) }
  function asked() { try { return JSON.parse(localStorage.getItem('vxAsk:' + day()) || '{}') || {} } catch (e) { return {} } }
  function mark(id) { var a = asked(); a[id] = 1; try { localStorage.setItem('vxAsk:' + day(), JSON.stringify(a)) } catch (e) { } }
  function nm(t) { return String(t.n || '').replace(/\s+/g, ' ').trim() }
  function sess() { try { return JSON.parse(localStorage.getItem('vxSess') || sessionStorage.getItem('vxSess') || '{}') || {} } catch (e) { return {} } }
  function me() { var S = sess(), A = window.VXACC || {}; return { u: String(S.u || S.name || 'me'), n: S.name || S.u || '', title: String(A.title || (S.acc && S.acc.title) || S.role || ''), tname: String(A.name || (S.acc && S.acc.name) || '') } }
  function isAdm() { var S = sess(), A = window.VXACC; return S.role === 'admin' || /owner|admin/i.test(S.role || '') || !!(A && (A.full || A.title === 'dadmin')) || !S.tc }
  /* how much a role's answer counts for site facts */
  function roleW(t) { t = String(t || '').toLowerCase(); if (/sup|site|سرپرست|کارگاه/.test(t)) return 3; if (/pm\b|proj.*man|manager|مدیر ?پروژه|مدیر/.test(t)) return 2; if (/dep|exec|معاون|اجرایی/.test(t)) return 1.5; return 1 }
  function roleN(t) { var w = roleW(t); return w === 3 ? 'Site supervisor' : w === 2 ? 'Project manager' : w === 1.5 ? 'Deputy / executive' : 'Team' }
  function projs() { var L = []; try { L = window.__vxMob.proj() } catch (e) { } var A = window.VXACC; if (L.length) return L.filter(function (p) { return !A || !A.sees || A.sees(p.code) }).map(function (p) { return { code: p.code, n: (p.fa || p.code).split('،')[0] } });
    /* AI page (no dashboard data): the project list comes from the cloud snapshot */
    if (PJ.length) return PJ.filter(function (p) { return !A || !A.sees || A.sees(p.code) });
    var c = []; try { c = (window.VXACC && VXACC.projects) || [] } catch (e) { } return c.map(function (x) { return { code: x, n: x } }) }
  var PJ = [];
  function scope() { var g = ''; try { g = window.gsX ? gsX() : '' } catch (e) { } return g && g !== 'all' ? g : '' }

  /* cloud: msp-ask = { t, q: {id: item}, tpl: {id: 'on'|'off'} } */
  var DOC = { t: 0, q: {}, tpl: {} }, loaded = 0;
  function C() { return window.VX_CLOUD }
  function pull() { var c = C(); if (!c || !c.getDoc) { loaded = 1; return Promise.resolve() }
    if (!PJ.length && !window.__vxMob) c.getDoc('msp-ai-ctx').then(function (d) { var pm = (d && d.pm) || {}; PJ = Object.keys(pm).sort().map(function (k) { return { code: k, n: String(pm[k].n || k).trim().split(/\s+/)[0] } }); if (PJ.length) { var cur = Q[I]; Q = build(); I = 0; N0 = Q.length; paint() } }).catch(function () { });
    return c.getDoc('msp-ask').catch(function () { return null }).then(function (d) { DOC = d && d.q ? d : { t: 0, q: {}, tpl: {} }; DOC.tpl = DOC.tpl || {}; loaded = 1 }, function () { loaded = 1 }) }
  function save(fn) { var c = C(); fn(DOC); if (!c || !c.putDoc) return Promise.resolve(); var n = 0;
    return (function go() { return c.getDoc('msp-ask').catch(function () { return null }).then(function (d) { d = d && d.q ? d : { t: 0, q: {}, tpl: {} }; d.tpl = d.tpl || {}; fn(d); var t0 = d.t || 0; d.t = Date.now(); DOC = d; return c.putDoc('msp-ask', d, t0) }).catch(function (e) { if (e && e.conflict && ++n < 3) return go() }) })() }
  function best(it) { var A = it.ans || {}, R = it.role || {}, sc = {}; Object.keys(A).forEach(function (u) { if (A[u] === '?') return; sc[A[u]] = (sc[A[u]] || 0) + roleW(R[u]) });
    var k = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a] })[0]; return k ? { a: k, w: sc[k], n: Object.keys(A).length } : null }

  /* ── the queue ── */
  function build() {
    var M = me(), out = [], done = asked(), P = projs(), sc = scope(), mine = {}; P.forEach(function (p) { mine[p.code] = 1 });
    if (isAdm()) TPL.forEach(function (t) { if (!DOC.tpl[t.id]) out.push({ k: 'adm', id: 'a:' + t.id, t: t }) });   /* only the saved online decision counts (a failed save must not hide the question) */
    Object.keys(DOC.q || {}).forEach(function (id) { var it = DOC.q[id]; if (!it || it.src !== 'bank' || it.closed || it.by === M.u || (it.ans && it.ans[M.u] != null) || done[id]) return;
      if (it.p && P.length && !mine[it.p]) return; out.push({ k: 'bank', id: id, it: it }) });
    var wk = week(), dn = Math.floor(Date.now() / D), pl = sc ? P.filter(function (p) { return p.code === sc }) : P.length <= 3 ? P : [0, 1, 2].map(function (i) { return P[(dn * 3 + i) % P.length] });   /* someone on many projects (e.g. design manager): 3 projects a day, rotating, each question names its project */
    TPL.forEach(function (t) { if (DOC.tpl[t.id] !== 'on') return; (pl.length ? pl : [{ code: '', n: '' }]).forEach(function (p) { var id = 'w:' + t.id + ':' + (p.code || 'all') + ':' + wk, it = DOC.q[id]; if (done[id] || (it && it.ans && it.ans[M.u] != null)) return; out.push({ k: 'tpl', id: id, t: t, p: p }) }) });
    out = out.concat(dataQ());
    return out.slice(0, 12);
  }
  function dataQ() {
    var Mo = window.__vxMob, A = window.VXACC; if (!Mo || !Mo.proj) return [];
    var P = Mo.proj().filter(function (p) { return !A || !A.sees || A.sees(p.code) }), sc = scope(), T = Date.now(), done = asked(), Q = [];
    if (sc) P = P.filter(function (p) { return p.code === sc });
    P.forEach(function (p) { var L = []; try { L = Mo.leaves(p.code) || [] } catch (e) { }
      L.forEach(function (t) { var pc = +t.p || 0, id = p.code + '|' + (t.w || nm(t));
        if (pc === 0 && t.s <= T && t.s >= T - 7 * D && t.f >= T && !done['s:' + id]) Q.push({ k: 's', id: 's:' + id, p: p, t: t, w: T - t.s });
        else if (pc < 100 && t.f < T && t.f >= T - 30 * D && !done['l:' + id]) Q.push({ k: 'l', id: 'l:' + id, p: p, t: t, w: 1e12 + (T - t.f) }) }) });
    return Q.sort(function (a, b) { return a.w - b.w }).slice(0, 4);
  }

  var Q = [], I = 0, N0 = 0, FLASH = '';
  function opts(o) { return (o || []).map(function (r) { return '<button type="button" class="aqb" data-aqa="o" data-r="' + esc(r) + '">' + esc(r) + '</button>' }).join('') }
  function card(x) {
    var head, sub, btn, free = 1, extra = '';
    if (x.k === 'adm') { head = esc(x.t.q); sub = 'Proposed question · should the assistant ask the team this every week?'; btn = '<button type="button" class="aqb pri" data-aqa="ok">Yes, ask the team</button><button type="button" class="aqb" data-aqa="no-tpl">Not needed</button>'; free = 0; if (x.t.o.length) extra = '<div class="aqprev">Answers: ' + x.t.o.map(esc).join(' · ') + '</div>' }
    else if (x.k === 'bank') { head = esc(x.it.q); sub = (x.it.p ? 'Project ' + esc(x.it.p) + ' · ' : '') + 'asked by ' + esc(x.it.byn || 'a colleague') + ' — the assistant did not know'; btn = opts(x.it.o) + '<button type="button" class="aqb" data-aqa="dk">I don’t know</button>' }
    else if (x.k === 'tpl') { head = esc(x.t.q); sub = (x.p.code ? 'Project ' + esc(x.p.n || x.p.code) + ' · ' : '') + 'weekly question'; btn = opts(x.t.o) + '<button type="button" class="aqb" data-aqa="dk">I don’t know</button>' }
    else if (x.k === 's') { head = 'Has <b>' + esc(nm(x.t)) + '</b> started?'; sub = 'Project ' + esc(x.p.code) + ' · planned start ' + new Date(x.t.s).toISOString().slice(0, 10) + ' · 0% recorded'; btn = '<button type="button" class="aqb pri" data-aqa="yes">Yes, started</button><button type="button" class="aqb" data-aqa="no">No, not yet</button>'; free = 0 }
    else { head = 'Why is <b>' + esc(nm(x.t)) + '</b> late?'; sub = 'Project ' + esc(x.p.code) + ' · planned finish ' + new Date(x.t.f).toISOString().slice(0, 10) + ' · ' + (+x.t.p || 0) + '% done'; btn = REASONS.map(function (r) { return '<button type="button" class="aqb" data-aqa="r" data-r="' + esc(r) + '">' + esc(r) + '</button>' }).join(''); free = 0 }
    var pj = x.p && x.p.code ? x.p : x.it && x.it.p ? { code: x.it.p, n: x.it.p } : null;
    return '<div class="aqc" data-aqk="' + x.k + '"><div class="aqtop"><span class="aqtag">The assistant asks' + (pj ? ' <b class="aqpj">' + esc(pj.code) + (pj.n && pj.n !== pj.code ? ' · ' + esc(pj.n) : '') + '</b>' : '') + '</span><span class="aqn">' + (I + 1) + ' / ' + Math.max(N0, I + 1) + '</span></div>'
      + '<div class="aqh">' + head + '</div><div class="aqs">' + sub + '</div>' + extra + '<div class="aqo">' + btn + '</div>'
      + (free ? '<div class="aqf"><input class="aqin" placeholder="Or write your answer…" autocomplete="off" aria-label="Your answer"><button type="button" class="aqb pri" data-aqa="send">Send</button></div>' : '')
      + '<div class="aqx"><button type="button" class="aql" data-aqa="voice">🎙 Answer by voice</button><button type="button" class="aql" data-aqa="skip">Skip</button></div></div>';
  }
  function slot() { var b = document.getElementById('vxai'); if (!b) return null; var w = b.querySelector('.welcome .aqone'), lg = b.querySelector('.welcome'), lo = b.querySelector('.aqone.inlog');
    /* the start page is hidden (small panel on the dashboard, or a chat is open): show the same one-by-one card at the end of the conversation */
    if (w && lg && lg.offsetParent) { if (lo) lo.remove(); return w }
    var U = window.VXAI_UI, log = U && U.log(); if (!log) return w; if (!lo) { lo = document.createElement('div'); lo.className = 'aqone inlog'; lo.innerHTML = ''; log.appendChild(lo) } else if (lo !== log.lastElementChild && !lo.firstChild) log.appendChild(lo); return lo }
  function paint() {
    var s = slot(); if (!s) return; var def = s.classList.contains('inlog') ? null : s.parentNode.querySelector('.aqdef'), x = Q[I];
    if (FLASH) { s.innerHTML = '<div class="aqc aqok">' + esc(FLASH) + '</div>'; if (def) def.hidden = true; return }
    s.innerHTML = x ? card(x) : ''; if (def) def.hidden = !!x;
  }
  function next(msg) { FLASH = msg || ''; paint(); setTimeout(function () { FLASH = ''; I++; paint() }, msg ? 1100 : 0) }
  function refresh() { var go = function () { var cur = Q[I]; Q = build(); I = 0; N0 = Q.length; paint() }; go(); Promise.race([pull(), new Promise(function (r) { setTimeout(r, 5000) })]).then(function () { if (!Q[I] || I === 0) go() }) }
  function act(a) { return window.VXAI_ACT ? VXAI_ACT.run(a) : Promise.reject(new Error('Not available on this page')) }
  function answer(x, a) {
    var M = me(); mark(x.id);
    if (x.k === 'bank') return save(function (d) { var it = d.q[x.id] || x.it; it.ans = it.ans || {}; it.role = it.role || {}; it.ans[M.u] = a; it.role[M.u] = M.title || M.tname; it.at = it.at || {}; it.at[M.u] = Date.now(); d.q[x.id] = it });
    if (x.k === 'tpl') return save(function (d) { var it = d.q[x.id] || { id: x.id, src: 'tpl', tid: x.t.id, q: x.t.q, o: x.t.o, p: x.p.code, wk: week(), ts: Date.now() }; it.ans = it.ans || {}; it.role = it.role || {}; it.at = it.at || {}; it.ans[M.u] = a; it.role[M.u] = M.title || M.tname; it.at[M.u] = Date.now(); d.q[x.id] = it });
    return Promise.resolve();
  }
  function sendFree(f) { var i = f && f.querySelector('.aqin'), v = i ? i.value.trim() : '', x = Q[I]; if (!v || !x) { i && i.focus(); return } answer(x, v).then(function () { next('✓ Saved — thank you') }) }
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('aqin')) { e.preventDefault(); sendFree(e.target.closest('.aqf')) } });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-aqa]'); if (!b || !b.closest('.aqone')) return; var x = Q[I]; if (!x) return; e.preventDefault(); var k = b.dataset.aqa;
    if (k === 'send') return sendFree(b.closest('.aqf'));
    if (k === 'skip') { mark(x.id); return next() }
    if (k === 'ok' || k === 'no-tpl') { return save(function (d) { d.tpl = d.tpl || {}; d.tpl[x.t.id] = k === 'ok' ? 'on' : 'off' }).then(function () { next(k === 'ok' ? '✓ Added — the team will be asked weekly' : 'Removed from the proposals') }) }
    if (k === 'o') return answer(x, b.dataset.r).then(function () { next('✓ Saved: ' + b.dataset.r) });
    if (k === 'dk') return answer(x, '?').then(function () { next('Noted — it stays open for the others') });
    if (k === 'voice') { mark(x.id); var U = window.VXAI_UI; if (!U) return;
      window.VXAI_PREFIX = x.k === 's' || x.k === 'l' ? (x.k === 's' ? 'About starting the activity "' + nm(x.t) + '" (WBS ' + (x.t.w || '') + ') in project ' + x.p.code + ': ' : 'Reason for the delay of the activity "' + nm(x.t) + '" (WBS ' + (x.t.w || '') + ') in project ' + x.p.code + ' — record it as a delay with the right cause: ')
        : 'My answer to the team question "' + (x.it ? x.it.q : x.t.q) + '"' + ((x.p && x.p.code) || (x.it && x.it.p) ? ' (project ' + ((x.p && x.p.code) || x.it.p) + ')' : '') + ': ';
      window.__vxAqVoice = x; U.mic(); return next() }
    if (k === 'yes') return act({ type: 'progress', project: x.p.code, wbs: x.t.w, activity: nm(x.t), percent: 5 }).then(function () { mark(x.id); next('✓ Recorded as started (5%)') }, function (er) { next('Could not record: ' + er.message) });
    if (k === 'no') { x.k = 'l'; return paint() }
    if (k === 'r') { var late = Math.max(1, Math.round((Date.now() - (x.t.f < Date.now() ? x.t.f : x.t.s)) / D)); return act({ type: 'delay', project: x.p.code, activity: nm(x.t), days: late, cause: b.dataset.r, desc: 'Answered in the AI questions' + (x.t.w ? ' · WBS ' + x.t.w : '') }).then(function () { mark(x.id); next('✓ Delay recorded: ' + b.dataset.r + ' · ' + late + ' d — sent for review') }, function (er) { next('Could not record: ' + er.message) }) }
  });
  /* a voice answer to a team question is stored as the person's answer too */
  window.addEventListener('vxai-answer', function (e) { var x = window.__vxAqVoice; if (!x || !e.detail) return; window.__vxAqVoice = null; var q = String(e.detail.q || '').replace(/^My answer to the team question "[^"]*"[^:]*:\s*/, ''); if (q && (x.k === 'bank' || x.k === 'tpl')) answer(x, q.slice(0, 400)) });

  /* "Ask the team" under every AI answer: the question goes to the bank and is routed to the people of the project */
  function toTeam(q, p) { var M = me(); q = String(q || '').trim(); if (!q) return Promise.resolve(); var id = 'b' + Date.now().toString(36);
    return save(function (d) { d.q[id] = { id: id, src: 'bank', q: q.slice(0, 300), o: [], p: p || scope() || '', by: M.u, byn: M.n, ts: Date.now(), ans: {}, role: {} } }) }
  function hookRate() { var b = document.getElementById('vxai'); if (!b) return setTimeout(hookRate, 1500);
    new MutationObserver(function () { b.querySelectorAll('.rate:not([data-aqt])').forEach(function (r) { r.dataset.aqt = 1; var tb = document.createElement('button'); tb.type = 'button'; tb.className = 'aqteam'; tb.textContent = '👥 Ask the team'; tb.title = 'The assistant is not sure? Send this question to the people of the project';
      tb.addEventListener('click', function () { var us = [].slice.call(b.querySelectorAll('.m.u, .m.me, .m.user')), q = us.length ? us[us.length - 1].textContent : ''; tb.disabled = true; toTeam(q).then(function () { tb.textContent = '✓ Sent to the team — answers come back here and to the AI' }) }); r.appendChild(tb) }) }).observe(b, { childList: true, subtree: true }) }
  setTimeout(hookRate, 2000);

  /* team knowledge for the AI: the weighted answer of each question (site supervisor > PM > deputy) */
  function teamText() { var L = []; Object.keys(DOC.q || {}).forEach(function (id) { var it = DOC.q[id]; if (!it || !it.q || (it.src !== 'bank' && it.src !== 'tpl')) return; var b = best(it); if (!b) return;
      var who = Object.keys(it.ans || {}).filter(function (u) { return it.ans[u] === b.a }).map(function (u) { return roleN((it.role || {})[u]) }).filter(function (v, i, a) { return a.indexOf(v) === i }).join(', ');
      L.push('- ' + (it.p ? '[' + it.p + '] ' : '') + it.q + ' → ' + b.a + ' (' + b.n + ' answer' + (b.n > 1 ? 's' : '') + '; ' + who + (it.wk ? '; week of ' + it.wk : '') + ')') });
    return L.length ? '\n\n=== TEAM ANSWERS (from people on site; weight: site supervisor > project manager > deputy) ===\n' + L.slice(-40).join('\n') : '' }
  setTimeout(function () { var b = window.VX_CTX; if (typeof b !== 'function') return; window.VX_CTX = function (q) { var a = ''; try { a = b(q) } catch (e) { } var w = ''; try { w = window.VXWX && VXWX.brief ? VXWX.brief() : '' } catch (e) { } return a + teamText() + w } }, 3500);

  /* start: whenever the AI page opens, load the queue */
  function watch() { var bx = document.getElementById('vxai'); if (!bx) return setTimeout(watch, 1500); var was = bx.classList.contains('open'); if (was) refresh();
    new MutationObserver(function () { var s = slot(); if (s && !s.firstChild && (Q[I] || FLASH)) paint() }).observe(bx, { childList: true, subtree: true });
    new MutationObserver(function () { var o = bx.classList.contains('open'); if (o && !was) refresh(); was = o }).observe(bx, { attributes: true, attributeFilter: ['class'] }) }
  setTimeout(watch, 1500);
  var st = document.createElement('style'); st.textContent = '#vxai .aqone:empty{display:none}#vxai .aqone{width:100%;max-width:min(560px,100%);margin:6px 0 0;text-align:start;box-sizing:border-box;min-width:0}#vxai .aqone *{box-sizing:border-box}#vxai .welcome .aqone{margin-inline:0}#vxai .aqone.inlog{margin:10px auto}'
    + '#vxai .aqc{border:1px solid color-mix(in srgb,var(--tm-lav,#6b45d6) 40%,var(--line,#ddd));background:color-mix(in srgb,var(--tm-lav,#6b45d6) 6%,var(--card,#fff));border-radius:20px;padding:14px 16px;display:grid;gap:8px;animation:aqIn .25s ease-out}'
    + '@keyframes aqIn{from{opacity:0;transform:translateY(6px)}}@media (prefers-reduced-motion:reduce){#vxai .aqc{animation:none}}'
    + '#vxai .aqtop{display:flex;justify-content:space-between;font-size:11.5px;opacity:.7}#vxai .aqtag{font-weight:700;color:var(--tm-lav,#6b45d6)}'
    + '#vxai .aqc{min-width:0;overflow:hidden}#vxai .aqo .aqb{flex:0 1 auto;white-space:nowrap}#vxai .aqh{font-size:16px;line-height:1.55;font-weight:600}#vxai .aqs{font-size:12px;opacity:.65}#vxai .aqprev{font-size:12px;opacity:.75}'
    + '#vxai .aqo{display:flex;flex-wrap:wrap;gap:6px}#vxai .aqb{border:1px solid var(--line,rgba(127,127,127,.3));background:var(--card,#fff);color:inherit;border-radius:999px;padding:8px 14px;font:inherit;font-size:13.5px;cursor:pointer;min-height:38px}'
    + '#vxai .aqb:hover{border-color:var(--tm-lav,#6b45d6)}#vxai .aqb.pri{background:var(--text,#111);color:var(--card,#fff);border-color:transparent;font-weight:700}'
    + '#vxai .aqf{display:flex;gap:6px;align-items:center;width:100%}#vxai .aqf .aqin{flex:1;min-width:0;height:40px;border:1px solid var(--line,rgba(127,127,127,.3));background:var(--card,#fff);color:inherit;border-radius:999px;padding:8px 14px;font:inherit;font-size:14px}'
    + '#vxai .aqx{display:flex;gap:14px}#vxai .aql{border:0;background:none;color:inherit;opacity:.7;font:inherit;font-size:12.5px;cursor:pointer;padding:2px 0;text-decoration:underline}'
    + '#vxai .aqpj{display:inline-block;margin-inline-start:6px;padding:2px 9px;border-radius:999px;background:var(--tm-lav,#6b45d6);color:#fff;font-weight:700;font-size:11.5px}#vxai .aqok{font-weight:700;color:#0e7a52;text-align:center}#vxai .aqteam{border:1px solid var(--line,rgba(127,127,127,.3));background:none;color:inherit;border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;cursor:pointer;margin-inline-start:6px}';
  document.head.appendChild(st);
  window.VXASK = { build: build, paint: paint, refresh: refresh, toTeam: toTeam, best: best, roleW: roleW, TPL: TPL, doc: function () { return DOC } };
})();
