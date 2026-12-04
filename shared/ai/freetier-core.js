/* VERTEX · AI II — free-tier (freellmapi) catalogue and live check, shared by the control-panel tab (admin/freetier.js)
   and the AI platform tab (shared/ai/tabs.js). window.VXFREE = { CAT, rows(providers), check(row) → Promise<{st, label, note}> }.
   st: 'ok' | 'q' (quota used up) | 'bad' | 'none' (not added yet). Providers come from cloud doc ai-config (tier 'owner' = Danial only). */
(function () {
  'use strict';
  if (window.VXFREE) return;
  var CU = 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev';
  /* [match in base URL, name, base, model, sign-up page, needs key] */
  var CAT = [
    ['cerebras.ai', 'Cerebras', 'https://api.cerebras.ai/v1', 'gpt-oss-120b', 'https://cloud.cerebras.ai', 1],
    ['groq.com', 'Groq', 'https://api.groq.com/openai/v1', 'llama-3.3-70b-versatile', 'https://console.groq.com/keys', 1],
    ['generativelanguage.googleapis.com', 'Google Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai', 'gemini-2.0-flash', 'https://aistudio.google.com/apikey', 1],
    ['mistral.ai', 'Mistral', 'https://api.mistral.ai/v1', 'mistral-small-latest', 'https://console.mistral.ai/api-keys', 1],
    ['openrouter.ai', 'OpenRouter (free models)', 'https://openrouter.ai/api/v1', 'openai/gpt-oss-120b:free', 'https://openrouter.ai/keys', 1],
    ['models.github.ai', 'GitHub Models', 'https://models.github.ai/inference', 'openai/gpt-4o-mini', 'https://github.com/settings/tokens', 1],
    ['nvidia.com', 'NVIDIA NIM', CU + '/relay/integrate.api.nvidia.com/v1', 'meta/llama-3.3-70b-instruct', 'https://build.nvidia.com', 1],
    ['bigmodel.cn', 'Zhipu GLM', 'https://open.bigmodel.cn/api/paas/v4', 'glm-4-flash', 'https://open.bigmodel.cn', 1],
    ['llm7.io', 'LLM7', 'https://api.llm7.io/v1', 'gpt-4o-mini', '', 0]
  ];
  var dec = function (k) { try { return k ? atob(k).split('').reverse().join('') : '' } catch (e) { return '' } };
  function add(R, p, link) {
    var ks = String(dec(p.k)).split(/[\s,;]+/).filter(Boolean); if (!ks.length) ks = [''];
    ks.forEach(function (k, n) { R.push({ name: p.name + (ks.length > 1 ? ' #' + (n + 1) : ''), base: String(p.base).replace(/\/+$/, ''), model: p.model, k: k, id: ks.length > 1 ? p.id + '#' + (n + 1) : p.id, rpd: +p.rpd || 0, link: link, added: true }) });
  }
  /* one row per key; catalogue services without a Danial-only entry appear as "not added yet" */
  function rows(prov) {
    var R = [], used = {}; prov = prov || [];
    CAT.forEach(function (c) {
      var mine = prov.filter(function (p) { return p.tier === 'owner' && p.on !== false && p.base && p.base.indexOf(c[0]) >= 0 });
      if (!mine.length) { R.push({ name: c[1], base: c[2], model: c[3], k: '', id: '', rpd: 0, link: c[4], added: false, needKey: !!c[5] }); return }
      mine.forEach(function (p) { used[p.id] = 1; add(R, p, c[4]) });
    });
    prov.forEach(function (p) { if (p.tier === 'owner' && p.on !== false && !used[p.id]) add(R, p, '') });
    return R;
  }
  function check(r) {
    if (!r.added) return Promise.resolve({ st: 'none', label: 'Not added yet', note: r.needKey ? 'Needs a free key' : 'No key needed — add it in the AI tab' });
    if (!r.k) return Promise.resolve({ st: 'bad', label: '✗ No key', note: 'Add a key in the AI tab' });
    var t0 = performance.now();
    return fetch(r.base + '/chat/completions', { method: 'POST', headers: { Authorization: 'Bearer ' + r.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: r.model, max_tokens: 8, messages: [{ role: 'user', content: 'ok' }] }) })
      .then(function (x) { return x.json().catch(function () { return {} }).then(function (j) { if (!x.ok) throw new Error((j.error && (j.error.message || j.error)) || ('HTTP ' + x.status)); return j }) })
      .then(function () { return { st: 'ok', label: '✓ Working', note: Math.round(performance.now() - t0) + ' ms' } })
      .catch(function (e) { var m = String(e.message || e);
        if (/quota|exhaust|insufficient|credit|rate.?limit|billing|\b402\b|\b429\b|free tier|daily/i.test(m)) return { st: 'q', label: '⚠ Quota used up', note: 'Comes back by itself later' };
        if (/host-not-allowed/.test(m)) return { st: 'bad', label: '✗ Relay not deployed', note: 'Redeploy cloud/worker.js 1.6.0' };
        if (/invalid|not valid|unauthor|\b401\b|\b403\b/i.test(m)) return { st: 'bad', label: '✗ Wrong key', note: '' };
        if (/Failed to fetch|NetworkError|Load failed/.test(m)) return { st: 'bad', label: '✗ Unreachable', note: 'Network or browser block (CORS)' };
        return { st: 'bad', label: '✗ Not working', note: m.slice(0, 80) } });
  }
  window.VXFREE = { CAT: CAT, rows: rows, check: check };
})();
