/* VX-140 The assistant asks, not only answers.
   When the AI conversation opens, it checks the projects this person can see and asks up to 3 short questions:
   - an activity that should have started (start date passed, 0%) → "Have you started …?"  Yes / No (+ why)
   - an activity that is overdue (finish passed, not 100%) → "Why is … late?"  ready reasons, or answer by voice
   Answers are recorded through the same actions the AI uses (VXAI_ACT): Yes → progress 5% (started),
   a reason → a delay request in Requests and responses. A long answer goes by voice to the AI with the context.
   Each question is asked once per day per person (localStorage vxAsk:<date>). */
(function () {
  var D = 864e5, REASONS = ['Materials', 'Labour', 'Drawing or design', 'Permit', 'Client', 'Equipment', 'Weather'];
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function day() { return new Date().toISOString().slice(0, 10) }
  function asked() { try { return JSON.parse(localStorage.getItem('vxAsk:' + day()) || '{}') || {} } catch (e) { return {} } }
  function mark(id) { var a = asked(); a[id] = 1; try { localStorage.setItem('vxAsk:' + day(), JSON.stringify(a)) } catch (e) { } }
  function dt(ms) { try { return new Date(ms).toISOString().slice(0, 10) } catch (e) { return '' } }
  function nm(t) { return String(t.n || '').replace(/\s+/g, ' ').trim() }
  function build() {
    var M = window.__vxMob, A = window.VXACC; if (!M || !M.proj) return [];
    var P = M.proj().filter(function (p) { return !A || A.sees(p.code) }), T = Date.now(), done = asked(), Q = [];
    P.forEach(function (p) {
      var L = []; try { L = M.leaves(p.code) || [] } catch (e) { }
      L.forEach(function (t) { var pc = +t.p || 0, id = p.code + '|' + (t.w || nm(t));
        if (pc === 0 && t.s <= T && t.s >= T - 7 * D && t.f >= T && !done['s:' + id]) Q.push({ k: 's', id: 's:' + id, p: p, t: t, w: T - t.s });
        else if (pc < 100 && t.f < T && t.f >= T - 30 * D && !done['l:' + id]) Q.push({ k: 'l', id: 'l:' + id, p: p, t: t, w: 1e12 + (T - t.f) }) }) });
    return Q.sort(function (a, b) { return a.w - b.w }).slice(0, 3);
  }
  function card(q) {
    var where = ''; try { where = window.__vxMob.parent(q.p.code, q.t) || '' } catch (e) { }
    var head = q.k === 's' ? 'Have you started <b>' + esc(nm(q.t)) + '</b>?' : 'Why is <b>' + esc(nm(q.t)) + '</b> late?';
    var sub = esc((q.p.fa || q.p.code) + (where ? ' · ' + where : '') + ' · ' + (q.k === 's' ? 'planned start ' + dt(q.t.s) : 'was due ' + dt(q.t.f) + ' · ' + (Math.round(+q.t.p || 0)) + '% done'));
    var btn = q.k === 's' ? '<button type="button" class="aqb" data-aqa="yes">Yes, started</button><button type="button" class="aqb" data-aqa="no">No, not yet</button>'
      : REASONS.map(function (r) { return '<button type="button" class="aqb" data-aqa="r" data-r="' + esc(r) + '">' + esc(r) + '</button>' }).join('');
    return '<div class="m aqc" data-aqid="' + esc(q.id) + '"><div class="aqh">' + head + '</div><small class="aqs">' + sub + '</small><div class="aqo">' + btn + '</div><button type="button" class="aqv" data-aqa="voice">🎙 Answer by voice</button></div>';
  }
  var CUR = {};
  function show() {
    var U = window.VXAI_UI; if (!U) return; var log = U.log(); if (!log || log.querySelector('.aqc')) return;
    var Q = build(); if (!Q.length) return; CUR = {}; Q.forEach(function (q) { CUR[q.id] = q });
    var w = document.createElement('div'); w.className = 'aqwrap'; w.innerHTML = '<div class="aqt">Quick questions for you</div>' + Q.map(card).join('');
    log.appendChild(w); log.scrollTop = log.scrollHeight;
  }
  function act(a) { return window.VXAI_ACT ? VXAI_ACT.run(a) : Promise.reject(new Error('Not available here')) }
  function done(c, txt, ok) { c.querySelector('.aqo').innerHTML = '<span class="aqd' + (ok === false ? ' bad' : '') + '">' + esc(txt) + '</span>'; var v = c.querySelector('.aqv'); if (v) v.remove(); c.classList.add('ans') }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-aqa]'); if (!b) return; var c = b.closest('.aqc'), q = CUR[c && c.dataset.aqid]; if (!q) return; e.preventDefault();
    var k = b.dataset.aqa, name = nm(q.t), pj = q.p.code;
    if (k === 'voice') { mark(q.id); window.VXAI_PREFIX = (q.k === 's' ? 'About starting the activity "' + name + '" (WBS ' + (q.t.w || '') + ') in project ' + pj + ': ' : 'Reason for the delay of the activity "' + name + '" (WBS ' + (q.t.w || '') + ') in project ' + pj + ' — record it as a delay with the right cause: '); done(c, 'Speak now — tap the mic again when you finish'); window.VXAI_UI.mic(); return }
    if (k === 'yes') { mark(q.id); act({ type: 'progress', project: pj, wbs: q.t.w, activity: name, percent: 5 }).then(function () { done(c, '✓ Recorded as started (5%)') }, function (er) { done(c, 'Could not record: ' + er.message, false) }); return }
    if (k === 'no') { q.k = 'l'; c.querySelector('.aqh').innerHTML = 'Why hasn’t <b>' + esc(name) + '</b> started?'; c.querySelector('.aqo').innerHTML = REASONS.map(function (r) { return '<button type="button" class="aqb" data-aqa="r" data-r="' + esc(r) + '">' + esc(r) + '</button>' }).join(''); return }
    if (k === 'r') { mark(q.id); var late = Math.max(1, Math.round((Date.now() - (q.k === 'l' && q.t.f < Date.now() ? q.t.f : q.t.s)) / 864e5)); act({ type: 'delay', project: pj, activity: name, days: late, cause: b.dataset.r, desc: 'Answered in the AI quick questions' + (q.t.w ? ' · WBS ' + q.t.w : '') }).then(function () { done(c, '✓ Delay recorded: ' + b.dataset.r + ' · ' + late + ' d — sent for review') }, function (er) { done(c, 'Could not record: ' + er.message, false) }) }
  });
  /* open the questions whenever the AI panel opens (phone tab and desktop page) */
  function watch() { var bx = document.getElementById('vxai'); if (!bx) return setTimeout(watch, 1500); var was = bx.classList.contains('open'); if (was) setTimeout(show, 800);
    new MutationObserver(function () { var o = bx.classList.contains('open'); if (o && !was) setTimeout(show, 600); was = o }).observe(bx, { attributes: true, attributeFilter: ['class'] }) }
  setTimeout(watch, 2500);
  var st = document.createElement('style'); st.textContent = '.aqwrap{margin:8px 0}.aqt{font-size:12px;opacity:.6;margin:0 4px 6px}.aqc{border:1px solid color-mix(in srgb,#6b45d6 35%,var(--line,#ddd))!important;background:color-mix(in srgb,#6b45d6 6%,var(--glass2,#fff))!important;border-radius:16px!important;padding:12px 14px!important;margin:0 0 8px!important;white-space:normal!important}.aqh{font-size:14.5px;line-height:1.6}.aqs{display:block;opacity:.65;font-size:11.5px;margin:2px 0 8px}.aqo{display:flex;flex-wrap:wrap;gap:6px}.aqb{border:1px solid var(--line,#ddd);background:var(--card,#fff);color:inherit;border-radius:999px;padding:7px 12px;font:inherit;font-size:13px;cursor:pointer;min-height:36px}.aqb:hover{border-color:#6b45d6}.aqb.aqv{border-color:#6b45d6;color:#6b45d6;font-weight:700}html.vx-m .minesw{padding:6px 9px;font-size:11px}.aqd{font-size:13px;color:#0e7a52}.aqd.bad{color:#c0392b}.aqc.ans{opacity:.75}';
  document.head.appendChild(st);
  window.VXASK = { build: build, show: show };
})();
