/* VERTEX msp-bi · Schedule understanding (VX-090).
   Any schedule, any WBS habit: this module works out what the file means before the dashboard uses it.
   1. Columns: header names are matched loosely (case, spaces, Persian/Arabic letter forms, extra words such as «(planned)»),
      with a wide synonym list. When Name / Start / Finish still cannot be found, the person maps the columns once in a small
      dialog (the AI pre-fills it); the mapping is remembered for that header layout.
   2. WBS levels: for every level the module looks at the names (trade words, location words such as floor/level/block,
      repetition across parents) and decides what the level means: work group, activity, location, phase or other.
      It asks the AI for a second opinion, and asks the person when the two disagree or confidence is low.
   3. The person's answer (or the confident automatic one) is saved per project in cloud doc «msp-struct» and used by the
      dashboard, AI Planner and Project data as the project's «main level».
   API: VXSTRUCT.main(code) → level number (1 = top), VXSTRUCT.get(code), VXSTRUCT.review(code), VXSTRUCT.analyse(P). */
(function () {
  'use strict';
  if (window.VXSTRUCT) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) };

  /* ── 1. columns ── */
  var SYN = {
    wbs: ['wbs', 'wbs code', 'outline number', 'code', 'id', 'activity id', 'task id', 'کد', 'کد wbs', 'کد فعالیت', 'شماره', 'ردیف'],
    n: ['name', 'task name', 'activity name', 'activity', 'task', 'description', 'activity description', 'title', 'item', 'work item', 'نام', 'نام فعالیت', 'عنوان', 'عنوان فعالیت', 'شرح', 'شرح فعالیت', 'فعالیت', 'شرح کار'],
    s: ['start', 'start date', 'planned start', 'begin', 'from', 'early start', 'scheduled start', 'شروع', 'تاریخ شروع', 'شروع برنامه', 'شروع برنامه‌ای', 'از تاریخ'],
    f: ['finish', 'end', 'end date', 'finish date', 'planned finish', 'due', 'due date', 'to', 'early finish', 'scheduled finish', 'پایان', 'تاریخ پایان', 'خاتمه', 'پایان برنامه', 'پایان برنامه‌ای', 'تا تاریخ'],
    bs: ['baseline start', 'bl start', 'original start', 'شروع مبنا', 'شروع اولیه', 'شروع برنامه اولیه'],
    bf: ['baseline finish', 'bl finish', 'original finish', 'پایان مبنا', 'پایان اولیه', 'پایان برنامه اولیه'],
    p: ['% complete', 'percent complete', '% done', 'progress', 'progress %', 'physical % complete', 'درصد پیشرفت', 'پیشرفت', '% تکمیل', 'درصد تکمیل', 'درصد'],
    wt: ['weight', 'weight factor', 'وزن', 'ضریب وزنی'],
    du: ['duration', 'original duration', 'مدت', 'مدت زمان', 'مدت (روز)'],
    lv: ['outline level', 'level', 'wbs level', 'سطح'],
    res: ['resource names', 'resources', 'responsible', 'owner', 'منابع', 'مسئول'],
    pred: ['predecessors', 'predecessor', 'پیشنیاز', 'پیش‌نیاز'],
    sum: ['summary', 'is summary', 'خلاصه'],
    crit: ['critical', 'بحرانی']
  };
  function norm(h) { return String(h == null ? '' : h).toLowerCase().replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[‌‏_\-–—:.()\[\]]/g, ' ').replace(/\s+/g, ' ').trim() }
  /* best column for field k in header row H (already lower-cased by the parser) */
  function fuzzy(H, k) {
    var L = (SYN[k] || []).map(norm), best = -1, score = 0;
    H.forEach(function (h, i) { var x = norm(h); if (!x) return; L.forEach(function (a) { var sc = x === a ? 3 : (x.indexOf(a) === 0 || x.slice(-a.length) === a) && a.length > 2 ? 2 : (a.length > 3 && x.indexOf(a) >= 0 ? 1 : 0);
      if (k === 's' && /actual|واقعی|baseline|مبنا|اولیه/.test(x)) sc = 0; if (k === 'f' && /actual|واقعی|baseline|مبنا|اولیه/.test(x)) sc = 0; if (k === 'n' && /code|id|کد/.test(x) && x !== a) sc = 0;
      if (sc > score) { score = sc; best = i } }) });
    return best;
  }
  var MAPK = 'vxColMap'; function sig(H) { return H.map(norm).join('|') }
  function saved(H) { try { var M = JSON.parse(localStorage.getItem(MAPK) || '{}'); return M[sig(H)] || null } catch (e) { return null } }
  function remember(H, m) { try { var M = JSON.parse(localStorage.getItem(MAPK) || '{}'); M[sig(H)] = m; localStorage.setItem(MAPK, JSON.stringify(M)) } catch (e) { } }

  /* ── 2. WBS levels ── */
  var TRADE = /اسکلت|بتن|قالب|آرماتور|میلگرد|فونداسیون|پی|دیوار|بلوک|آجر|سفت|نازک|گچ|سیمان|اندود|کاشی|سرامیک|سنگ|نقاشی|رنگ|عایق|ایزوگام|تاسیسات|تأسیسات|برق|مکانیک|لوله|کانال|نما|درب|پنجره|چهار ?چوب|کف|سقف کاذب|فوم|خاک|گود|نخاله|تخریب|تجهیز|structur|concrete|formwork|rebar|masonry|block|brick|plaster|tile|ceramic|stone|paint|insulat|waterproof|mep|electric|mechanic|plumb|hvac|facade|door|window|floor|ceiling|earth|excavat|demoli|mobili|finish/i;
  var PLACE = /طبقه|طبقات|تراز|بلوک|زون|واحد|بام|پشت ?بام|زیرزمین|همکف|پیلوت|لابی|محوطه|ساختمان|سطح ?[-+]?\d|سقف (اول|دوم|سوم|چهارم|پنجم|ششم|هفتم|هشتم|\d)|floor|level ?[-+]?\d|storey|story|block|zone|unit|roof|basement|ground|lobby|building|tower|wing|area [a-z0-9]|\b[bl]\d\b|[-+]\d\b/i;
  var PHASE = /فاز|مرحله|طراحی|خرید|تدارکات|اجرا|تحویل|راه ?اندازی|مجوز|phase|stage|design|procure|construction|handover|commission|permit|engineering/i;
  var ROLES = { group: 'Work group (e.g. Structure, Finishing, MEP)', activity: 'Activity / trade (e.g. Formwork, Concrete, Tiling)', location: 'Location (floor, level, block, zone)', phase: 'Phase (design, procurement, construction)', other: 'Other / mixed' };
  /* user-facing level 1 = the first real WBS level. A single project summary row on top (WBS 0, or one row covering everything)
     is not a level. Parser depth d is converted: level = d - base + 1. */
  function base(P) { var T = (P.tasks || []).filter(function (t) { return t.d != null && t.d >= 0 }); if (!T.length) return 0; var mn = Math.min.apply(null, T.map(function (t) { return t.d })), top = T.filter(function (t) { return t.d === mn });
    if (top.length === 1 && (top[0].w === '0' || top[0].sum || T.length > 1) && T.some(function (t) { return t.d > mn })) return mn + 1; return mn }
  function levels(P) {
    var b0 = base(P), by = {}; (P.tasks || []).forEach(function (t) { if (t.d != null && t.d >= b0) { var L = t.d - b0 + 1; (by[L] = by[L] || []).push(t) } });
    return Object.keys(by).map(Number).sort(function (a, b) { return a - b }).map(function (L) {
      var T = by[L], names = T.map(function (t) { return String(t.n || '').trim() }), uniq = {}, n = names.length; names.forEach(function (x) { uniq[x.replace(/\d+/g, '#')] = (uniq[x.replace(/\d+/g, '#')] || 0) + 1 });
      var rep = n ? 1 - Object.keys(uniq).length / n : 0, tr = names.filter(function (x) { return TRADE.test(x) }).length / (n || 1), pl = names.filter(function (x) { return PLACE.test(x) }).length / (n || 1), ph = names.filter(function (x) { return PHASE.test(x) }).length / (n || 1);
      var sc = { location: pl * 1.2 + rep * 0.6, activity: tr * 1.0 + (rep > 0.3 ? 0.1 : 0), group: tr * 0.6 + (n <= 14 ? 0.35 : 0) + (L === 1 ? 0.25 : 0), phase: ph * 1.1 + (L === 1 ? 0.1 : 0), other: 0.15 };
      if (L > 1 && sc.group > 0) sc.group -= 0.25 * (L - 1);
      var role = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a] })[0], top = sc[role], second = Object.keys(sc).map(function (k) { return sc[k] }).sort(function (a, b) { return b - a })[1];
      var sample = Object.keys(uniq).slice(0, 8).map(function (x) { return x.replace(/#/g, 'n') });
      return { L: L, n: n, rep: Math.round(rep * 100), trade: Math.round(tr * 100), place: Math.round(pl * 100), role: role, conf: Math.max(0, Math.min(1, (top - second) * 1.6 + (top > 0.6 ? 0.2 : 0))), sample: names.filter(function (x, i, a) { return a.indexOf(x) === i }).slice(0, 8) };
    });
  }
  function pickMain(LV) { var g = LV.filter(function (x) { return x.role === 'group' })[0] || LV.filter(function (x) { return x.role === 'activity' })[0] || LV.filter(function (x) { return x.role === 'phase' })[0] || LV[0]; return g ? g.L : 1 }
  function analyse(P) { var LV = levels(P), main = pickMain(LV), conf = LV.length ? Math.min.apply(null, LV.slice(0, 3).map(function (x) { return x.conf })) : 0; return { levels: LV, main: main, conf: conf } }

  /* ── storage (cloud doc «msp-struct», namespaced per company by VX_CLOUD) ── */
  var ST = { t: 0, p: {} }, loaded = false;
  function load() { if (loaded || !window.VX_CLOUD) return Promise.resolve(ST); loaded = true; return Promise.resolve(VX_CLOUD.ready).then(function () { return VX_CLOUD.getDoc('msp-struct') }).then(function (d) { if (d && d.p) ST = d; try { localStorage.setItem('vxStruct', JSON.stringify(ST)) } catch (e) { } return ST }).catch(function () { return ST }) }
  try { var c0 = JSON.parse(localStorage.getItem('vxStruct') || 'null'); if (c0 && c0.p) ST = c0 } catch (e) { }
  function save(code, rec) { ST.p[code] = rec; ST.t = Date.now(); try { localStorage.setItem('vxStruct', JSON.stringify(ST)) } catch (e) { }
    if (window.VX_CLOUD) Promise.resolve(VX_CLOUD.getDoc('msp-struct')).then(function (d) { var m = (d && d.p) || {}; m[code] = rec; return VX_CLOUD.putDoc('msp-struct', { t: Date.now(), p: m }, d ? d.t || 0 : 0) }).catch(function () { });
    try { if (typeof window.vxStructChanged === 'function') window.vxStructChanged(code) } catch (e) { } }

  /* ── AI second opinion ── */
  function aiOpinion(P, LV) {
    if (!(window.VXAI && VXAI.ask)) return Promise.resolve(null);
    var q = 'A construction schedule has these WBS levels. For each level decide what it represents: "group" (broad work group such as Structure, Finishing, MEP), "activity" (a specific trade or task such as formwork, concrete, tiling), "location" (floor, level, block, zone, unit), "phase" (design, procurement, construction) or "other". Then choose which level should be the project\'s main activities for a management dashboard (the level a manager tracks progress and delay by).\n'
      + LV.map(function (x) { return 'Level ' + x.L + ' (' + x.n + ' items): ' + x.sample.join(' ; ') }).join('\n') + '\nAnswer JSON only: {"levels":{"1":"group",...},"main":1,"why":"one short sentence in English"}';
    return VXAI.ask(q, 'You are a construction planning expert who reads MS Project and Primavera schedules in English and Persian.', { raw: true, max: 400 }).then(function (a) { var m = String(a || '').match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null }).catch(function () { return null });
  }

  /* ── review dialog ── */
  var CSS = '.vxst-bg{position:fixed;inset:0;z-index:9999;background:rgba(10,14,25,.45);display:grid;place-items:center;padding:16px}.vxst{width:min(760px,100%);max-height:calc(100svh - 32px);overflow:auto;border-radius:20px;background:var(--glass2,#fff);color:var(--ink,#141a2b);border:1px solid var(--line,#ddd);box-shadow:0 24px 70px rgba(0,0,0,.25);padding:18px 20px;backdrop-filter:blur(20px)}html[data-theme=dark] .vxst{background:#141a26}'
    + '.vxst h2{margin:0 0 4px;font-size:19px}.vxst p{margin:0 0 12px;font-size:13px;opacity:.75}.vxst .lv{display:grid;grid-template-columns:70px minmax(0,1fr) 230px;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--line,#eee)}.vxst .lv b{font-size:13px}.vxst .lv small{display:block;font-size:12px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.vxst select{width:100%;height:34px;border-radius:10px;border:1px solid var(--line,#ddd);background:transparent;color:inherit;padding:0 8px}.vxst .mn{display:flex;align-items:center;gap:6px;font-size:12px;margin-top:4px}.vxst .ai{padding:10px 12px;border-radius:12px;background:rgba(91,140,255,.1);font-size:12.5px;margin:6px 0 10px}.vxst .q{color:#b54708;font-weight:600}'
    + '.vxst .row{display:flex;gap:8px;justify-content:flex-end;margin-top:14px}.vxst button{height:36px;padding:0 16px;border-radius:999px;border:1px solid var(--line,#ddd);background:transparent;color:inherit;cursor:pointer;font:inherit}.vxst button.p{background:#5b8cff;color:#fff;border-color:transparent;font-weight:600}'
    + '@media(max-width:640px){.vxst .lv{grid-template-columns:1fr}}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  function projOf(code) { try { var L = (window.VX_TASKS ? [] : []); var X = window.VX_DATA && VX_DATA(); } catch (e) { } return (window.__vxP && window.__vxP(code)) || null }
  function review(code, P0, why) {
    var P = P0 || projOf(code); if (!P) return Promise.resolve(null);
    var A = analyse(P), cur = ST.p[code];
    return new Promise(function (res) {
      var bg = document.createElement('div'); bg.className = 'vxst-bg'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true');
      var role = function (x) { return cur && cur.levels && cur.levels[x.L] || x.role };
      var main = cur ? cur.main : A.main;
      bg.innerHTML = '<div class="vxst"><h2>How is this schedule organised?</h2><p>' + esc(P.name || code) + ' · ' + (P.tasks || []).length + ' rows. ' + (why || 'Each WBS level can mean something different in every company. Check what each level is, and which one the dashboard should treat as the main activities.') + '</p><div class="ai" id="vxstAi">Asking the AI for a second opinion…</div>'
        + A.levels.slice(0, 6).map(function (x) { return '<div class="lv" data-l="' + x.L + '"><b>Level ' + x.L + '<small>' + x.n + ' items</small></b><div><small title="' + esc(x.sample.join(' · ')) + '">' + esc(x.sample.join(' · ')) + '</small>' + (x.conf < 0.35 ? '<small class="q">Not sure — please check</small>' : '') + '</div><div><select data-role="' + x.L + '">' + Object.keys(ROLES).map(function (k) { return '<option value="' + k + '"' + (role(x) === k ? ' selected' : '') + '>' + ROLES[k] + '</option>' }).join('') + '</select><label class="mn"><input type="radio" name="vxmain" value="' + x.L + '"' + (main === x.L ? ' checked' : '') + '> Main activities for the dashboard</label></div></div>' }).join('')
        + '<div class="row"><button type="button" data-x>Later</button><button type="button" class="p" data-ok>Save</button></div></div>';
      document.body.appendChild(bg);
      aiOpinion(P, A.levels.slice(0, 6)).then(function (o) { var box = bg.querySelector('#vxstAi'); if (!box) return; if (!o || !o.levels) { box.textContent = 'AI not available right now — the suggestion below comes from reading the activity names.'; return }
        var diff = A.levels.slice(0, 6).filter(function (x) { return o.levels[x.L] && o.levels[x.L] !== role(x) });
        box.innerHTML = '<b>AI:</b> ' + esc(o.why || '') + (diff.length ? ' <span class="q">The AI reads ' + diff.map(function (x) { return 'level ' + x.L + ' as ' + o.levels[x.L] }).join(', ') + ' — choose what is right.</span>' : ' It agrees with the suggestion.');
        if (!cur) { A.levels.slice(0, 6).forEach(function (x) { if (o.levels[x.L] && x.conf < 0.35) { var s = bg.querySelector('[data-role="' + x.L + '"]'); if (s) s.value = o.levels[x.L] } }); if (o.main && A.conf < 0.35) { var r = bg.querySelector('input[name=vxmain][value="' + o.main + '"]'); if (r) r.checked = true } } });
      bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('[data-x]')) { bg.remove(); res(null); return }
        if (e.target.closest('[data-ok]')) { var lv = {}; [].forEach.call(bg.querySelectorAll('select[data-role]'), function (s) { lv[s.dataset.role] = s.value }); var mr = bg.querySelector('input[name=vxmain]:checked'); var rec = { levels: lv, main: mr ? +mr.value : A.main, by: 'user', t: Date.now() }; save(code, rec); bg.remove(); res(rec) } });
    });
  }
  /* after a file is read: confident → saved silently; unsure → ask (once per project) */
  function onImport(P) {
    if (!P || !P.code) return; load().then(function () { if (ST.p[P.code]) return; var A = analyse(P); var lv = {}; A.levels.forEach(function (x) { lv[x.L] = x.role });
      if (A.conf >= 0.35 && A.levels.length) save(P.code, { levels: lv, main: A.main, by: 'auto', conf: Math.round(A.conf * 100) / 100, t: Date.now() });
      else setTimeout(function () { review(P.code, P, 'We could not tell for sure what each WBS level of this schedule means.') }, 600) });
  }
  /* column mapping dialog when Name/Start/Finish are not found */
  function mapColumns(rows, file) {
    var hi = 0, best = -1; rows.slice(0, 20).forEach(function (r, i) { var n = (r || []).filter(function (x) { return x != null && String(x).trim() && isNaN(+x) }).length; if (n > best) { best = n; hi = i } });
    var H = (rows[hi] || []).map(function (x) { return String(x == null ? '' : x) }), sample = rows.slice(hi + 1, hi + 4);
    var F = [['n', 'Activity name', 1], ['s', 'Start', 1], ['f', 'Finish', 1], ['wbs', 'WBS / code', 0], ['p', '% complete', 0], ['bs', 'Baseline start', 0], ['bf', 'Baseline finish', 0], ['wt', 'Weight', 0], ['du', 'Duration', 0], ['lv', 'Outline level', 0]];
    return new Promise(function (res) {
      var bg = document.createElement('div'); bg.className = 'vxst-bg';
      var opt = function (k) { var g = fuzzy(H.map(function (h) { return h.toLowerCase() }), k); return '<option value="">—</option>' + H.map(function (h, i) { return h.trim() ? '<option value="' + i + '"' + (g === i ? ' selected' : '') + '>' + esc(h) + (sample[0] && sample[0][i] != null ? ' · e.g. ' + esc(String(sample[0][i]).slice(0, 24)) : '') + '</option>' : '' }).join('') };
      bg.innerHTML = '<div class="vxst"><h2>Which column is which?</h2><p>' + esc(file || '') + ': the columns could not be recognised automatically. Choose them once; files with the same columns are read automatically next time.</p><div class="ai" id="vxcAi">Asking the AI…</div>'
        + F.map(function (f) { return '<div class="lv" style="grid-template-columns:160px 1fr"><b>' + f[1] + (f[2] ? ' *' : '') + '</b><select data-k="' + f[0] + '">' + opt(f[0]) + '</select></div>' }).join('') + '<div class="row"><button type="button" data-x>Cancel</button><button type="button" class="p" data-ok>Read the file</button></div></div>';
      document.body.appendChild(bg);
      if (window.VXAI && VXAI.ask) VXAI.ask('Spreadsheet header: ' + JSON.stringify(H) + '\nFirst rows: ' + JSON.stringify(sample) + '\nWhich column index holds each field of a construction schedule? Fields: n (activity name), s (start date), f (finish date), wbs (WBS code), p (% complete), bs (baseline start), bf (baseline finish), wt (weight), du (duration), lv (outline level). JSON only: {"n":0,"s":3,...} using -1 when absent.', 'You read schedules from Excel in English or Persian.', { raw: true, max: 200 })
        .then(function (a) { var m = String(a || '').match(/\{[\s\S]*\}/), j = m ? JSON.parse(m[0]) : null, box = bg.querySelector('#vxcAi'); if (!j) { if (box) box.textContent = 'AI not available — choose the columns below.'; return } Object.keys(j).forEach(function (k) { var s = bg.querySelector('select[data-k="' + k + '"]'); if (s && j[k] >= 0 && !s.value) s.value = String(j[k]) }); if (box) box.textContent = 'The AI filled in its best guess. Check and press «Read the file».' }).catch(function () { var box = bg.querySelector('#vxcAi'); if (box) box.textContent = 'AI not available — choose the columns below.' });
      else bg.querySelector('#vxcAi').textContent = 'Choose the columns below.';
      bg.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) { bg.remove(); res(null); return }
        if (e.target.closest('[data-ok]')) { var m = { hi: hi }; [].forEach.call(bg.querySelectorAll('select[data-k]'), function (s) { if (s.value !== '') m[s.dataset.k] = +s.value }); if (m.n == null || m.s == null || m.f == null) { alertBox(bg, 'Activity name, Start and Finish are needed.'); return } remember(H.map(function (h) { return h.trim().toLowerCase() }), m); bg.remove(); res(m) } });
    });
  }
  function alertBox(bg, t) { var a = bg.querySelector('#vxcAi'); if (a) { a.textContent = t; a.style.background = 'rgba(240,68,56,.12)' } }

  window.VXSTRUCT = {
    fuzzy: fuzzy, saved: saved, mapColumns: mapColumns, analyse: analyse, review: review, onImport: onImport, load: load, ROLES: ROLES,
    get: function (code) { return ST.p[String(code)] || null },
    main: function (code) { var r = ST.p[String(code)]; return r && r.main ? +r.main : 1 },
    /* parser depth (t.d) of the main level for project P; without a saved choice the dashboard keeps its old behaviour (d === 1) */
    mainD: function (P) { if (!P) return 1; var r = ST.p[String(P.code)]; if (!r || !r.main) return 1; return base(P) + (+r.main) - 1 },
    base: base,
    roleOf: function (code, L) { var r = ST.p[String(code)]; return r && r.levels ? r.levels[L] || '' : '' }
  };
  load();
})();
