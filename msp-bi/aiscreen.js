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
  var SYS = 'You are the AI display of a construction project dashboard. Design ONE screen for this project from the data given, like a dense briefing board. Return ONLY JSON, no prose:\n{"headline":"<one sharp sentence, max 90 characters>","mood":"good|watch|risk","accent":"#RRGGBB","panels":[ ... 7 to 10 panels ... ]}\n' +
    'GRID: 6 columns. Every panel has "span" 2, 3, 4 or 6. Plan the rows yourself: the spans of each row MUST add up to exactly 6 (e.g. 4+2, 3+3, 2+2+2, 2+4, 6). No row may be half empty. The display adds the margins and padding — never add spacing or blank panels yourself.\n' +
    'PANEL TYPES (optional "tone": good|watch|risk|neutral):\n' +
    '{"type":"hero","span":2|3|4,"big":"<max 6 characters>","label":"<max 24>","sub":"<max 60>"}\n' +
    '{"type":"kpis","span":3|4|6,"items":[{"label":"<max 18>","value":"<max 8>","tone":""}]}  (3-6 items)\n' +
    '{"type":"bars","span":2|3|4,"title":"","items":[{"label":"<max 22>","value":<number>,"max":<number>,"tone":""}]}  (comparison of amounts, 3-8 items)\n' +
    '{"type":"donut","span":2|3,"title":"","items":[{"label":"","value":<number>}]}  (shares of a whole, 2-5 items)\n' +
    '{"type":"gauge","span":2,"title":"","value":<number>,"max":<number>,"label":"<max 20>","tone":""}  (one ratio: progress, SPI, CPI)\n' +
    '{"type":"line","span":2|3|4,"title":"","unit":"","points":[{"x":"<short label>","y":<number>}]}  (a trend over time, 4-12 points, only from data that has dates)\n' +
    '{"type":"timeline","span":2|3,"title":"","items":[{"date":"YYYY-MM-DD","t":"<max 40>","tone":""}]}  (dated events, max 6)\n' +
    '{"type":"list","span":2|3|4,"title":"","items":[{"t":"<max 40>","s":"<max 60>","tone":""}]}  (max 6)\n' +
    '{"type":"checklist","span":2|3,"title":"","items":[{"t":"<max 40>","done":true}]}  (max 8)\n' +
    '{"type":"plan","span":2|3|4,"title":"What to do next","steps":[{"t":"<max 50>","who":"","when":""}]}  (3-5 steps)\n' +
    '{"type":"note","span":2|3|4|6,"title":"","text":"<2-3 sentences, max 260 characters>"}\n' +
    'CHOOSE THE CHART BY THE DATA: trend → line; share of a whole → donut; compare amounts → bars; one ratio → gauge; dated events → timeline; open actions → plan; yes/no items → checklist. Prefer small panels (span 2) for gauges, donuts and heroes so rows stay dense.\n' +
    'RULES: use only the data given, never invent numbers; respect the length limits (the display cuts longer text); different projects must look different; always one note of analysis and one plan; permits → latest step and where the paper file is; invoices → checklist; pours → timeline with level and m³; write in English with short labels.';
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
  /* VX-138 layout guard: rows always add up to 6 columns (the last panel of a short row is widened), lists are capped */
  function pack(P) { var row = [], sum = 0, out = []; var fl = function () { if (row.length && sum < 6) row[row.length - 1].span = +row[row.length - 1].span + (6 - sum); out = out.concat(row); row = []; sum = 0 };
    P.forEach(function (p) { var sp = [2, 3, 4, 6].indexOf(+p.span) >= 0 ? +p.span : 3; if (p.type === 'donut' || p.type === 'gauge') sp = Math.max(2, Math.min(sp, 3)); p.span = sp; if (sum + sp > 6) fl(); row.push(p); sum += sp; if (sum === 6) fl() }); fl();
    var cap = { list: 6, timeline: 6, bars: 8, kpis: 6, checklist: 8, donut: 5 }; out.forEach(function (p) { if (p.items && cap[p.type]) p.items = p.items.slice(0, cap[p.type]); if (p.steps) p.steps = p.steps.slice(0, 5); if (p.points) p.points = p.points.slice(-12) }); return out }
  function tone(t) { return { good: 'var(--ais-good)', watch: 'var(--ais-watch)', risk: 'var(--ais-risk)' }[t] || 'var(--ais-ink)' }
  function panel(p) {
    var sp = [2, 3, 4, 5, 6].indexOf(+p.span) >= 0 ? +p.span : 3, h = '<section class="aisp t-' + E(p.type) + '" style="grid-column:span ' + sp + ';--t:' + tone(p.tone) + '">' + (p.title ? '<h3>' + E(p.title) + '</h3>' : '');
    var I = p.items || [];
    if (p.type === 'hero') h += '<div class="big">' + E(p.big) + '</div><div class="lab">' + E(p.label) + '</div><div class="sub">' + E(p.sub) + '</div>';
    else if (p.type === 'kpis') h += '<div class="kp">' + I.map(function (k) { return '<div style="--t:' + tone(k.tone) + '"><b>' + E(k.value) + '</b><small>' + E(k.label) + '</small></div>' }).join('') + '</div>';
    else if (p.type === 'bars') { var mx = Math.max.apply(null, I.map(function (b) { return +b.max || +b.value || 1 })); h += I.map(function (b) { var w = Math.max(2, Math.min(100, (+b.value || 0) / (+b.max || mx || 1) * 100)); return '<div class="br"><span>' + E(b.label) + '</span><i><u style="width:' + w + '%;background:' + tone(b.tone || p.tone) + '"></u></i><em>' + E(b.value) + '</em></div>' }).join('') }
    else if (p.type === 'donut') { var tot = I.reduce(function (a, b) { return a + (+b.value || 0) }, 0) || 1, a0 = 0, cols = ['var(--ais-good)', 'var(--ais-risk)', 'var(--ais-watch)', '#5b8def', 'var(--ais-mut)'], g = I.map(function (b, i) { var a1 = a0 + (+b.value || 0) / tot * 360, r = cols[i % 5] + ' ' + a0 + 'deg ' + a1 + 'deg'; a0 = a1; return r }).join(','); h += '<div class="dn"><div class="ring aisring" style="background:conic-gradient(' + g + ')"><span>' + Math.round(tot) + '</span></div><ul>' + I.map(function (b, i) { return '<li><i style="background:' + cols[i % 5] + '"></i>' + E(b.label) + ' <b>' + E(b.value) + '</b></li>' }).join('') + '</ul></div>' }
    else if (p.type === 'timeline') h += '<ol class="tl">' + I.map(function (t) { return '<li style="--t:' + tone(t.tone) + '"><time>' + E(t.date) + '</time><span>' + E(t.t) + '</span></li>' }).join('') + '</ol>';
    else if (p.type === 'list') h += '<ul class="ls">' + I.map(function (t) { return '<li style="--t:' + tone(t.tone) + '"><b>' + E(t.t) + '</b><small>' + E(t.s) + '</small></li>' }).join('') + '</ul>';
    else if (p.type === 'checklist') h += '<ul class="ck">' + I.map(function (t) { return '<li class="' + (t.done ? 'y' : '') + '"><i>' + (t.done ? '✓' : '') + '</i>' + E(t.t) + '</li>' }).join('') + '</ul>';
    else if (p.type === 'plan') h += '<ol class="pl">' + (p.steps || []).map(function (t, i) { return '<li><i>' + (i + 1) + '</i><span><b>' + E(t.t) + '</b><small>' + E([t.who, t.when].filter(Boolean).join(' · ')) + '</small></span></li>' }).join('') + '</ol>';
    else if (p.type === 'gauge') { var gv = +p.value || 0, gm = +p.max || 100, f = Math.max(0, Math.min(1, gv / gm)), A = Math.PI * (1 - f), gx = 50 + 40 * Math.cos(A), gy = 50 - 40 * Math.sin(A); h += '<svg class="gg" viewBox="0 0 100 58"><path d="M10 50 A40 40 0 0 1 90 50" fill="none" stroke="var(--ais-line)" stroke-width="9" stroke-linecap="round"/><path d="M10 50 A40 40 0 0 1 ' + gx.toFixed(1) + ' ' + gy.toFixed(1) + '" fill="none" stroke="' + tone(p.tone || 'neutral').replace('var(--ais-ink)', 'var(--ais-acc)') + '" stroke-width="9" stroke-linecap="round"/></svg><div class="ggv">' + E(p.value) + '</div><div class="ggl">' + E(p.label) + '</div>' }
    else if (p.type === 'line') { var Pt = p.points || [], ys = Pt.map(function (q) { return +q.y || 0 }), y0 = Math.min.apply(null, ys.concat([0])), y1 = Math.max.apply(null, ys.concat([1])), W = 300, H = 90, xs = function (i) { return Pt.length < 2 ? W / 2 : 6 + i * (W - 12) / (Pt.length - 1) }, yv = function (v) { return H - 8 - (v - y0) / ((y1 - y0) || 1) * (H - 20) }, pts = Pt.map(function (q, i) { return xs(i).toFixed(1) + ',' + yv(+q.y || 0).toFixed(1) }).join(' ');
      h += Pt.length ? '<svg class="ln" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><polygon points="6,' + H + ' ' + pts + ' ' + (W - 6) + ',' + H + '" fill="color-mix(in srgb,var(--ais-acc) 14%,transparent)"/><polyline points="' + pts + '" fill="none" stroke="var(--ais-acc)" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg><div class="lnx"><span>' + E(Pt[0].x) + '</span><b>' + E(Pt[Pt.length - 1].y) + (p.unit ? ' ' + E(p.unit) : '') + '</b><span>' + E(Pt[Pt.length - 1].x) + '</span></div>' : '' }
    else h += '<p>' + E(p.text) + '</p>';
    return h + '</section>';
  }
  var CSS = '<style id="aiscss">#aisr{--ais-ink:var(--ink);--ais-mut:color-mix(in srgb,var(--ink) 45%,transparent);--ais-good:#1f9d55;--ais-watch:#e69a14;--ais-risk:#e5484d;--ais-card:var(--glass);--ais-line:var(--line)}' +
    '#aisr .aish{display:flex;align-items:flex-end;gap:14px;flex-wrap:wrap;margin:4px 0 14px}#aisr .aish h2{margin:0;font-size:30px;line-height:1.15;letter-spacing:-.03em;max-width:46ch}#aisr .aish small{display:block;font-size:12px;opacity:.65;margin-bottom:4px}#aisr .aish .sp{flex:1}' +
    '#aisr .mood{display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--ais-acc);box-shadow:0 0 0 6px color-mix(in srgb,var(--ais-acc) 18%,transparent);margin-inline-end:10px;vertical-align:middle}' +
    '#aisr .aisg{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;align-items:stretch}#aisr .aisp{background:var(--ais-card);border:1px solid var(--ais-line);border-radius:18px;padding:14px 16px;min-width:0;position:relative;overflow:hidden;display:flex;flex-direction:column;max-height:340px}#aisr .aisp>*:not(h3){min-height:0}#aisr .aisp>ul,#aisr .aisp>ol{overflow:auto;margin:0}#aisr .aisp b,#aisr .aisp small,#aisr .aisp span{overflow-wrap:anywhere}#aisr .ls li small,#aisr .tl li span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#aisr .kp{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(96px,1fr))!important;gap:8px!important}#aisr .gg{width:100%;max-width:170px;margin:4px auto 0;display:block}#aisr .ggv{text-align:center;font-size:24px;font-weight:800;margin-top:-6px}#aisr .ggl{text-align:center;font-size:12px;color:var(--ais-mut)}#aisr .ln{width:100%;height:90px;display:block}#aisr .lnx{display:flex;justify-content:space-between;font-size:11.5px;color:var(--ais-mut);margin-top:4px}#aisr .lnx b{color:var(--ais-ink);font-size:14px}#aisr .t-kpis,#aisr .t-hero,#aisr .t-gauge{justify-content:center}#aisr .dn .aisring{width:112px!important;height:112px!important;min-width:112px;max-width:112px;padding:0!important;margin:0!important;transform:none!important;border:0!important;box-sizing:border-box!important;flex:none}#aisr .dn{display:flex;align-items:center;gap:14px}#aisr .tl{display:block!important}#aisr .tl li{display:block!important;width:auto!important}#aisr .tl li time{display:block;font-size:11.5px;color:var(--ais-mut)}@media(max-width:900px){#aisr .aisg{grid-template-columns:repeat(2,minmax(0,1fr))}#aisr .aisp{grid-column:span 2!important}}' +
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
      '<div class="aisg" style="--ais-acc:' + acc + '">' + pack(o.panels.slice(0, 10)).map(panel).join('') + '</div>';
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
    return CSS + '<div id="aisr" class="aism"><p class="aismh"><span class="mood"></span>' + E(c.headline) + '</p><div class="aisg" style="--ais-acc:' + acc + '">' + pack(c.panels.slice(0, 8)).map(panel).join('') + '</div></div>';
  }
  window.VXAIS = { phone: phone, ui: ui, gen: gen, local: local, snapshot: snapshot };
})();
