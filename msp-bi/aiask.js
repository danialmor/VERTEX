/* VX-150 V asks — one question at a time, in the red box of the AI start page (desktop and phone).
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
  if (window.VXASK) return;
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
  /* VX-206: what V already asked each person is kept in the cloud per user (msp-asks-<user>), not only on this device — so questions are never repeated after a reload or on another device */
  var ASKD = { d: '', m: {} }, askLoaded = false;
  function askUser() { try { var u = (JSON.parse(localStorage.getItem('vxSess') || '{}') || {}).u || (JSON.parse(sessionStorage.getItem('vxSess') || '{}') || {}).u || ''; return String(u).toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40) } catch (e) { return '' } }
  function askDoc() { var u = askUser(); return u ? 'msp-asks-' + u : '' }
  function asked() { var d = day(); if (ASKD.d !== d) { ASKD = { d: d, m: {} } } try { var l = JSON.parse(localStorage.getItem('vxAsk:' + d) || '{}') || {}; for (var k in l) ASKD.m[k] = 1 } catch (e) { } return ASKD.m }
  function mark(id) { var a = asked(); a[id] = 1; try { localStorage.setItem('vxAsk:' + day(), JSON.stringify(a)) } catch (e) { } var C = window.VX_CLOUD, n = askDoc(); if (C && C.putDoc && n) { try { C.putDoc(n, { v: 1, t: Date.now(), d: ASKD.d, m: ASKD.m }).catch(function () { }) } catch (e) { } } }
  function askPull() { var C = window.VX_CLOUD, n = askDoc(); if (!C || !C.getDoc || !n) { setTimeout(askPull, 1500); return } C.getDoc(n).then(function (j) { askLoaded = true; if (j && j.d === day() && j.m) { var a = asked(), ch = false; for (var k in j.m) if (!a[k]) { a[k] = 1; ch = true } if (ch) try { window.VXASK && VXASK.paint && VXASK.paint() } catch (e) { } } }).catch(function () { setTimeout(askPull, 3000) }) }
  setTimeout(askPull, 300);
  function nm(t) { return String(t.n || '').replace(/\s+/g, ' ').trim() }
  function sess() { try { return JSON.parse(localStorage.getItem('vxSess') || sessionStorage.getItem('vxSess') || '{}') || {} } catch (e) { return {} } }
  function me() { var S = sess(), A = window.VXACC || {}; return { u: String(S.u || S.name || 'me'), n: S.name || S.u || '', title: String(A.title || (S.acc && S.acc.title) || S.role || ''), tname: String(A.name || (S.acc && S.acc.name) || '') } }
  /* VX-178 the proposed team questions go once to the subscription admin (owner / dashboard admin) of each subscription, and to the ecosystem admin */
  function isAdm() { var S = sess(), A = window.VXACC; return S.role === 'admin' || /owner|admin/i.test(S.role || '') || !!(A && (A.full || A.title === 'dadmin' || A.title === 'owner' || A.title === 'admin')) || !S.tc }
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
    Object.keys(DOC.q || {}).forEach(function (id) { var it = DOC.q[id]; if (!it || (it.src !== 'bank' && it.src !== 'fix') || it.closed || it.by === M.u || (it.ans && it.ans[M.u] != null) || done[id]) return;
      if (it.p && P.length && !mine[it.p]) return; out.push({ k: 'bank', id: id, it: it }) });
    var wk = week(), dn = Math.floor(Date.now() / D), pl = sc ? P.filter(function (p) { return p.code === sc }) : P.length <= 3 ? P : [0, 1, 2].map(function (i) { return P[(dn * 3 + i) % P.length] });   /* someone on many projects (e.g. design manager): 3 projects a day, rotating, each question names its project */
    /* VX-166 real and data-based: a weekly question is asked for a project only when that project's schedule makes it relevant; never without a project (except the dashboard suggestion) */
    TPL.forEach(function (t) { if (DOC.tpl[t.id] !== 'on') return; (t.id === 't-dash' ? [{ code: '', n: '' }] : pl.filter(function (p) { return p.code && need(t.id, p.code) })).forEach(function (p) { var id = 'w:' + t.id + ':' + (p.code || 'all') + ':' + wk, it = DOC.q[id]; if (done[id] || (it && it.ans && it.ans[M.u] != null)) return; out.push({ k: 'tpl', id: id, t: t, p: p }) }) });
    out = out.concat(dataQ()); out = FOUND.filter(function (x,i,a) { return foundEligible(x) && a.findIndex(function(y){return foundKey(y)===foundKey(x)})===i; }).map(function (x) { return { k: 'found', id: 'f:' + x.id, x: x } }).concat(out);
    return out.slice(0, 12);
  }

  var RX = { exc: /خاکبرداری|گودبرداری|خاک‌برداری|گود‌برداری|excavat/i, pour: /بتن\s*ریزی|بتن‌ریزی|concret/i, str: /اسکلت|سقف|ستون|دال|فونداسیون|شناژ|قالب|آرماتور|structure|slab|column/i };
  function need(id, code) { var lv = []; try { lv = window.__vxMob ? (__vxMob.leaves(code) || []) : [] } catch (e) { } if (!lv.length) return false; var T0 = Date.now(),
      run = lv.filter(function (t) { return t.s <= T0 && (+t.p || 0) < 100 }), late = lv.filter(function (t) { return t.f < T0 && (+t.p || 0) < 100 }), soon = lv.filter(function (t) { return t.s > T0 && t.s < T0 + 14 * D });
    var F = fp0(), b = (F && F.m && F.m[code]) || BASE.p[code] || {};
    switch (id) {
      case 't-crew': return run.some(function (t) { return RX.str.test(t.n) });
      case 't-exc': return lv.some(function (t) { return RX.exc.test(t.n) && ((t.f < T0 && (+t.p || 0) < 100) || (b[String(t.w)] && t.f - b[String(t.w)] > 3 * D)) });
      case 't-norec': case 't-low': case 't-plan': return late.length >= 3;
      case 't-block': return run.length > 0;
      case 't-mat': return soon.length > 0;
      case 't-pour': return lv.some(function (t) { return RX.pour.test(t.n) && (+t.p || 0) < 100 && t.s < T0 + 21 * D && t.f > T0 - 7 * D });
      case 't-wx': try { var w = window.VXWX && VXWX.brief ? VXWX.brief() : ''; var ln = w.split('\n').filter(function (l) { return l.indexOf('- ' + code + ' ') === 0 })[0] || ''; return /rain|gusts|cold|hot/.test(ln) && run.length > 0 } catch (e) { return false }
    } return true }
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
    if (x.k === 'found') return '<div class="aqc aqfound"><div class="aqtop"><span class="aqtag">✓ V found the answer to your question</span><span class="aqn">' + new Date(x.x.t).toISOString().slice(0, 10) + '</span></div><div class="aqs">You asked:</div><div class="aqh">' + esc(x.x.q) + '</div><div class="aqans">' + esc(x.x.fa).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>') + '</div><div class="aqo"><button type="button" class="aqb pri" data-aqa="seen">Thanks</button><button type="button" class="aqb" data-aqa="more">Ask more about it</button></div></div>';
    if (x.k === 'adm') { head = esc(x.t.q); sub = 'Proposed question · should the assistant ask the team this every week?'; btn = '<button type="button" class="aqb pri" data-aqa="ok">Yes, ask the team</button><button type="button" class="aqb" data-aqa="no-tpl">Not needed</button>'; free = 0; if (x.t.o.length) extra = '<div class="aqprev">Answers: ' + x.t.o.map(esc).join(' · ') + '</div>' }
    else if (x.k === 'bank' && x.it.src === 'fix') { head = 'Is this correct?'; sub = (x.it.p ? 'Project ' + esc(x.it.p) + ' · ' : '') + esc(x.it.byn || 'a colleague') + ' corrected the assistant — please confirm'; extra = '<div class="aqprev"><b>Question:</b> ' + esc(x.it.oq) + '</div><div class="aqans">' + esc(x.it.fix) + '</div>'; btn = '<button type="button" class="aqb pri" data-aqa="o" data-r="Correct">Correct</button><button type="button" class="aqb" data-aqa="o" data-r="Not correct">Not correct</button><button type="button" class="aqb" data-aqa="dk">I don’t know</button>' }
    else if (x.k === 'bank') { head = esc(x.it.q); sub = (x.it.p ? 'Project ' + esc(x.it.p) + ' · ' : '') + 'asked by ' + esc(x.it.byn || 'a colleague') + ' — the assistant did not know'; btn = opts(x.it.o) + '<button type="button" class="aqb" data-aqa="dk">I don’t know</button>' }
    else if (x.k === 'tpl') { head = esc(x.t.q); sub = (x.p.code ? 'Project ' + esc(x.p.n || x.p.code) + ' · ' : '') + 'weekly question'; btn = opts(x.t.o) + '<button type="button" class="aqb" data-aqa="dk">I don’t know</button>' }
    else if (x.k === 's') { head = 'Has <b>' + esc(nm(x.t)) + '</b> started?'; sub = 'Project ' + esc(x.p.code) + ' · planned start ' + new Date(x.t.s).toISOString().slice(0, 10) + ' · 0% recorded'; btn = '<button type="button" class="aqb pri" data-aqa="yes">Yes, started</button><button type="button" class="aqb" data-aqa="no">No, not yet</button>'; free = 0 }
    else { head = 'Why is <b>' + esc(nm(x.t)) + '</b> late?'; sub = 'Project ' + esc(x.p.code) + ' · planned finish ' + new Date(x.t.f).toISOString().slice(0, 10) + ' · ' + (+x.t.p || 0) + '% done'; btn = REASONS.map(function (r) { return '<button type="button" class="aqb" data-aqa="r" data-r="' + esc(r) + '">' + esc(r) + '</button>' }).join(''); free = 0 }
    var pj = x.p && x.p.code ? x.p : x.it && x.it.p ? { code: x.it.p, n: x.it.p } : null;
    return '<div class="aqc" data-aqk="' + x.k + '"><div class="aqtop"><span class="aqtag">V asks' + (pj ? ' <b class="aqpj">' + esc(pj.code) + (pj.n && pj.n !== pj.code ? ' · ' + esc(pj.n) : '') + '</b>' : '') + '</span><span class="aqn">' + (I + 1) + ' / ' + Math.max(N0, I + 1) + '</span></div>'
      + '<div class="aqh">' + head + '</div><div class="aqs">' + sub + '</div>' + extra + '<div class="aqo">' + btn + '</div>'
      + (free ? '<div class="aqf"><input class="aqin" placeholder="Or write your answer…" autocomplete="off" aria-label="Your answer"><button type="button" class="aqb pri" data-aqa="send">Send</button></div>' : '')
      + '<div class="aqx"><button type="button" class="aql" data-aqa="voice">🎙 Answer by voice</button><button type="button" class="aql" data-aqa="skip">Skip</button></div></div>';
  }
  function slot() {
    var b = document.getElementById('vxai'); if (!b) { currentFoundKey=''; return null; }
    var lo=b.querySelector('.aqone.inlog'); if(lo)lo.remove();
    var w=b.querySelector('.welcome .aqone'), lg=b.querySelector('.welcome');
    var valid=b.classList.contains('open')&&!b.classList.contains('has')&&!b.querySelector('.log .m.u,.log .m.a')&&w&&lg&&lg.offsetParent;
    if(!valid){currentFoundKey='';return null;}return w;
  }
  function paint() {
    var s = slot(); if (!s) return; var def = s.parentNode.querySelector('.aqdef'), x = Q[I];
    if (FLASH) { s.innerHTML = '<div class="aqc aqok">' + esc(FLASH) + '</div>'; if (def) def.hidden = true; return }
    while(x && x.k==='found' && !foundEligible(x.x)) x=Q[++I]; if(x&&x.k==='found') foundShow(x.x); else currentFoundKey='';
    s.innerHTML = x ? card(x) : ''; if (def) def.hidden = !!x;
  }
  function next(msg) { FLASH = msg || ''; paint(); setTimeout(function () { FLASH = ''; I++; paint() }, msg ? 1100 : 0) }
  function refresh() { findPull().then(function () { if (FOUND.length) { Q = build(); I = 0; N0 = Q.length; paint() } }); var go = function () { var cur = Q[I]; Q = build(); I = 0; N0 = Q.length; paint() }; go(); Promise.race([pull(), new Promise(function (r) { setTimeout(r, 5000) })]).then(function () { if (!Q[I] || I === 0) go() }) }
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
    if (k === 'seen' || k === 'more') { var sn = {}; try { sn = JSON.parse(localStorage.getItem('vxFoundSeen') || '{}') } catch (er) { } sn[x.x.id] = 1; try { localStorage.setItem('vxFoundSeen', JSON.stringify(sn)) } catch (er) { } FOUND = FOUND.filter(function (y) { return y.id !== x.x.id }); if (k === 'more' && window.VXAI_UI) { var U = VXAI_UI, bx = U.box && U.box(); try { var ta = document.querySelector('#vxai form textarea'); if (ta) { ta.value = x.x.q; ta.form.requestSubmit() } } catch (er) { } } currentFoundKey=''; Q.splice(I,1); N0=Q.length; paint(); return; }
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


  /* ── VX-162 baseline repository: the FIRST Excel file of every project is its baseline (cloud doc msp-ai-base, shared by everyone).
     Built from the dashboard's first-file parse (FP0), learned once, saved online, used by the tree (first plan) and by the AI. */
  var BASE = { t: 0, p: {} }; try { var bl = JSON.parse(localStorage.getItem('vxAiBase') || 'null'); if (bl && bl.p) BASE = bl } catch (e) { }
  function fp0() { try { return typeof FP0 !== 'undefined' ? FP0 : null } catch (e) { return null } }
  function basePull() { var c = C(); if (!c || !c.getDoc) return Promise.resolve(); return c.getDoc('msp-ai-base').then(function (d) { if (d && d.p) { BASE = d; try { localStorage.setItem('vxAiBase', JSON.stringify(d)) } catch (e) { } var F = fp0(); if (F && F.m) { var ch = 0; Object.keys(d.p).forEach(function (k) { if (!F.m[k] || F.m[k].__f !== d.p[k].__f) { F.m[k] = d.p[k]; ch = 1 } }); if (ch) try { localStorage.setItem('vxFP0', JSON.stringify(F.m)) } catch (e) { } } } }).catch(function () { }) }
  function basePush() { var F = fp0(), c = C(); if (!F || !F.m || !c || !c.putDoc) return; var add = {}; Object.keys(F.m).forEach(function (k) { var m = F.m[k]; if (m && m.__f && (!BASE.p[k] || BASE.p[k].__f !== m.__f)) add[k] = m }); if (!Object.keys(add).length) return;
    c.getDoc('msp-ai-base').catch(function () { return null }).then(function (d) { d = d && d.p ? d : { t: 0, p: {} }; Object.keys(add).forEach(function (k) { if (!d.p[k] || (d.p[k].__d || '9') >= (add[k].__d || '9')) d.p[k] = add[k] }); var t0 = d.t || 0; d.t = Date.now(); BASE = d; return c.putDoc('msp-ai-base', d, t0) }).catch(function () { }) }
  window.VXBASE = { pull: basePull, push: basePush, get: function () { return BASE } };
  setTimeout(function () { basePull().then(function () { try { typeof fp0Load === 'function' && fp0Load() } catch (e) { } setTimeout(basePush, 20000) }) }, 4000);

  /* ── VX-162 cross-project activity search for the AI: a question that names no single project (e.g. "which project is nearest to MEP / تاسیسات")
     gets the matching activities of EVERY project, with current dates, progress and the first-file baseline. */
  var STOP = /^(the|and|for|which|what|when|project|projects|پروژه|پروژه‌ها|کدام|کدوم|چه|زمانی|برای|است|هست|میشود|می‌شود|نزدیک‌ترین|نزدیکترین|اجرای|اجرا|در|از|به|با|که|این|آن|را|کی)$/;
  var SYN = { 'تاسیسات': ['تاسیسات', 'تأسیسات', 'مکانیک', 'برق', 'لوله', 'کانال', 'فاضلاب', 'آبرسانی', 'گرمایش', 'سرمایش', 'mep', 'mechanical', 'electrical', 'plumbing', 'hvac'], 'نازک': ['نازک', 'گچ', 'کاشی', 'سرامیک', 'رنگ', 'کف'], 'نما': ['نما', 'facade'], 'اسکلت': ['اسکلت', 'سقف', 'ستون', 'بتن', 'دال'] };
  function nz(t) { return String(t || '').toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/أ/g, 'ا').replace(/‌/g, '') }
  function jd(ms) { if (window.VX_CAL === 'greg') return new Date(ms).toISOString().slice(0, 10); try { return new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms)).replace(/\s*AP$/, '').replace(/(\d+)\/(\d+)\/(\d+)/, '$3/$1/$2') } catch (e) { return new Date(ms).toISOString().slice(0, 10) } }
  function crossCtx(q) { var Mo = window.__vxMob; if (!Mo || !Mo.proj) return ''; var P = projs(), qn = nz(q), named = P.filter(function (p) { return qn.indexOf(p.code) >= 0 || (p.n && p.n.length > 2 && qn.indexOf(nz(p.n)) >= 0) });
    var words = qn.split(/[^؀-ۿa-z0-9]+/).filter(function (w) { return w.length > 2 && !STOP.test(w) && !/^\d+$/.test(w) }), terms = [];
    words.forEach(function (w) { terms.push(w); Object.keys(SYN).forEach(function (k) { if (SYN[k].some(function (x) { return nz(x) === w || w.indexOf(nz(x)) === 0 })) terms = terms.concat(SYN[k].map(nz)) }) });
    if (!terms.length) return ''; var T0 = Date.now(), L = [], F = fp0(), sc = scope();
    (named.length ? named : sc ? P.filter(function (p) { return p.code === sc }) : P).forEach(function (p) { var lv = []; try { lv = Mo.leaves(p.code) || [] } catch (e) { } var b = (F && F.m && F.m[p.code]) || (BASE.p[p.code]) || {};
      var hit = lv.map(function (t) { var n = nz(t.n), sc2 = terms.reduce(function (a, w) { return a + (n.indexOf(w) >= 0 ? 1 : 0) }, 0); return [sc2, t] }).filter(function (x) { return x[0] > 0 }).sort(function (a, b2) { return (+a[1].p >= 100) - (+b2[1].p >= 100) || a[1].s - b2[1].s }).slice(0, 8);
      hit.forEach(function (x) { var t = x[1], bf = b[String(t.w)], bs = b['s' + t.w]; L.push(p.code + ' ' + (p.n || '') + ' | WBS ' + (t.w || '') + ' | ' + String(t.n || '').trim() + ' | current ' + jd(t.s) + '→' + jd(t.f) + ' | ' + Math.round(+t.p || 0) + '%' + (+t.p >= 100 ? ' done' : t.s <= T0 ? ' running' : ' starts in ' + Math.round((t.s - T0) / D) + 'd') + (bf ? ' | first-file baseline ' + (bs ? jd(bs) + '→' : '') + jd(bf) + ' | slip ' + Math.round((t.f - bf) / D) + 'd' : '')) }) });
    return L.length ? '\n\n=== MATCHING ACTIVITIES ' + (named.length ? 'IN ' + named.map(function (p) { return p.code }).join(', ') : 'ACROSS ALL PROJECTS') + ' (current schedule vs BASELINE = the first Excel file of each project) ===\n' + L.slice(0, 120).join('\n') : '' }
  function baseNote() { var k = Object.keys(BASE.p || {}); return k.length ? '\n\nBASELINE RULE: the first Excel file uploaded for each project is that project\'s baseline (first plan). Baseline files: ' + k.map(function (c) { return c + ' ' + (BASE.p[c].__f || '') }).join('; ') + '. Compare current dates with it to state slip.' : '' }

  /* ── VX-162 answers found later: questions a user asked that the AI could not answer (ai-log na:1) are retried with the full data;
     when the answer is found it is saved and shown to that same user in a green card: "V found the answer to your question". */
  var FOUND = [];
  var currentFoundKey = '', presentedFound = new Set();
  function foundScope() { var S = sess(); return encodeURIComponent(String(S.tc || '') + '|' + String(S.u || S.name || '')); }
  function foundKey(x) { return foundScope() + ':' + String(x.id) + ':' + String(x.ft || x.t || 0); }
  function foundPresented(x) { var key = foundKey(x); if (key === currentFoundKey) return false; if (presentedFound.has(key)) return true; try { var a = JSON.parse(localStorage.getItem('vxFoundPresented:' + foundScope()) || '[]'); return Array.isArray(a) && a.indexOf(key) >= 0; } catch (e) { return false; } }
  function foundShow(x) { var key = foundKey(x); currentFoundKey = key; presentedFound.add(key); try { var sk = 'vxFoundPresented:' + foundScope(), a = JSON.parse(localStorage.getItem(sk) || '[]'); if (!Array.isArray(a)) a = []; if (a.indexOf(key) < 0) { a.push(key); localStorage.setItem(sk, JSON.stringify(a.slice(-200))); } } catch (e) { } }
  function foundAck(x) { try { var a = JSON.parse(localStorage.getItem('vxFoundSeen') || '{}'); return !!(a && Object.prototype.hasOwnProperty.call(a, x.id) && a[x.id]); } catch (e) { return false; } }
  function foundEligible(x) { return x && x.u === me().u && x.na === 3 && x.fa && !foundAck(x) && !foundPresented(x); }
  function findPull() { var c = C(), M = me(); if (!c || !c.getDoc) return Promise.resolve();
    return c.getDoc('ai-log').then(function (d) { var L = (d && d.items) || [], seen = {}; try { seen = JSON.parse(localStorage.getItem('vxFoundSeen') || '{}') } catch (e) { }
      FOUND = L.filter(function (x) { return x.u === M.u && x.na === 3 && x.fa && !seen[x.id] });
      var todo = L.filter(function (x) { return x.u === M.u && x.na === 1 && Date.now() - x.t < 30 * D && !localStorage.getItem('vxFindTry:' + x.id + ':' + day()) }).slice(-2);
      todo.forEach(function (x) { try { localStorage.setItem('vxFindTry:' + x.id + ':' + day(), 1) } catch (e) { } if (!window.VXAI || !VXAI.ask || localStorage.getItem('vxAisNoAI') === '1') return;
        VXAI.ask(x.q, 'This question was asked earlier and could not be answered. Look again carefully through ALL the data below (every project, matching activities, baseline). If the data now answers it, answer briefly in the language of the question. If it still does not, reply exactly NOANSWER.', { max: 600 }).then(function (a) { a = String(a || '').trim(); if (!a || /NOANSWER|موجود نیست|not available|ثبت نشده/i.test(a)) return;
          var c2 = C(); return c2.getDoc('ai-log').then(function (d2) { (d2.items || []).forEach(function (y) { if (y.id === x.id) { y.na = 3; y.fa = a.slice(0, 1500); y.ft = x.ft = Date.now() } }); return c2.putDoc('ai-log', { t: Date.now(), items: d2.items }, d2.t || 0) }).then(function () { x.na = 3; x.fa = a; x.ft=x.ft||Date.now(); FOUND.push(x); Q=build(); I=0; N0=Q.length; paint() }) }).catch(function () { }) }) }).catch(function () { }) }

  /* ── VX-164 project digest: every project's schedule is read ONCE per data change (no AI needed) into a per-discipline summary,
     saved online (msp-ai-dig) and given to the AI with every question — so "which project is nearest to MEP / finishing / facade" is answerable. */
  var DIG = { t: 0, p: {} }; try { var dl = JSON.parse(localStorage.getItem('vxAiDig') || 'null'); if (dl && dl.p) DIG = dl } catch (e) { }
  var DISC = [['Structure / اسکلت', ['اسکلت', 'سقف', 'ستون', 'بتن', 'دال', 'فونداسیون', 'شناژ', 'دیوار برشی']], ['MEP / تاسیسات', ['تاسیسات', 'تأسیسات', 'مکانیک', 'برق', 'لوله', 'کانال', 'فاضلاب', 'آبرسانی', 'گرمایش', 'سرمایش', 'اطفا']], ['Masonry / سفت‌کاری', ['دیوارچینی', 'بلوک', 'آجر', 'سفت']], ['Finishing / نازک‌کاری', ['نازک', 'گچ', 'کاشی', 'سرامیک', 'رنگ', 'کف‌سازی', 'سنگ', 'کابینت', 'درب', 'پنجره']], ['Facade / نما', ['نما', 'facade']], ['Elevator / آسانسور', ['آسانسور', 'elevator']]];
  function digest(code) { var Mo = window.__vxMob, lv = []; try { lv = Mo.leaves(code) || [] } catch (e) { } if (!lv.length) return null; var T0 = Date.now(), F = fp0(), b = (F && F.m && F.m[code]) || BASE.p[code] || {}, L = [];
    DISC.forEach(function (d) { var ks = d[1].map(nz), A = lv.filter(function (t) { var n = nz(t.n); return ks.some(function (k) { return n.indexOf(k) >= 0 }) }); if (!A.length) return;
      var s0 = Math.min.apply(null, A.map(function (t) { return t.s })), f0 = Math.max.apply(null, A.map(function (t) { return t.f })), pc = Math.round(A.reduce(function (a, t) { return a + (+t.p || 0) }, 0) / A.length),
        nx = A.filter(function (t) { return (+t.p || 0) < 100 }).sort(function (a, c) { return a.s - c.s })[0], bf = A.map(function (t) { return b[String(t.w)] }).filter(Boolean), bmax = bf.length ? Math.max.apply(null, bf) : 0;
      L.push(d[0] + ': ' + A.length + ' activities, ' + jd(s0) + '→' + jd(f0) + ', ' + pc + '% done' + (s0 > T0 ? ', starts in ' + Math.round((s0 - T0) / D) + ' days' : f0 < T0 && pc < 100 ? ', OVERDUE' : '') + (nx ? '; next: "' + String(nx.n).trim().slice(0, 50) + '" ' + jd(nx.s) : '') + (bmax ? '; baseline end ' + jd(bmax) + ' (slip ' + Math.round((f0 - bmax) / D) + 'd)' : '')) });
    return L.length ? L.join('\n') : null }
  function digSig(code) { var lv = []; try { lv = __vxMob.leaves(code) || [] } catch (e) { } return lv.length + ':' + lv.reduce(function (a, t) { return a + (+t.p || 0) + (t.f || 0) % 997 }, 0) }
  function digRun() { var Mo = window.__vxMob, c = C(); if (!Mo || !Mo.proj) return; var P = Mo.proj(), ch = 0; P.forEach(function (p) { var sg = digSig(p.code); if (DIG.p[p.code] && DIG.p[p.code].sig === sg) return; var t = digest(p.code); if (!t) return; DIG.p[p.code] = { sig: sg, t: Date.now(), n: (p.fa || p.code).split('،')[0], txt: t }; ch = 1 });
    if (!ch) return; DIG.t = Date.now(); try { localStorage.setItem('vxAiDig', JSON.stringify(DIG)) } catch (e) { } if (c && c.putDoc) c.getDoc('msp-ai-dig').catch(function () { return null }).then(function (d) { d = d && d.p ? d : { t: 0, p: {} }; Object.keys(DIG.p).forEach(function (k) { if (!d.p[k] || d.p[k].t < DIG.p[k].t) d.p[k] = DIG.p[k] }); var t0 = d.t || 0; d.t = Date.now(); return c.putDoc('msp-ai-dig', d, t0) }).catch(function () { }) }
  function digPull() { var c = C(); if (c && c.getDoc) c.getDoc('msp-ai-dig').then(function (d) { if (d && d.p) { Object.keys(d.p).forEach(function (k) { if (!DIG.p[k] || DIG.p[k].t < d.p[k].t) DIG.p[k] = d.p[k] }) } }).catch(function () { }) }
  setTimeout(function () { digPull(); setTimeout(digRun, 8000) }, 5000); setInterval(digRun, 30 * 60e3);
  function digText() { var k = Object.keys(DIG.p || {}); return k.length ? '\n\n=== PORTFOLIO DIGEST — every project by discipline (read once from each schedule; dates ' + (window.VX_CAL === 'greg' ? 'Gregorian' : 'Jalali') + '; baseline = first Excel file) ===\n' + k.sort().map(function (c) { return '## ' + c + ' ' + (DIG.p[c].n || '') + '\n' + DIG.p[c].txt }).join('\n') : '' }

  /* ── VX-164 corrections: when a user says the AI's answer is wrong and gives the right one, it is saved in the main repository (msp-ask, src:'fix')
     and other people of that project are asked "Is this correct?". Until confirmed the AI uses it as an unconfirmed correction; once confirmed (weight ≥ 3:
     a site supervisor, or e.g. PM + deputy) it is verified knowledge. */
  var FIXRE = /(اشتباه|غلط|درست نیست|درستش|صحیحش|نه[،,]|اینطور نیست|wrong|incorrect|not correct|actually)/i, LAST = null;
  window.addEventListener('vxai-answer', function (e) { var d = e.detail || {}; if (!d.q) return; var cur = { q: String(d.q), a: String(d.a || '') };
    if (LAST && FIXRE.test(cur.q) && cur.q.length > 6) { var M = me(), id = 'x' + Date.now().toString(36), pj = ''; try { var hit = projs().filter(function (p) { return nz(LAST.q + ' ' + cur.q).indexOf(p.code) >= 0 || (p.n && nz(LAST.q + ' ' + cur.q).indexOf(nz(p.n)) >= 0) }); pj = hit.length ? hit[0].code : scope() } catch (er) { }
      save(function (dd) { dd.q[id] = { id: id, src: 'fix', q: 'Is this correct? ' + LAST.q.slice(0, 200), oq: LAST.q.slice(0, 300), wrong: LAST.a.slice(0, 600), fix: cur.q.slice(0, 600), o: ['Correct', 'Not correct'], p: pj, by: M.u, byn: M.n, ts: Date.now(), ans: {}, role: {} } }); }
    LAST = cur });
  function fixText() { var V = [], U = []; Object.keys(DOC.q || {}).forEach(function (id) { var it = DOC.q[id]; if (!it || it.src !== 'fix') return; var A = it.ans || {}, R = it.role || {}, yes = 0, no = 0; Object.keys(A).forEach(function (u) { if (A[u] === 'Correct') yes += roleW(R[u]); else if (A[u] === 'Not correct') no += roleW(R[u]) });
      if (no > yes && no >= 2) return; (yes >= 3 && yes > no ? V : U).push('- ' + (it.p ? '[' + it.p + '] ' : '') + 'Q: ' + it.oq + '\n  CORRECT ANSWER: ' + it.fix + (yes >= 3 ? '' : ' (reported by ' + (it.byn || 'a user') + ', awaiting confirmation)')) });
    return (V.length ? '\n\n=== VERIFIED CORRECTIONS (confirmed by the team — always use these) ===\n' + V.slice(-30).join('\n') : '') + (U.length ? '\n\n=== USER CORRECTIONS NOT YET CONFIRMED (prefer them over your own earlier answer, say they are not yet confirmed) ===\n' + U.slice(-20).join('\n') : '') }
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
  setTimeout(function () { var b = window.VX_CTX; if (typeof b !== 'function') return; window.VX_CTX = function (q) { var a = ''; try { a = b(q) } catch (e) { } var w = ''; try { w = window.VXWX && VXWX.brief ? VXWX.brief() : '' } catch (e) { } var hx = ''; try { if (window.VXHEALTH && /(درصد|صفر|پیشرفت|مشکل|اشتباه|غلط|فایل|نسخه|چرا|percent|progress|zero|wrong|file|why|snapshot)/i.test(q || '')) hx = '\n' + VXHEALTH.text() } catch (e) { } var x2 = ''; try { x2 = hx + digText() + crossCtx(q) + baseNote() + fixText() } catch (e) { } return a + x2 + teamText() + w } }, 3500);

  /* start: whenever the AI page opens, load the queue */
  function watch() { var bx = document.getElementById('vxai'); if (!bx) return setTimeout(watch, 1500); var was = bx.classList.contains('open'), wasWelcome=was&&!bx.classList.contains('has'); if (was) refresh();
    new MutationObserver(function () { var s = slot(); if (s && !s.firstChild && (Q[I] || FLASH)) paint() }).observe(bx, { childList: true, subtree: true });
    new MutationObserver(function () { var o=bx.classList.contains('open'), welcome=o&&!bx.classList.contains('has'); if(o&&!was) refresh(); else if(welcome&&!wasWelcome){Q=build();I=0;N0=Q.length;paint();} else if(!welcome) slot(); was=o;wasWelcome=welcome }).observe(bx, { attributes: true, attributeFilter: ['class'] }) }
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
    + '#vxai .aqpj{display:inline-block;margin-inline-start:6px;padding:2px 9px;border-radius:999px;background:var(--tm-lav,#6b45d6);color:#fff;font-weight:700;font-size:11.5px}#vxai .aqfound{border-color:#22a06b!important;background:color-mix(in srgb,#22a06b 9%,var(--card,#fff))!important}#vxai .aqfound .aqtag{color:#178a5a}#vxai .aqans{font-size:14px;line-height:1.8;padding:8px 10px;border-radius:12px;background:var(--card,#fff);border:1px solid color-mix(in srgb,#22a06b 30%,transparent)}html.vx-m #vxai .log{-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain}#vxai .aqc{touch-action:pan-y}#vxai .aqok{font-weight:700;color:#0e7a52;text-align:center}#vxai .aqteam{border:1px solid var(--line,rgba(127,127,127,.3));background:none;color:inherit;border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;cursor:pointer;margin-inline-start:6px}';
  document.head.appendChild(st);

  /* VX-167 one-time move of the old shared AI log into Sarzamin's own space (decided by Danial 2026-12-07) */
  setTimeout(function () { var c = C(); if (!c || !c.tenant || c.tenant() !== 't002' || !c.getDocGlobal) return; try { if (localStorage.getItem('vxLogMig')) return } catch (e) { }
    Promise.all([c.getDocGlobal('ai-log').catch(function () { return null }), c.getDoc('ai-log').catch(function () { return null })]).then(function (r) { var g = r[0], t = r[1] || { t: 0, items: [] }; if (t.mig) { try { localStorage.setItem('vxLogMig', 1) } catch (e) { } return } if (!g || !g.items) return;
      var ids = {}; (t.items || []).forEach(function (x) { ids[x.id] = 1 }); var L = g.items.filter(function (x) { return !ids[x.id] }).concat(t.items || []).sort(function (a, b) { return (a.t || 0) - (b.t || 0) }).slice(-600);
      return c.putDoc('ai-log', { t: Date.now(), mig: 1, items: L }, t.t || 0).then(function () { try { localStorage.setItem('vxLogMig', 1) } catch (e) { } }) }).catch(function () { }) }, 9000);
  /* VX-165 the same knowledge for pages without dashboard data (mail, files, desk, trading, admin, home…) */
  window.VXAI_EXTRA = function (q) { var x = ''; try { x = digText() + baseNote() + fixText() + teamText() } catch (e) { } return x };
  setTimeout(function () { if (!window.__vxMob) pull() }, 2500);
  window.VXASK = { build: build, paint: paint, refresh: refresh, toTeam: toTeam, best: best, roleW: roleW, TPL: TPL, doc: function () { return DOC } };
})();
