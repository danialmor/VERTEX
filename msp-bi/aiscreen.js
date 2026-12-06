/* VX-111 · AI screen (Project Control › AI screen).
   The tab is a live display that the AI designs for each project, every time: it reads everything stored for the project
   (schedule, progress, delay breakdown, work records: cycles, pours, permits, invoices, tasks) and returns a fresh set of
   slide-like panels. Data stays in the backend (VXWORK / schedules); this is only the display.
   - cached per project for 20 min (instant on reopen), "Redesign" makes a new one now;
   - without AI (no key / offline) a local designer builds the panels from the same data, so the screen is never empty;
   - the command bar lets you tell the AI to record something or ask a question; recordings run through VXAI_ACT.
   The recorded-data tables (old tiles) stay one click away under "Recorded data". */
(function () {
  'use strict';
  var TTL = 20 * 60000, D = 864e5, busy = {}, MODE = 'ai';
  function E(x) { return window.VXB ? VXB.esc(x == null ? '' : x) : String(x == null ? '' : x) }
  function tc() { try { return (JSON.parse(localStorage.getItem('vxSess') || '{}') || {}).tc || '' } catch (e) { return '' } }
  function key(code) { return 'vxAis:' + tc() + ':' + code }
  var KEEP = 10, VIEW = {}, CL = {};
  function hist(code) { try { var h = JSON.parse(localStorage.getItem(key(code)) || '[]'); return Array.isArray(h) ? h : (h ? [h] : []) } catch (e) { return [] } }
  function load(code) { var h = hist(code), i = VIEW[code]; return h.length ? h[i != null && h[i] ? i : h.length - 1] : null }
  function store(code, o) { var h = hist(code); h.push(o); h = h.slice(-KEEP); try { localStorage.setItem(key(code), JSON.stringify(h)) } catch (e) { } VIEW[code] = null; push(code, h) }
  /* versions are shared with the subscription: cloud doc msp-ais {code: [versions]} */
  function push(code, h) { var C = window.VX_CLOUD; if (!C || !C.putDoc) return; C.getDoc('msp-ais').catch(function () { return null }).then(function (d) { d = d && d.p ? d : { t: 0, p: {} }; var mine = {}; (d.p[code] || []).concat(h).forEach(function (v) { mine[v.t] = v }); d.p[code] = Object.keys(mine).map(Number).sort().slice(-KEEP).map(function (t) { return mine[t] }); var b = d.t; d.t = Date.now(); return C.putDoc('msp-ais', d, b || undefined) }).catch(function () { }) }
  function pull(code) { var C = window.VX_CLOUD; if (!C || !C.getDoc || CL[code]) return; CL[code] = 1; C.getDoc('msp-ais').then(function (d) { var r = d && d.p && d.p[code]; if (!r || !r.length) return; var m = {}; hist(code).concat(r).forEach(function (v) { m[v.t] = v }); var h = Object.keys(m).map(Number).sort().slice(-KEEP).map(function (t) { return m[t] }); try { localStorage.setItem(key(code), JSON.stringify(h)) } catch (e) { } paint() }).catch(function () { }) }
  /* a design is redone when the project's data changes (new command, new record, new schedule) — not on a timer */
  function sig(s) { var t = JSON.stringify(s).replace(/"today":"[^"]*"/, ''), h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return String(h) }
  function proj() { return window.gsX && gsX() }
  /* everything we know about the project, compact */
  function snapshot(x) {
    var code = String(x.uid), W = window.VXWORK, o = { project: { code: code, name: x.n, planned_pct: x.pl, actual_pct: x.pr, delay_days: x.dl, finish_plan: x.end, finish_now: x.endD } };
    try { var P = window.VX_TASKS ? null : null } catch (e) { }
    try { var sl = window.VX_SLIP && VX_SLIP(code); if (sl) o.delay_breakdown = { total: sl.total, start_late: sl.startSlip, already: sl.past, forecast: sl.future, drivers: sl.items.slice(0, 6).map(function (i) { return { wbs: i.w, act: i.n, late_start: i.gap, longer: i.grow } }) } } catch (e) { }
    try { var M = window.__vxMob, T = Date.now(); if (M) { var L = M.leaves(code); o.schedule = { activities: L.length, late: L.filter(function (t) { return (t.p || 0) < 100 && t.f < T }).length, running: L.filter(function (t) { return (t.p || 0) < 100 && t.s <= T && t.f >= T }).length,
      next_14_days: L.filter(function (t) { return (t.p || 0) < 100 && t.s > T && t.s <= T + 14 * D }).slice(0, 10).map(function (t) { return { wbs: t.w, act: t.n, where: M.parent(code, t), start: new Date(t.s).toISOString().slice(0, 10) } }),
      most_late: L.filter(function (t) { return (t.p || 0) < 100 && t.f < T }).sort(function (a, b) { return a.f - b.f }).slice(0, 8).map(function (t) { return { wbs: t.w, act: t.n, where: M.parent(code, t), due: new Date(t.f).toISOString().slice(0, 10), pct: t.p || 0 } }) } } } catch (e) { }
    if (W) { o.progress_reports = W.of(code).filter(function (r) { return r.last }).sort(function (a, b) { return a.last.d < b.last.d ? 1 : -1 }).slice(0, 12).map(function (r) { return { act: r.last.n || r.w, pct: r.last.pc, date: r.last.d, by: r.last.by } });
      ['cycles', 'pours', 'permits', 'invoices', 'tasks'].forEach(function (k) { var R = W.recs(code, k); if (R.length) o[k] = R.slice(-30).map(function (r) { var c = {}; Object.keys(r).forEach(function (f) { if (!/^(id|ts|ts0|del)$/.test(f)) c[f] = r[f] }); return c }) }) }
    o.today = new Date().toISOString().slice(0, 10);
    return o;
  }
  var SYS = 'LAYOUT RULES (always): no empty space — fill the grid edge to edge with no gaps or half-empty rows; keep panels dense, compact and side by side; prefer many small, delicate panels with tight text over a few big ones; short labels; never a panel with only one number unless it is the hero. ' + 'You are the AI display of a construction project dashboard. Design ONE fresh screen for this project from the data given, like a briefing deck: decide what matters now and show it visually. Return ONLY JSON, no prose:\n{"headline":"<one sharp sentence>","mood":"good|watch|risk","accent":"#RRGGBB (a colour that fits this project\'s situation)","panels":[ ... 5 to 8 panels ... ]}\nPanel types (each has "span": 2, 3, 4 or 6 on a 6-column grid, and optional "tone": good|watch|risk|neutral):\n{"type":"hero","span":..,"big":"<short number or word>","label":"","sub":""}\n{"type":"kpis","span":..,"items":[{"label":"","value":"","tone":""}]}\n{"type":"bars","span":..,"title":"","items":[{"label":"","value":<number>,"max":<number>,"tone":""}]}\n{"type":"donut","span":..,"title":"","items":[{"label":"","value":<number>}]}\n{"type":"timeline","span":..,"title":"","items":[{"date":"YYYY-MM-DD","t":"","tone":""}]}\n{"type":"list","span":..,"title":"","items":[{"t":"","s":"","tone":""}]}\n{"type":"checklist","span":..,"title":"","items":[{"t":"","done":true}]}\n{"type":"plan","span":..,"title":"What to do next","steps":[{"t":"","who":"","when":""}]}\n{"type":"note","span":..,"title":"","text":"<2-3 sentences of analysis>"}\nRules: use only the data given, never invent numbers; vary the layout to fit this project (different projects must look different); always include one analysis note and one plan of next actions; permits → show the latest step and where the paper file is; invoices → checklist of items; pours → timeline with level and m³; English; short labels.';
  function parse(t) { var m = String(t || '').match(/\{[\s\S]*\}/); if (!m) throw new Error('no JSON'); var o = JSON.parse(m[0]); if (!o.panels || !o.panels.length) throw new Error('empty'); return o }
  /* local designer when the AI is not available: same data, rule-based panels */
  function local(s) {
    var p = s.project, risk = (p.delay_days || 0) > 30 || (p.actual_pct || 0) < (p.planned_pct || 0) - 10, P = [];
    P.push({ type: 'hero', span: 2, big: Math.round(p.actual_pct || 0) + '%', label: 'Actual progress', sub: 'Planned ' + Math.round(p.planned_pct || 0) + '%', tone: risk ? 'risk' : 'good' });
    P.push({ type: 'kpis', span: 4, items: [{ label: 'Delay', value: (p.delay_days || 0) + ' d', tone: (p.delay_days || 0) > 30 ? 'risk' : 'neutral' }, { label: 'Late activities', value: String(s.schedule ? s.schedule.late : '—'), tone: s.schedule && s.schedule.late ? 'watch' : 'good' }, { label: 'Running', value: String(s.schedule ? s.schedule.running : '—') }, { label: 'Finish now', value: p.finish_now || '—' }] });
    if (s.delay_breakdown && s.delay_breakdown.drivers.length) P.push({ type: 'bars', span: 3, title: 'What pushes the finish', items: s.delay_breakdown.drivers.map(function (d) { return { label: d.act, value: d.late_start + d.longer, max: s.delay_breakdown.total || 1, tone: 'risk' } }) });
    if (s.pours) P.push({ type: 'timeline', span: 3, title: 'Concrete pours', items: s.pours.slice(-6).map(function (r) { return { date: r.date, t: (r.level || '') + ' ' + (r.element || '') + (r.volume ? ' · ' + r.volume + ' m³' : ''), tone: r.done ? 'good' : 'watch' } }) });
    if (s.permits) { var G = {}; s.permits.forEach(function (r) { G[r.permit] = r }); P.push({ type: 'list', span: 3, title: 'Permits — latest step', items: Object.keys(G).map(function (k) { return { t: k, s: G[k].stage + ' · ' + G[k].date + (G[k].file ? ' · file: ' + G[k].file : ''), tone: G[k].status === 'done' ? 'good' : 'watch' } }) }) }
    if (s.invoices) P.push({ type: 'checklist', span: 3, title: 'Progress invoice items', items: s.invoices.map(function (r) { return { t: '#' + r.no + ' ' + r.item, done: !!r.ok } }) });
    if (s.schedule && s.schedule.most_late.length) P.push({ type: 'list', span: 3, title: 'Most overdue', items: s.schedule.most_late.slice(0, 5).map(function (t) { return { t: t.act, s: t.where + ' · due ' + t.due + ' · ' + t.pct + '%', tone: 'risk' } }) });
    var steps = (s.tasks || []).filter(function (t) { return !t.done }).slice(0, 4).map(function (t) { return { t: t.title, who: t.owner || '', when: t.due || '' } });
    if (!steps.length && s.schedule) steps = s.schedule.next_14_days.slice(0, 4).map(function (t) { return { t: 'Start ' + t.act, who: t.where, when: t.start } });
    P.push({ type: 'plan', span: 3, title: 'What to do next', steps: steps });
    P.push({ type: 'note', span: P.length % 2 ? 3 : 6, title: 'Reading', text: risk ? 'Behind plan: actual ' + Math.round(p.actual_pct || 0) + '% against ' + Math.round(p.planned_pct || 0) + '% planned, finish ' + (p.delay_days || 0) + ' days after the first plan. Focus on the overdue activities and the drivers above.' : 'On track: actual progress is close to plan. Keep the next two weeks\' starts on time.' });
    return { headline: p.name + (risk ? ' needs attention' : ' is on track'), mood: risk ? 'risk' : 'good', accent: risk ? '#e5484d' : '#1f9d55', panels: P, local: true };
  }
  function tone(t) { return { good: 'var(--ais-good)', watch: 'var(--ais-watch)', risk: 'var(--ais-risk)' }[t] || 'var(--ais-ink)' }
  function panel(p) {
    var sp = [2, 3, 4, 6].indexOf(+p.span) >= 0 ? +p.span : 3, h = '<section class="aisp t-' + E(p.type) + '" style="grid-column:span ' + sp + ';--t:' + tone(p.tone) + '">' + (p.title ? '<h3>' + E(p.title) + '</h3>' : '');
    var I = p.items || [];
    if (p.type === 'hero') h += '<div class="big">' + E(p.big) + '</div><div class="lab">' + E(p.label) + '</div><div class="sub">' + E(p.sub) + '</div>';
    else if (p.type === 'kpis') h += '<div class="kp">' + I.map(function (k) { return '<div style="--t:' + tone(k.tone) + '"><b>' + E(k.value) + '</b><small>' + E(k.label) + '</small></div>' }).join('') + '</div>';
    else if (p.type === 'bars') { var mx = Math.max.apply(null, I.map(function (b) { return +b.max || +b.value || 1 })); h += I.map(function (b) { var w = Math.max(2, Math.min(100, (+b.value || 0) / (+b.max || mx || 1) * 100)); return '<div class="br"><span>' + E(b.label) + '</span><i><u style="width:' + w + '%;background:' + tone(b.tone || p.tone) + '"></u></i><em>' + E(b.value) + '</em></div>' }).join('') }
    else if (p.type === 'donut') { var tot = I.reduce(function (a, b) { return a + (+b.value || 0) }, 0) || 1, a0 = 0, cols = ['var(--ais-acc)', 'var(--ais-risk)', 'var(--ais-watch)', 'var(--ais-good)', 'var(--ais-mut)'], g = I.map(function (b, i) { var a1 = a0 + (+b.value || 0) / tot * 360, r = cols[i % 5] + ' ' + a0 + 'deg ' + a1 + 'deg'; a0 = a1; return r }).join(','); h += '<div class="dn"><div class="ring" style="background:conic-gradient(' + g + ')"><span>' + Math.round(tot) + '</span></div><ul>' + I.map(function (b, i) { return '<li><i style="background:' + cols[i % 5] + '"></i>' + E(b.label) + ' <b>' + E(b.value) + '</b></li>' }).join('') + '</ul></div>' }
    else if (p.type === 'timeline') h += '<ol class="tl">' + I.map(function (t) { return '<li style="--t:' + tone(t.tone) + '"><time>' + E(t.date) + '</time><span>' + E(t.t) + '</span></li>' }).join('') + '</ol>';
    else if (p.type === 'list') h += '<ul class="ls">' + I.map(function (t) { return '<li style="--t:' + tone(t.tone) + '"><b>' + E(t.t) + '</b><small>' + E(t.s) + '</small></li>' }).join('') + '</ul>';
    else if (p.type === 'checklist') h += '<ul class="ck">' + I.map(function (t) { return '<li class="' + (t.done ? 'y' : '') + '"><i>' + (t.done ? '✓' : '') + '</i>' + E(t.t) + '</li>' }).join('') + '</ul>';
    else if (p.type === 'plan') h += '<ol class="pl">' + (p.steps || []).map(function (t, i) { return '<li><i>' + (i + 1) + '</i><span><b>' + E(t.t) + '</b><small>' + E([t.who, t.when].filter(Boolean).join(' · ')) + '</small></span></li>' }).join('') + '</ol>';
    else h += '<p>' + E(p.text) + '</p>';
    return h + '</section>';
  }
  var CSS = '<style id="aiscss">#aisr{--ais-ink:var(--ink);--ais-mut:color-mix(in srgb,var(--ink) 45%,transparent);--ais-good:#1f9d55;--ais-watch:#e69a14;--ais-risk:#e5484d;--ais-card:var(--glass);--ais-line:var(--line)}' +
    '#aisr .aish{display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;margin:4px 0 14px}#aisr .aish h2{margin:0;font-size:30px;line-height:1.15;letter-spacing:-.03em;max-width:46ch}#aisr .aish small{display:block;font-size:12px;opacity:.65;margin-bottom:4px}#aisr .aish .sp{flex:1}' +
    '#aisr .mood{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--ais-acc);box-shadow:0 0 0 6px color-mix(in srgb,var(--ais-acc) 18%,transparent);margin-inline-end:10px;vertical-align:middle}' +
    '#aisr .aisg{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:14px}#aisr .aisp{background:var(--ais-card);border:1px solid var(--ais-line);border-radius:24px;padding:18px 20px;min-width:0;position:relative;overflow:hidden;}' +
    '#aisr .aisp:nth-child(2){animation-delay:.05s}#aisr .aisp:nth-child(3){animation-delay:.1s}#aisr .aisp:nth-child(4){animation-delay:.15s}#aisr .aisp:nth-child(5){animation-delay:.2s}#aisr .aisp:nth-child(n+6){animation-delay:.25s}@keyframes aisIn{from{opacity:0;transform:translateY(8px)}}@media(prefers-reduced-motion:reduce){#aisr .aisp{animation:none}}' +
    '#aisr .aisp h3{margin:0 0 12px;font-size:13px;font-weight:700;opacity:.7}#aisr .t-hero{background:linear-gradient(160deg,color-mix(in srgb,var(--ais-acc) 22%,var(--ais-card)),var(--ais-card));}#aisr .t-hero .big{font-size:64px;font-weight:750;letter-spacing:-.05em;line-height:1;color:var(--t)}#aisr .t-hero .lab{font-weight:700;margin-top:8px}#aisr .t-hero .sub{opacity:.65;font-size:13px}' +
    '#aisr .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px}#aisr .kp b{display:block;font-size:28px;font-weight:750;letter-spacing:-.04em;color:var(--t)}#aisr .kp small{opacity:.65;font-size:12px}' +
    '#aisr .br{display:grid;grid-template-columns:minmax(0,1.2fr) 2fr auto;gap:10px;align-items:center;font-size:12.5px;margin:6px 0}#aisr .br span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#aisr .br i{height:8px;border-radius:8px;background:color-mix(in srgb,var(--ink) 8%,transparent);overflow:hidden}#aisr .br u{display:block;height:100%;border-radius:8px}#aisr .br em{font-style:normal;font-weight:700}' +
    '#aisr .dn{display:flex;gap:16px;align-items:center}#aisr .ring{width:120px;height:120px;border-radius:50%;display:grid;place-items:center;flex:none;-webkit-mask:radial-gradient(circle,transparent 46%,#000 47%);mask:radial-gradient(circle,transparent 46%,#000 47%)}#aisr .ring span{display:none}#aisr .dn ul{list-style:none;margin:0;padding:0;font-size:12.5px}#aisr .dn li{display:flex;align-items:center;gap:6px;margin:4px 0}#aisr .dn li i{width:9px;height:9px;border-radius:50%}' +
    '#aisr .tl{list-style:none;margin:0;padding:0 0 0 14px;border-inline-start:2px solid var(--ais-line)}#aisr .tl li{position:relative;margin:0 0 10px;font-size:13px}#aisr .tl li:before{content:"";position:absolute;inset-inline-start:-21px;top:4px;width:10px;height:10px;border-radius:50%;background:var(--t)}#aisr .tl time{display:block;font-size:11.5px;opacity:.6}' +
    '#aisr .ls{list-style:none;margin:0;padding:0}#aisr .ls li{padding:8px 0 8px 12px;border-inline-start:3px solid var(--t);margin:0 0 6px}#aisr .ls b{display:block;font-size:13.5px}#aisr .ls small{opacity:.65;font-size:12px}' +
    '#aisr .ck{list-style:none;margin:0;padding:0}#aisr .ck li{display:flex;gap:10px;align-items:center;padding:6px 0;font-size:13.5px;border-bottom:1px solid var(--ais-line)}#aisr .ck li i{width:20px;height:20px;border-radius:6px;border:2px solid var(--ais-mut);display:grid;place-items:center;font-style:normal;font-size:12px;flex:none}#aisr .ck li.y i{background:var(--ais-good);border-color:var(--ais-good);color:#fff}#aisr .ck li.y{opacity:.75}' +
    '#aisr .pl{list-style:none;margin:0;padding:0;counter-reset:s}#aisr .pl li{display:flex;gap:12px;align-items:flex-start;margin:0 0 10px}#aisr .pl li>i{width:26px;height:26px;border-radius:50%;background:var(--ais-acc);color:#fff;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:12px;flex:none}#aisr .pl b{display:block;font-size:13.5px}#aisr .pl small{opacity:.65;font-size:12px}' +
    '#aisr .aisv{display:inline-flex;align-items:center;gap:6px;font-size:12px;opacity:.85}#aisr .aisv button[disabled]{opacity:.35}#aisr .t-note p{margin:0;font-size:15px;line-height:1.7}#aisr .aisbar{display:flex;gap:8px;margin:0 0 14px}#aisr .aisbar input{flex:1;border-radius:999px;padding:12px 18px}#aisr .aisans{font-size:13px;margin:-6px 0 12px;opacity:.85}' +
    '#aisr .aisload{display:grid;grid-template-columns:repeat(6,1fr);gap:14px}#aisr .aisload i{grid-column:span 2;height:150px;border-radius:24px;background:linear-gradient(90deg,var(--ais-card),color-mix(in srgb,var(--ink) 6%,var(--ais-card)),var(--ais-card));background-size:200% 100%;animation:aisSk 1.2s infinite linear}@keyframes aisSk{to{background-position:-200% 0}}' +
    '@media(max-width:1000px){#aisr .aisg{grid-template-columns:repeat(2,minmax(0,1fr))}#aisr .aisp{grid-column:span 2!important}}</style>';
  function view(x, o, note) {
    var acc = /^#[0-9a-f]{6}$/i.test(o.accent || '') ? o.accent : '#5b5bd6';
    return '<div class="aish"><div><small>' + E(x.n) + ' · ' + (o.local ? 'designed from the data (AI not available)' : 'designed by AI') + ' · ' + new Date(o.t || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + (note ? ' · ' + E(note) : '') + '</small><h2><span class="mood"></span>' + E(o.headline) + '</h2></div><span class="sp"></span>'+vers(x)+'<button type="button" class="btn sm" data-aisdata="1">Recorded data</button><button type="button" class="btn dark sm" data-aisre="1">Redesign</button></div>' +
      '<form class="aisbar" data-aisask="1"><input name="q" placeholder="Tell the AI: record a pour, a permit step, a task… or ask about this project" autocomplete="off" aria-label="Tell the AI"><button class="btn dark sm" type="submit">Send</button></form><div class="aisans" id="aisAns"></div>' +
      '<div class="aisg" style="--ais-acc:' + acc + '">' + o.panels.slice(0, 9).map(panel).join('') + '</div>';
  }
  function vers(x) { var code = String(x.uid), h = hist(code); if (h.length < 2) return ''; var i = VIEW[code] != null ? VIEW[code] : h.length - 1;
    return '<span class="aisv" role="group" aria-label="Versions"><button type="button" class="btn sm" data-aisv="-1"' + (i <= 0 ? ' disabled' : '') + ' aria-label="Older version">‹</button><span>Version ' + (i + 1) + ' of ' + h.length + (i === h.length - 1 ? ' · latest' : ' · ' + new Date(h[i].t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })) + '</span><button type="button" class="btn sm" data-aisv="1"' + (i >= h.length - 1 ? ' disabled' : '') + ' aria-label="Newer version">›</button></span>' }
  function gen(x, force) {
    var code = String(x.uid); if (busy[code]) return; var snap = snapshot(x), sg = sig(snap), h = hist(code), c = h[h.length - 1]; if (c && !force && c.sig === sg) return; var noAI = false; try { noAI = localStorage.getItem('vxAisNoAI') === '1' } catch (e) { } /* test switch: design locally, no AI call */
    if (noAI || !(window.VXAI && VXAI.ask && VXAI.ready && VXAI.ready())) { var L = local(snap); L.t = Date.now(); L.sig = sg; store(code, L); paint(); return }
    busy[code] = 1; paint();
    VXAI.ask('Design the screen for this project now. DATA:\n' + JSON.stringify(snap), SYS, { raw: true, max: 2200, task: 'design' }).then(function (t) { var o = parse(t); o.t = Date.now(); o.sig = sg; store(code, o) }).catch(function () { var L = local(snap); L.t = Date.now(); L.sig = sg; L.note = 'AI did not answer'; store(code, L) }).then(function () { busy[code] = 0; paint() });
  }
  function paint() { var b = document.getElementById('schedBody'); try { if (b && VXB.mode() === 'work') b.innerHTML = ui() } catch (e) { } try { if (window.VX_MOBILE && window.__vxMobRender && document.querySelector('#mobBody .aism')) __vxMobRender() } catch (e) { } }
  function ui() {
    var x = proj(); if (!x) return CSS + '<div id="aisr"><div class="card"><p class="mu">Choose a project from the project pill to see its AI screen.</p></div></div>';
    if (MODE === 'data') return '<div style="margin-bottom:10px"><button type="button" class="btn sm" data-aisback="1">‹ AI screen</button></div>' + (window.VXWB ? VXWB.ui() : '');
    var code = String(x.uid), c = load(code); pull(code); setTimeout(function () { gen(x) }, 0);
    if (!c) return CSS + '<div id="aisr"><div class="aish"><div><small>' + E(x.n) + '</small><h2><span class="mood" style="--ais-acc:#888"></span>The AI is designing this project\'s screen…</h2></div></div><div class="aisload"><i></i><i></i><i></i><i style="grid-column:span 3"></i><i style="grid-column:span 3"></i></div></div>';
    return CSS + '<div id="aisr">' + view(x, c, busy[code] ? 'redesigning…' : (c.note || '')) + '</div>';
  }
  document.addEventListener('click', function (e) {
    var v = e.target.closest && e.target.closest('[data-aisv]'); if (v) { var x0 = proj(); if (!x0) return; var c0 = String(x0.uid), h0 = hist(c0), i0 = VIEW[c0] != null ? VIEW[c0] : h0.length - 1; VIEW[c0] = Math.max(0, Math.min(h0.length - 1, i0 + (+v.dataset.aisv))); if (VIEW[c0] === h0.length - 1) VIEW[c0] = null; paint(); return }
    var b = e.target.closest && e.target.closest('[data-aisre],[data-aisdata],[data-aisback]'); if (!b) return;
    if (b.dataset.aisre) { var x = proj(); if (x) gen(x, true) } else { MODE = b.dataset.aisdata ? 'data' : 'ai'; paint() }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f.matches || !f.matches('[data-aisask]')) return; e.preventDefault(); var q = f.q.value.trim(), x = proj(), out = document.getElementById('aisAns'); if (!q || !x) return;
    if (!(window.VXAI && VXAI.ask)) { out.textContent = 'The AI is not available.'; return } out.textContent = '…'; f.q.value = '';
    var sys = 'Project ' + x.uid + ' (' + x.n + ') is selected; use it when the user names no project. Answer in one or two short sentences in the user\'s language.' + (window.VXAI_ACT ? VXAI_ACT.prompt(q + ' ' + x.n) : '');
    VXAI.ask(q, sys, { raw: true, max: 600 }).then(function (t) {
      var re = /```\s*action\s*([\s\S]*?)```/gi, m, acts = []; while ((m = re.exec(t))) { try { acts.push(JSON.parse(m[1].trim())) } catch (er) { } }
      out.textContent = t.replace(re, '').trim();
      return Promise.all(acts.map(function (a) { return VXAI_ACT.run(a).then(function (r) { return r }, function (er) { return '✕ ' + er.message }) })).then(function (R) { if (R.length) { out.textContent += ' ' + R.join(' · '); gen(x, true) } })
    }).catch(function (er) { out.textContent = 'The AI did not answer: ' + (er && er.message || er) })
  });
  document.addEventListener('vx:work', function () { try { if (VXB.mode() === 'work' && MODE === 'ai') { var x = proj(); if (x) gen(x) } } catch (e) { } });
  /* phone home: the same AI-designed panels as compact smart tiles for one project (latest version); designs it if missing */
  function xOf(code) { try { return (window.VX_PD && VX_PD.list() || []).filter(function (p) { return String(p.uid) === String(code) })[0] || null } catch (e) { return null } }
  function phone(code) {
    var x = xOf(code); if (!x) return ''; var c = load(String(code)); pull(String(code)); setTimeout(function () { gen(x) }, 0);
    if (!c) return CSS + '<div id="aisr" class="aism"><div class="aisload"><i></i><i></i><i style="grid-column:span 6"></i></div></div>';
    var acc = /^#[0-9a-f]{6}$/i.test(c.accent || '') ? c.accent : '#5b5bd6';
    return CSS + '<div id="aisr" class="aism"><p class="aismh"><span class="mood"></span>' + E(c.headline) + '</p><div class="aisg" style="--ais-acc:' + acc + '">' + c.panels.slice(0, 8).map(panel).join('') + '</div></div>';
  }
  window.VXAIS = { phone: phone, ui: ui, gen: gen, local: local, snapshot: snapshot };
})();
