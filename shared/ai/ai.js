// VERTEX local AI — floating icon + rail button + chat panel.
// The model runs in a Web Worker on the user's device. Nothing is sent to any server.
(function () {
  if (window.__vxAI) return; window.__vxAI = 1;
  const htok = () => { try { return localStorage.getItem('hub.token') || ''; } catch (e) { return ''; } };
  const VIAHUB = !/github\.io$/i.test(location.hostname) && location.protocol !== 'file:';
  const BASE = new URL('./', document.currentScript ? document.currentScript.src : location.href).href;
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z"/><path d="M19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z"/><path d="M5 15l.6 1.4L7 17l-1.4.6L5 19l-.6-1.4L3 17l1.4-.6z"/></svg>';

  const css = `
#vxaiFab{position:fixed;left:16px;bottom:16px;z-index:9998;width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;color:#fff;
 background:linear-gradient(135deg,#1b6f52,#2f78c4);box-shadow:0 6px 18px rgba(20,40,40,.22);display:grid;place-items:center;transition:transform .2s}
#vxaiFab:hover{transform:scale(1.06)}#vxaiFab svg{width:21px;height:21px}
#vxaiFab.busy::after{content:'';position:absolute;inset:-3px;border-radius:50%;border:2px solid transparent;border-top-color:#f2b230;animation:vxspin 1s linear infinite}
@keyframes vxspin{to{transform:rotate(360deg)}}@keyframes vxpulse{50%{box-shadow:0 0 0 6px rgba(214,71,59,.18)}}
.rail .vxai svg{width:20px;height:20px}
#vxai{position:fixed;left:16px;bottom:70px;z-index:9999;width:min(340px,calc(100vw - 32px));height:min(480px,calc(100vh - 100px));display:none;flex-direction:column;
 background:var(--card,#fff);color:var(--ink,#14181a);border-radius:16px;box-shadow:0 12px 36px rgba(0,0,0,.16);overflow:hidden;font:inherit;font-size:12px;direction:ltr;border:1px solid rgba(127,127,127,.14)}
html[dir=rtl] #vxai{direction:rtl}
#vxai.open{display:flex}
#vxai .side,#vxai .sideb{display:none}
#vxai.full{flex-direction:column;padding-inline-start:290px}
#vxai.full .side{display:flex;flex-direction:column;position:absolute;inset-inline-start:0;top:0;bottom:0;width:290px;background:color-mix(in srgb,var(--ink,#14181a) 4%,var(--card,#fff));border-inline-end:1px solid rgba(127,127,127,.16);padding:12px;box-sizing:border-box;gap:8px;z-index:3}
#vxai.full .sideb{display:none}
#vxai .side .nw{display:flex;gap:8px;align-items:center;justify-content:center;padding:10px;border-radius:12px;border:1px solid rgba(127,127,127,.25);background:var(--card,#fff);color:inherit;font:inherit;font-weight:700;cursor:pointer}
#vxai .side .nw:hover{background:rgba(127,127,127,.08)}
#vxai .side input{padding:8px 10px;border-radius:10px;border:1px solid rgba(127,127,127,.25);background:transparent;color:inherit;font:inherit;font-size:13px}
#vxai .side .cl{flex:1;overflow:auto;display:grid;align-content:start;gap:2px;margin-top:4px}
#vxai .side .gp{font-size:11px;color:var(--muted,#888);margin:10px 6px 4px}
#vxai .side .it{display:flex;align-items:center;gap:4px;border-radius:10px;padding:2px 4px 2px 2px}
#vxai .side .it>button.t{flex:1;min-width:0;text-align:start;border:0;background:none;color:inherit;font:inherit;font-size:13px;padding:8px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}
#vxai .side .it.on,#vxai .side .it:hover{background:rgba(127,127,127,.12)}
#vxai .side .it .ac{display:none;gap:2px}#vxai .side .it:hover .ac,#vxai .side .it.on .ac{display:flex}
#vxai .side .it .ac{flex-direction:row!important;flex:0 0 auto}#vxai .side .it .ac button{border:0;background:none;cursor:pointer;font-size:12px;padding:4px!important;border-radius:6px;color:inherit;opacity:.7;width:auto!important;height:auto!important;min-width:0!important}#vxai .side .it>button.t{flex:1 1 0!important;min-width:0!important;width:auto!important;height:auto!important}#vxai .side .it{overflow:hidden}
#vxai .side .sec{display:flex;align-items:center;gap:4px;margin-top:6px}
#vxai .side .sec .sh{flex:1;display:flex;align-items:center;gap:6px;border:0;background:none;color:inherit;font:inherit;font-size:12px;font-weight:700;padding:6px;border-radius:8px;cursor:pointer;text-align:start}
#vxai .side .sec .sh:hover,#vxai .side .sec .ad:hover{background:rgba(127,127,127,.1)}
#vxai .side .sec .sh svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s}
#vxai .side .sec.cl0 .sh svg{transform:rotate(90deg)}
#vxai .side .sec .ad{width:30px;height:30px;border-radius:50%;border:1px solid rgba(127,127,127,.25);background:none;color:inherit;cursor:pointer;font-size:16px;line-height:1}
#vxai .side .skl{display:grid;gap:2px;max-height:38%;overflow:auto}
#vxai .side .skl[hidden]{display:none}
#vxai .side .sk{display:flex;align-items:center;gap:8px;border:0;background:none;color:inherit;font:inherit;font-size:13px;padding:7px 8px;border-radius:10px;cursor:pointer;text-align:start;width:100%}
#vxai .side .sk:hover,#vxai .side .sk.on{background:rgba(127,127,127,.12)}
#vxai .side .sk i{font-style:normal;width:22px;height:22px;border-radius:7px;display:grid;place-items:center;background:rgba(242,90,34,.14);color:#f25a22;font-size:12px;flex:none}
#vxai .side .sk span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#vxai .side .sk b.x{font-weight:400;opacity:0;padding:0 4px}#vxai .side .sk:hover b.x{opacity:.6}
#vxai .side .skf{display:grid;gap:6px;padding:8px;border:1px solid rgba(127,127,127,.2);border-radius:12px}
#vxai .side .skf textarea{padding:8px 10px;border-radius:10px;border:1px solid rgba(127,127,127,.25);background:transparent;color:inherit;font:inherit;font-size:13px;min-height:70px;resize:vertical}
#vxai .side .skf div{display:flex;gap:6px}#vxai .side .skf button{flex:1;padding:7px;border-radius:10px;border:1px solid rgba(127,127,127,.25);background:none;color:inherit;font:inherit;cursor:pointer}#vxai .side .skf button.p{background:#f25a22;border-color:#f25a22;color:#fff}
#vxai .skchip{font-size:11.5px;padding:3px 10px;border-radius:999px;background:rgba(242,90,34,.14);color:#f25a22;margin-inline-start:6px;white-space:nowrap}
#vxai .sidetab{display:none}
@media (min-width:821px){#vxai.full{transition:padding-inline-start .28s cubic-bezier(.2,.8,.2,1)}#vxai.full .side{transition:transform .28s cubic-bezier(.2,.8,.2,1)}#vxai.full.sideoff{padding-inline-start:0}#vxai.full.sideoff .side{transform:translateX(-100%);pointer-events:none}html[dir=rtl] #vxai.full.sideoff .side{transform:translateX(100%)}#vxai.full .sideb{display:inline-grid}
#vxai.full .sidetab{display:grid;place-items:center;position:absolute;top:50%;inset-inline-start:290px;width:18px;height:56px;margin-top:-28px;border:1px solid rgba(127,127,127,.22);border-inline-start:0;border-radius:0;border-start-end-radius:12px;border-end-end-radius:12px;background:var(--card,#fff);color:inherit;cursor:pointer;z-index:4;padding:0;transition:inset-inline-start .28s cubic-bezier(.2,.8,.2,1)}
#vxai.full.sideoff .sidetab{inset-inline-start:0}#vxai .sidetab svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;transition:transform .28s}#vxai.full .sidetab svg{transform:scaleX(-1)}#vxai.full.sideoff .sidetab svg{transform:scaleX(-1) rotate(180deg)}html[dir=rtl] #vxai.full .sidetab svg{transform:none}html[dir=rtl] #vxai.full.sideoff .sidetab svg{transform:rotate(180deg)}
#vxai .sidetab:focus-visible{outline:3px solid #7fb6ff;outline-offset:2px}}
@media (prefers-reduced-motion:reduce){#vxai.full,#vxai.full .side,#vxai .sidetab,#vxai .sidetab svg{transition:none!important}}
#vxai .side .it>button.mo,#vxai .side .fh>button.mo{width:26px!important;height:26px!important;border:0;background:none;color:inherit;border-radius:8px;display:grid;place-items:center;opacity:0;cursor:pointer;flex:none;padding:0}
#vxai .side .it:hover>button.mo,#vxai .side .it.on>button.mo,#vxai .side .fh:hover>button.mo{opacity:.75}#vxai .side button.mo:hover{background:rgba(127,127,127,.16)}
@media (hover:none){#vxai .side .it>button.mo,#vxai .side .fh>button.mo{opacity:.55}}
#vxai .side button.mo svg{width:16px;height:16px;fill:currentColor;stroke:none}
#vxai .side .pn{color:#f25a22;margin-inline-end:6px}
#vxai .side .fd .fh{display:flex;align-items:center;border-radius:10px}#vxai .side .fd .fh:hover{background:rgba(127,127,127,.1)}
#vxai .side .fd .fh>button.t{flex:1;min-width:0;display:flex;align-items:center;gap:8px;border:0;background:none;color:inherit;font:inherit;font-size:13px;padding:7px 8px;cursor:pointer;text-align:start}
#vxai .side .fd .fh svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linejoin:round;flex:none;opacity:.75}
#vxai .side .fd .fh span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#vxai .side .fd .fh small{opacity:.55;font-size:11px}
#vxai .side .fd .fc{padding-inline-start:14px;border-inline-start:1px solid rgba(127,127,127,.18);margin-inline-start:14px}
#vxai .vxmenu{position:absolute;z-index:20;min-width:190px;max-width:260px;padding:6px;border-radius:12px;background:var(--card,#fff);color:inherit;border:1px solid rgba(127,127,127,.2);box-shadow:0 12px 32px rgba(0,0,0,.18)}
#vxai .vxmenu[hidden]{display:none}#vxai .vxmenu button{display:block;width:100%!important;height:auto!important;text-align:start;border:0!important;background:none!important;color:inherit!important;font:inherit;font-size:13px;padding:8px 10px!important;border-radius:8px!important;cursor:pointer;box-shadow:none!important}
#vxai .vxmenu button:hover{background:rgba(127,127,127,.12)!important}#vxai .vxmenu button.dg{color:#d92d20!important}#vxai .vxmenu hr{border:0;border-top:1px solid rgba(127,127,127,.18);margin:4px 2px}
#vxai .side .ft{font-size:11px;color:var(--muted,#888);border-top:1px solid rgba(127,127,127,.15);padding-top:8px;display:flex;gap:8px;flex-wrap:wrap}
#vxai .side .ft button{border:0;background:none;color:inherit;cursor:pointer;font:inherit;text-decoration:underline}
#vxai.full .log{display:flex;flex-direction:column}#vxai.full .log .m{max-width:760px}#vxai.full .log .m.a{align-self:stretch;max-width:760px;width:100%;margin-inline:auto}
#vxai.full .log .m.a{background:transparent;border:0;padding-inline:0;font-size:14.5px;line-height:1.9}
#vxai .m.a pre{background:rgba(127,127,127,.1);padding:10px;border-radius:10px;overflow:auto;direction:ltr;text-align:left;white-space:pre}
#vxai .m.a code{background:rgba(127,127,127,.12);padding:1px 5px;border-radius:5px;font-size:.92em}
#vxai .m.a table{border-collapse:collapse;margin:6px 0}#vxai .m.a td,#vxai .m.a th{border:1px solid rgba(127,127,127,.3);padding:4px 8px}
#vxai .m.a ul,#vxai .m.a ol{margin:4px 0;padding-inline-start:20px}#vxai .m.a h3,#vxai .m.a h4{margin:8px 0 4px}
#vxai .tools{display:flex;gap:4px;margin:-2px 0 6px}#vxai .tools button{border:0;background:none;cursor:pointer;font-size:12px;opacity:.6;padding:3px 6px;border-radius:6px;color:inherit}#vxai .tools button:hover{opacity:1;background:rgba(127,127,127,.12)}
#vxai .welcome{display:none}
#vxai.full .welcome{display:grid;gap:14px;justify-items:center;margin:auto;padding:40px 10px;text-align:center}
#vxai.full .welcome h2{margin:0;font-size:26px;font-weight:600}
#vxai.full .welcome .cards{display:grid;grid-template-columns:repeat(2,minmax(0,260px));gap:10px}
#vxai.full .welcome .cards button{text-align:start;border:1px solid rgba(127,127,127,.25);background:var(--card,#fff);color:inherit;border-radius:14px;padding:12px;font:inherit;font-size:13px;cursor:pointer;line-height:1.7}
#vxai.full .welcome .cards button:hover{background:rgba(127,127,127,.07)}
#vxai.full.has .welcome{display:none}
#vxai.full .chips{display:none}
@media (max-width:820px){#vxai.full{padding-inline-start:0}#vxai.full .sideb{display:inline-block;border:0;background:none;font-size:18px;cursor:pointer;color:inherit}#vxai.full .side{transform:translateX(-100%);transition:transform .2s;box-shadow:0 0 40px rgba(0,0,0,.25);width:min(290px,85vw)}html[dir=rtl] #vxai.full .side{transform:translateX(100%)}#vxai.full.sopen .side,html[dir=rtl] #vxai.full.sopen .side{transform:none}#vxai.full .welcome .cards{grid-template-columns:1fr}}

#vxai.full{left:0!important;right:0!important;top:0!important;bottom:0!important;width:100vw!important;height:100vh!important;height:100dvh!important;border-radius:0!important;font-size:14px;z-index:10000}#vxai.full .log{padding:18px max(18px,calc((100vw - 860px)/2))}#vxai.full form{padding-inline:max(12px,calc((100vw - 860px)/2))}#vxai.full .chips{padding-inline:max(12px,calc((100vw - 860px)/2))}

#vxai header{display:flex;align-items:center;gap:7px;padding:9px 11px;border-bottom:1px solid rgba(127,127,127,.12)}
#vxai header>svg{color:#1b6f52;flex:none}
#vxai header b{font-size:12.5px;font-weight:700}#vxai header small{color:var(--muted,#7a8380);font-size:10px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px}
#vxai header .vxai-ver{display:inline-block;margin-inline-start:6px;color:var(--muted,#565d65)!important;font-size:10px;font-weight:600;white-space:nowrap;unicode-bidi:isolate;font-variant-numeric:tabular-nums}#vxai header .vxai-ver[hidden]{display:none!important}
#vxai header .vxai-ver{text-decoration:underline;text-underline-offset:2px;cursor:pointer}#vxai header .vxai-ver:focus-visible{outline:2px solid currentColor;outline-offset:3px}
#vxai .vxai-release-dialog{box-sizing:border-box;width:min(480px,calc(100vw - 32px));max-height:min(75vh,620px);overflow:auto;border:1px solid var(--line,#bbb);border-radius:16px;background:var(--card,#fff)!important;color:var(--ink,#14181a)!important;padding:20px;box-shadow:0 12px 50px #0005;text-align:start;font:inherit}
#vxai .vxai-release-dialog::backdrop{background:rgba(0,0,0,.5)}#vxai .vxai-release-dialog h2{margin:0 0 12px;font-size:18px}#vxai .vxai-release-dialog h3{margin:14px 0 4px;font-size:14px}#vxai .vxai-release-dialog p{margin:4px 0;color:var(--muted,#565d65)}#vxai .vxai-release-dialog ul{padding-inline-start:20px;margin:6px 0 12px}#vxai .vxai-release-dialog .release-close{float:inline-end;padding:6px 12px;background:var(--card,#fff);color:var(--ink,#14181a);border:1px solid var(--line,#bbb);border-radius:8px;cursor:pointer}

#vxai header .hb{margin-inline-start:auto;display:flex;gap:2px}
#vxai header button{background:none;border:0;color:var(--muted,#7a8380);border-radius:8px;width:26px;height:26px;padding:0;cursor:pointer;font:inherit;font-size:13px;display:grid;place-items:center}
#vxai header button:hover{background:rgba(127,127,127,.12);color:inherit}#vxai header button.on{color:#1b6f52}
#vxai header button[hidden]{display:none}
#vxai .log{flex:1;overflow:auto;padding:10px;display:flex;flex-direction:column;gap:6px;font-size:12px;line-height:1.7}
#vxai .m{max-width:86%;padding:6px 9px;border-radius:12px;white-space:pre-wrap;word-break:break-word}
#vxai .u{align-self:flex-start;background:#e9f3ee;color:#14181a;border-end-start-radius:4px}
#vxai .a{align-self:flex-end;background:rgba(127,127,127,.08);border-end-end-radius:4px}
#vxai .sys{align-self:center;font-size:10.5px;color:var(--muted,#7a8380);text-align:center;max-width:90%}
#vxai .bar{height:4px;border-radius:9px;background:rgba(127,127,127,.15);overflow:hidden;margin:5px 0}#vxai .bar i{display:block;height:100%;width:0;background:#1b6f52;transition:width .3s}
#vxai form{display:flex;gap:5px;align-items:flex-end;padding:8px;border-top:1px solid rgba(127,127,127,.12)}
#vxai textarea{flex:1;resize:none;height:32px;max-height:90px;border-radius:10px;border:1px solid rgba(127,127,127,.22);padding:6px 9px;font:inherit;font-size:12px;line-height:1.6;background:transparent;color:inherit}
#vxai form button{flex:none;border:0;border-radius:10px;width:32px;height:32px;padding:0;cursor:pointer;font:inherit;font-size:13px;display:grid;place-items:center}
#vxai form button[type=submit]{background:#1b6f52;color:#fff}
#vxai form .lng{background:none;color:var(--muted,#7a8380);width:26px!important;font-size:10.5px!important;font-weight:700}#vxai form .mic{background:rgba(127,127,127,.1);color:inherit}#vxai form .mic svg{width:15px;height:15px}
#vxai form .mic.busy{opacity:.5;cursor:wait}#vxai form .mic.rec{background:#d6473b;color:#fff;animation:vxpulse 1.2s infinite}#vxai form .mic[hidden]{display:none}
#vxai .set{display:none}
#vxai .rate{display:flex;gap:2px;align-self:flex-end;margin-top:-3px}#vxai .rate button{border:0;background:none;cursor:pointer;opacity:.4;font-size:11px;padding:0 2px}#vxai .rate button.on{opacity:1}
#vxai .chips{display:flex;flex-wrap:wrap;gap:4px;padding:0 10px 6px}#vxai .chips button{border:1px solid rgba(127,127,127,.2);background:transparent;color:var(--muted,#6b7572);border-radius:99px;padding:2px 9px;font:inherit;font-size:10.5px;cursor:pointer}
#vxai .chips button:hover{color:inherit;border-color:rgba(127,127,127,.4)}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const fab = document.createElement('button');
  fab.id = 'vxaiFab'; fab.type = 'button'; fab.title = 'دستیار هوش مصنوعی (محلی)'; fab.setAttribute('aria-label', 'دستیار هوش مصنوعی'); fab.innerHTML = ICON;
  document.body.appendChild(fab);

  const box = document.createElement('div'); box.id = 'vxai';
  box.innerHTML = `<aside class="side" id="vxaiSide"></aside><button type="button" class="sidetab" data-x="side2" title="باز و بسته کردن نوار کناری" aria-label="باز و بسته کردن نوار کناری"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><header><button type="button" data-x="side" class="sideb" title="گفتگوها" aria-label="گفتگوها"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button>${ICON.replace('<svg', '<svg style="width:17px;height:17px"')}<div><b>V</b><a class="vxai-ver" dir="ltr" translate="no" data-notr href="#vxaiReleaseHistory" aria-haspopup="dialog" hidden></a><span class="skchip" hidden></span><small id="vxaiSt"></small></div><button type="button" data-x="dash" class="dashb" title="Back to the dashboard" aria-label="Back to the dashboard"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg><span>Dashboard</span></button><div class="hb"><button type="button" data-x="theme" title="Switch to light mode" aria-label="Switch to light mode" aria-pressed="true"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M19.07 4.93l-2.12 2.12M7.05 16.95l-2.12 2.12"/></svg></button><button type="button" data-x="set" title="تنظیمات" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg></button><button type="button" data-x="page" title="باز کردن در پلتفرم هوش مصنوعی" aria-label="پلتفرم هوش مصنوعی"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></button><button type="button" data-x="full" title="صفحه‌ی کامل دستیار" aria-label="صفحه‌ی کامل"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg></button><button type="button" data-x="tts" title="خواندن پاسخ با صدا" aria-label="خواندن پاسخ با صدا"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/></svg></button><button type="button" data-x="clear" title="پاک کردن گفتگو" aria-label="پاک کردن"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v4h4"/></svg></button><button type="button" data-x="close" title="بستن" aria-label="بستن"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></header>
<div class="set" id="vxaiSet" hidden><label>موتور <select data-k="mode"><option value="coarena">آنلاین · Coarena (رایگان، قوی)</option><option value="local">محلی · Qwen 0.5B (بدون اینترنت)</option></select></label>
<div class="on1 kst" id="vxaiKst">کلید API: …</div>
<label class="on1 adm" hidden>کلید جدید (مدیر) <input data-k="key" type="password" placeholder="coa_…" autocomplete="off"><button type="button" data-x="savekey">ذخیره روی سرور</button></label>
<label class="on1">مدل <select data-k="model"><option value="gpt-6-luna">gpt-6-luna</option></select></label>
<small class="on1">کلید را فقط مدیر اکوسیستم (با کلید GitHub واردشده در «بارگذاری») وارد می‌کند و روی سرور، در مخزن، برای همه‌ی کاربران ذخیره می‌شود.</small></div>
<div class="log" id="vxaiLog"><div class="sys">بنویسید یا 🎙 را بزنید و بگویید.</div></div>
<div class="chips"><button type="button">خلاصه‌ی وضعیت پروژه‌ها</button><button type="button">کدام پروژه بیشترین تأخیر را دارد؟</button></div>
<form><textarea placeholder="Message…" rows="1"></textarea><button type="button" class="lng" title="زبان گفتار" aria-label="زبان گفتار">فا</button><button type="button" class="mic" title="گفتن با صدا" aria-label="گفتن با صدا"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><button type="submit" title="ارسال" aria-label="ارسال">↑</button></form>`;
  document.body.appendChild(box);
  // The same protected renderer is used by /ai/ and direct ?ai=1.
  if (window.VXAI_PAGE || new URLSearchParams(location.search).get('ai') === '1' || /\/ai\/(?:index\.html)?$/.test(location.pathname)) {
    const label = box.querySelector('.vxai-ver');
    const releaseURL = new URL('../releases.json', BASE);
    releaseURL.searchParams.set('c', String(Math.floor(Date.now()/60000)));
    fetch(releaseURL.href, {cache:'no-store', credentials:'same-origin'}).then(r => r.ok ? r.json() : null).then(j => {
      const v = j && j.platforms && j.platforms.ai && j.platforms.ai.version;
      if (typeof v !== 'string' || !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(v)) return;
      label.textContent = 'v' + v;
      label.title = 'VERTEX AI version ' + v;
      label.hidden = false;
      const p = j.platforms.ai;
      const dialog = document.createElement('dialog');
      dialog.id = 'vxaiReleaseHistory'; dialog.className = 'vxai-release-dialog'; dialog.dir = 'ltr'; dialog.setAttribute('aria-labelledby','vxaiReleaseHeading');
      const el = (tag, content, parent = dialog) => {const node = document.createElement(tag);node.textContent = content;parent.appendChild(node);return node};
      const close = el('button','Close'); close.type = 'button'; close.className = 'release-close';
      const heading = el('h2','VERTEX AI · v' + v); heading.id = 'vxaiReleaseHeading';
      el('p','Release history');
      const entries = Array.isArray(p.changelog) ? p.changelog : [];
      entries.forEach(entry => {if (!entry || typeof entry.v !== 'string') return; el('h3','v' + entry.v + (entry.title ? ' · ' + entry.title : '')); if (entry.date) el('p',String(entry.date)); const list = el('ul',''); (Array.isArray(entry.items) ? entry.items : []).forEach(item => {if(typeof item==='string') el('li',item,list)});});
      if (!entries.length) el('p','No release notes available.');
      box.appendChild(dialog);
      function dismiss(){if(typeof dialog.close === 'function') dialog.close();else {dialog.removeAttribute('open');label.focus()}}
      close.addEventListener('click',dismiss);dialog.addEventListener('close',()=>label.focus());
      dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dismiss()}});
      label.addEventListener('click',e=>{e.preventDefault();if(dialog.open)return;if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');close.focus()});

    }).catch(() => {});
  }

  function addRail() {
    const rail = document.querySelector('.rail'); if (!rail || rail.querySelector('.vxai')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'vxai'; b.title = 'دستیار هوش مصنوعی'; b.setAttribute('aria-label', 'دستیار هوش مصنوعی'); b.innerHTML = ICON;
    b.addEventListener('click', () => { if (window.VXAI && VXAI.full) VXAI.full(true); else toggle(); });
    const plus = rail.querySelector('.plus'); plus ? plus.after(b) : rail.prepend(b);
  }
  addRail(); setTimeout(addRail, 1500);

  const log = box.querySelector('#vxaiLog'), stEl = box.querySelector('#vxaiSt'), ta = box.querySelector('textarea');
  let worker, ready = false, cur = null, hist = [], gen = false;

  try { if (!document.getElementById('vxtermcss')) { const l = document.createElement('link'); l.id = 'vxtermcss'; l.rel = 'stylesheet'; l.href = BASE + 'term.css?v=4'; document.head.appendChild(l) } } catch (e) {}
  /* text decode effect from the reference video: Latin words resolve from random glyphs; Persian words type in */
  window.vxScramble = window.vxScramble || function (root) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const G = '/+*@<>#=|01'; [].forEach.call(root.querySelectorAll('h1,h2,h3,h4,b,strong'), function (h, k) { if (h.children.length || h.textContent.length > 80) return; const T = h.textContent, lat = !/[\u0600-\u06FF]/.test(T); let i = 0; const step = () => { i += lat ? 1 : 2; h.textContent = lat ? T.slice(0, i) + T.slice(i, Math.min(T.length, i + 3)).replace(/\S/g, () => G[Math.random() * G.length | 0]) : T.slice(0, i); if (i < T.length) setTimeout(step, 28); else h.textContent = T }; setTimeout(step, k * 90) }) };
  function msg(cls, t) { if (cls === 'u') { const ch = box.querySelector('.chips'); if (ch) ch.style.display = 'none'; } const d = document.createElement('div'); d.className = 'm ' + cls; d.textContent = t; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
  function sys(h) { const d = document.createElement('div'); d.className = 'sys'; d.innerHTML = h; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }

  let progEl;
  function ensureWorker() {
    if (worker) return;
    worker = new Worker(BASE + 'worker.js', { type: 'module' });
    fab.classList.add('busy');
    progEl = sys('در حال بارگذاری مدل… <div class="bar"><i></i></div><span class="pp">0%</span>');
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.t === 'prog' && progEl) { progEl.querySelector('i').style.width = m.p + '%'; progEl.querySelector('.pp').textContent = m.cached ? 'از حافظه‌ی مرورگر' : m.p + '%'; }
      if (m.t === 'status') {
        if (m.s === 'ready') { ready = true; fab.classList.remove('busy'); stEl.textContent = 'آماده · ' + (m.device === 'webgpu' ? 'WebGPU (سریع)' : 'WASM (کندتر)') + ' · بدون سرور'; if (progEl) { progEl.remove(); progEl = null; } }
        else stEl.textContent = 'در حال بارگذاری · ' + m.device;
      }
      if (m.t === 'tok' && cur) { cur.textContent += m.x; log.scrollTop = log.scrollHeight; }
      if (m.t === 'done') { if (cur) { postAnswer(cur); hist.push({ role: 'assistant', content: cur.textContent }); if (window.__vxSay) window.__vxSay(cur.textContent); } cur = null; gen = false; fab.classList.remove('busy'); btn.textContent = '↑'; }
      if (m.t === 'err') { gen = false; fab.classList.remove('busy'); btn.textContent = '↑'; sys('خطا: ' + m.e.replace(/</g, '&lt;')); cur = null; }
    };
    worker.postMessage({ t: 'load' });
  }

  // Knowledge from the admin (answers to questions the assistant could not answer) + flag for unanswered questions.
  let KB = []; let lastQ = '';
  let SNAP = null; async function loadSnap() { if (typeof window.VX_CTX === 'function') return; try { const CL = await needCloud(); if (CL && CL.on) { const j = await CL.getDoc('msp-ai-ctx'); if (j && j.txt) SNAP = j; } } catch (e) {} }
  async function loadKB() { try { const CL = await needCloud(); if (CL && CL.on) { const j = await CL.getDoc('ai-kb'); KB = (j && j.items) || []; } } catch (e) {} }
  const NA = '\n\nIf you cannot answer accurately from the given data or knowledge, start your reply with the exact token [?] and then say briefly what is missing.';
  function kbText(q) { if (!KB.length) return ''; const w = String(q || '').split(/\s+/).filter(x => x.length > 2); const sc = KB.map(k => ({ k, s: w.filter(x => (k.q + ' ' + k.a).indexOf(x) >= 0).length })).sort((a, b) => b.s - a.s).slice(0, 12).map(x => x.k);
    return '\n\nVerified answers from the administrator (use them when relevant):\n' + sc.map(k => 'Q: ' + k.q + '\nA: ' + k.a).join('\n'); }
  /* VX-207 · V learns.
     1) Project-control knowledge (PCK): a fixed expert playbook always given to V (scheduling, EVM, delay analysis, data quality, management).
     2) Verified examples (msp-ai-gold, per subscription): every answer a person marks 👍 is kept with its question and reused as a worked example.
     3) Methods (vx-ai-methods, shared by ALL subscriptions — patterns, never data): for each 👍 answer V writes, once, a short data-free note on HOW to answer that kind of question; the notes are reused everywhere. */
  const PCK = 'PROJECT-CONTROL PLAYBOOK (apply as an expert planner / project-control manager):\n' +
   '- Progress: actual % = weighted sum of leaf activities (weights from the schedule, else duration); never trust a summary row alone. Planned % to date from baseline or current dates. Variance = actual − planned.\n' +
   '- EVM: SPI = EV/PV (<0.9 = behind, <0.8 = serious), CPI = EV/AC; SV = EV−PV; forecast finish ≈ planned duration / SPI when trend is stable; EAC = BAC/CPI. State which numbers come from data and which are estimates.\n' +
   '- Critical path: delay matters when it is on the critical or near-critical path (total float ≤ 5–10 d). Rank causes by float consumed and by weight. A late non-critical activity with float is a warning, not a project delay.\n' +
   '- Delay analysis: separate excusable (client, design, permits, utilities, force majeure) from contractor delay; concurrent delays; time impact analysis = insert the delay fragment and compare finish dates; keep evidence (date, duration, activity, cause, report).\n' +
   '- Look-ahead: 2–3 week window — activities that must start, their predecessors, resources and materials; flag starts with missing predecessors or materials as risks.\n' +
   '- Baseline: compare current finish to baseline finish per activity and per discipline; repeated re-baselining hides delay — say so.\n' +
   '- Data quality first: before analysing, check the file: progress column present, weights summing to 100, summary rows recalculated, status date, duplicated or re-imported tasks, dates inverted, 0% everywhere, file date vs snapshot date. If data is wrong, name the file and the field instead of analysing it.\n' +
   '- Trends: compare snapshots (weekly); progress rate per week vs required rate to finish on time = (100 − actual) / weeks left. If the required rate exceeds the best achieved rate, finishing on time is unrealistic.\n' +
   '- Recovery: crash (more resources on critical work), fast-track (overlap), re-sequence, resolve blockers (drawings, approvals, payments, materials); estimate days recovered.\n' +
   '- Management answer shape: 1) the answer in one line, 2) the evidence (numbers, dates, activities), 3) cause, 4) impact on finish date, 5) concrete actions with owner and date. Short for simple questions.\n';
  let GOLD = [], METH = [];
  const askRaw = (p) => { try { if (localStorage.getItem('vxAisNoAI') === '1') return Promise.resolve('') } catch (e) { } return ask(p, 'You are a senior construction project-control expert who writes short reusable methods.', { raw: true }) };
  async function loadLearn() { try { const CL = await needCloud(); if (!CL || !CL.on) return; const [g, m] = await Promise.all([CL.getDoc('msp-ai-gold').catch(() => null), CL.getDoc('vx-ai-methods').catch(() => null)]); GOLD = (g && g.items) || []; METH = (m && m.items) || [] } catch (e) { } }
  function words(q) { return String(q || '').toLowerCase().split(/[\s،,.?!؟:;()]+/).filter(x => x.length > 2) }
  function pick(L, q, n, f) { const w = words(q); return L.map(k => ({ k, s: w.filter(x => f(k).toLowerCase().indexOf(x) >= 0).length })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, n).map(x => x.k) }
  function learnText(q) { let t = '\n\n' + PCK; const m = pick(METH, q, 5, k => k.kind + ' ' + k.how); if (m.length) t += '\nLearned methods (from verified answers, all subscriptions):\n' + m.map(k => '- ' + k.kind + ': ' + k.how).join('\n'); const g = pick(GOLD, q, 3, k => k.q); if (g.length) t += '\nVerified worked examples from this company (answers people marked as good):\n' + g.map(k => 'Q: ' + k.q + '\nA: ' + k.a).join('\n---\n'); return t }
  async function learnFromGood(q, a) { try { const CL = await needCloud(); if (!CL || !CL.on || !q || !a) return; let u = ''; try { u = (JSON.parse(localStorage.getItem('vxSess') || 'null') || {}).u || '' } catch (e) { }
    for (let k = 0; k < 3; k++) { const j = (await CL.getDoc('msp-ai-gold').catch(() => null)) || { items: [] }; const L = (j.items || []).filter(x => x.q !== q).concat([{ q: q.slice(0, 500), a: String(a).slice(0, 2500), u, t: Date.now() }]).slice(-300); try { await CL.putDoc('msp-ai-gold', { t: Date.now(), items: L }, j.t || 0); GOLD = L; break } catch (e) { if (!e.conflict) break } }
    /* one short AI call: turn the good answer into a reusable, data-free method */
    let how = ''; try { how = await askRaw('From this question and its good answer, write ONE reusable method for answering this KIND of question in construction project control. No project names, numbers, dates or people. Format exactly: KIND: <3-6 words> | HOW: <one or two sentences>.\n\nQuestion: ' + q.slice(0, 500) + '\n\nAnswer: ' + String(a).slice(0, 1800)) } catch (e) { }
    const mm = /KIND:\s*([^|\n]+)\|\s*HOW:\s*([\s\S]+)/i.exec(how || ''); if (!mm) return;
    for (let k = 0; k < 3; k++) { const j = (await CL.getDoc('vx-ai-methods').catch(() => null)) || { items: [] }; const kind = mm[1].trim().slice(0, 80); const L = (j.items || []).filter(x => x.kind.toLowerCase() !== kind.toLowerCase()).concat([{ kind, how: mm[2].trim().slice(0, 400), t: Date.now() }]).slice(-200); try { await CL.putDoc('vx-ai-methods', { t: Date.now(), items: L }, j.t || 0); METH = L; break } catch (e) { if (!e.conflict) break } } } catch (e) { } }
  function context(q) { const k = skCur(); return (k ? 'Active capability: ' + k.n + '\nFollow these instructions for this conversation:\n' + k.p + '\n\n' : '') + context0(q) + kbText(q) + learnText(q) + NA + (window.VXAI_ACT && VXAI_ACT.prompt ? VXAI_ACT.prompt(q) : ''); }
  function context0(q) {
    let c = '';
    try { if (typeof window.VX_CTX === 'function') c = window.VX_CTX(q || '') || ''; } catch (e) {}
    if (!c && SNAP && SNAP.txt) { c = SNAP.txt + '\n(Project data snapshot from the Project Control dashboard, saved ' + new Date(SNAP.t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC.)';
      /* VX-159 add the full model of the projects the question is about (by name/code); none named → the last-used one, else all (shortened) */
      const PM = SNAP.pm || {}, nz = t => String(t || '').toLowerCase().replace(/[\u064a\u0649]/g, '\u06cc').replace(/\u0643/g, '\u06a9').replace(/[\u200c\s]+/g, '');
      const qq = nz(q); let hit = Object.keys(PM).filter(k => qq.includes(k) || String(PM[k].n || '').split(/\s+/).filter(w => w.length > 2).some(w => qq.includes(nz(w))));
      if (hit.length) { try { localStorage.setItem('vxAiLastP', hit.join(',')) } catch (e) {} } else { try { hit = (localStorage.getItem('vxAiLastP') || '').split(',').filter(k => PM[k]) } catch (e) {} }
      const keys = hit.length ? hit : Object.keys(PM), lim = hit.length ? 60000 : Math.floor(90000 / Math.max(1, keys.length));
      if (keys.length) c += '\n\n=== PROJECT MODELS (full schedule detail: outline, every concrete pour with dates, open work, delays, AI plan) ===\n' + keys.map(k => '## ' + k + ' ' + (PM[k].n || '') + '\n' + String(PM[k].m || '').slice(0, lim)).join('\n\n'); }
    /* VX-165 one central AI: the shared knowledge layer (project digest, baseline, team answers, verified corrections) on EVERY page */
    if (typeof window.VX_CTX !== 'function' && typeof window.VXAI_EXTRA === 'function') { try { c = (c || '') + window.VXAI_EXTRA(q || '') } catch (e) {} }
    const pg = 'Current page: ' + (document.title || location.pathname) + ' (' + location.pathname + ').\n';
    if (!c) return 'You are V (the letter V), the VERTEX ecosystem assistant — call yourself V (construction project management, mail, files, trading, executive desk). ' + pg + 'Answer briefly and clearly. Reply in Persian if the user writes Persian.' + (SRV.prompt ? '\n' + SRV.prompt : '');
    return 'Your name is V (the letter V) — the VERTEX ecosystem assistant; when you refer to yourself, call yourself V. You are a senior construction project-controls analyst with full access to the dashboard data below. For simple questions answer briefly; for analysis questions reason step by step over the data: compare projects, rank causes and units, link delays to critical activities and baseline slips, quantify, and finish with concrete recommended actions. Use tables or bullet lists when they help. Reply in the language the user writes in. ' +
      'Facts only from this data (done=actual progress, plan=planned to date, late=delay days, end=planned→forecast end; schedule lines: WBS | activity | start→finish (Jalali) | % done | flags). Dates are Jalali (Persian calendar). If the data does not contain the answer, say so.\n' + (c || 'no data');
  }

  // Instant, exact answers from the dashboard data for common questions (the 0.5B model is weak at Persian facts).
  function facts(q) {
    try { if (typeof window.VX_FACTS === 'function') { const r = window.VX_FACTS(q || ''); if (r) return r; } } catch (e) {}
    let D = []; try { D = (window.VX_DATA && window.VX_DATA()) || []; } catch (e) {}
    if (!D.length) return '';
    const fa = (n) => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
    const t = q.toLowerCase();
    const one = D.find(x => (x.n && q.includes(x.n)) || (x.en && t.includes(x.en.toLowerCase())));
    const line = x => `• ${x.n}: پیشرفت ${fa(x.pr)}٪ (برنامه ${fa(x.pl)}٪) · تأخیر ${fa(x.dl)} روز · پایان ${fa(x.end)} ← با تأخیر ${fa(x.endD)}${x.est ? ' (تخمینی)' : ''}`;
    if (one && /وضع|پیشرفت|تأخیر|تاخیر|پایان|status|progress|delay/.test(t)) return line(one);
    if (/(بیشترین|بیشتر|most|longest).*(تأخیر|تاخیر|delay)|(تأخیر|تاخیر|delay).*(بیشترین|most)/.test(t)) {
      const S = D.slice().sort((a, b) => b.dl - a.dl).slice(0, 3);
      return 'بیشترین تأخیر:\n' + S.map(line).join('\n');
    }
    if (/(عقب|کمترین پیشرفت|behind)/.test(t)) {
      const S = D.slice().sort((a, b) => (a.pr - a.pl) - (b.pr - b.pl)).slice(0, 3);
      return 'بیشترین عقب‌ماندگی از برنامه:\n' + S.map(line).join('\n');
    }
    if (/خلاصه|وضعیت (همه|پروژه)|summary|overview/.test(t) && !/english|انگلیسی/.test(t)) return 'خلاصه‌ی وضعیت پروژه‌ها:\n' + D.map(line).join('\n');
    return '';
  }

  // Shared assistant config saved by the ecosystem admin in the repo: shared/ai/config.json
  // Key is stored lightly encoded (not secret: the repo is public).
  let SRV = { k: '', model: '' , t: 0 };
  const dec = (k) => { try { return k ? atob(k).split('').reverse().join('') : ''; } catch (e) { return ''; } };
  const enc = (k) => btoa(k.split('').reverse().join(''));
  function needCloud() { if (window.VX_CLOUD) return Promise.resolve(window.VX_CLOUD); return new Promise(function (res) { var sc = document.createElement('script'); sc.src = new URL('../cloud.js', BASE).href; sc.onload = function () { res(window.VX_CLOUD || null) }; sc.onerror = function () { res(null) }; document.head.appendChild(sc) }) }
  async function loadSrv() {
    // 1) VERTEX Cloud (Cloudflare) doc "ai-config" — set in control panel → هوش مصنوعی
    try { const CL = await needCloud(); if (CL && CL.on) { const j = await CL.getDoc('ai-config'); if (j && (j.k || j.model || j.mode)) { SRV = { k: dec(j.k), model: j.model || '', t: j.t || 0, mode: j.mode || 'coarena', enabled: j.enabled !== false, name: j.name || '', prompt: String(j.prompt || '').slice(0, 2000), prov: (j.providers || []).filter(p => p && p.on !== false && p.base).map(p => ({ id: String(p.id || p.name), name: p.name || p.id, base: String(p.base).replace(/\/+$/, ''), k: dec(p.k), model: p.model || '', pri: +p.pri || 0, tier: p.tier === 'owner' || p.tier === 'owner' ? 'owner' : '', rpd: +p.rpd || 0 })).sort((a, b) => a.pri - b.pri) }; return applySrv(); } } } catch (e) {}
    // Settings live in the control panel (هوش مصنوعی) → shared/ai/config.json. GitHub API first (fresh), Pages copy as fallback.
    const tries = ['https://api.github.com/repos/danialmor/VERTEX/contents/shared/ai/config.json?ref=main&t=' + Date.now(), BASE + 'config.json?t=' + Date.now()];
    for (const u of tries) {
      try { const r = await fetch(u, { cache: 'no-store', headers: u.includes('api.github') ? { Accept: 'application/vnd.github.raw+json' } : {} }); if (r.ok) { const j = await r.json(); if (j && (j.k || j.model || j.mode)) { SRV = { k: dec(j.k), model: j.model || '', t: j.t || 0, mode: j.mode || 'coarena', enabled: j.enabled !== false, name: j.name || '', prompt: String(j.prompt || '').slice(0, 2000), prov: (j.providers || []).filter(p => p && p.on !== false && p.base).map(p => ({ id: String(p.id || p.name), name: p.name || p.id, base: String(p.base).replace(/\/+$/, ''), k: dec(p.k), model: p.model || '', pri: +p.pri || 0, tier: p.tier === 'owner' || p.tier === 'owner' ? 'owner' : '', rpd: +p.rpd || 0 })).sort((a, b) => a.pri - b.pri) }; break; } } } catch (e) {}
    }
    applySrv();
  }
  function applySrv() {
    if (SRV.model) cfg.model = SRV.model;
    if (SRV.mode && !window.VX_AI_LOCAL) { cfg.mode = SRV.mode; try { fld('mode').value = cfg.mode; } catch (e) {} setEl.classList.toggle('loc', cfg.mode === 'local'); }
    if (SRV.enabled === false) { fab.hidden = true; document.querySelectorAll('.rail .vxai').forEach(b => b.hidden = true); box.classList.remove('open'); }
    if (SRV.name) { const hb = box.querySelector('header b'); if (hb) hb.textContent = SRV.name; }
    kst(); label();
  }
  function kst() {
    const el = box.querySelector('#vxaiKst'); if (!el) return;
    el.innerHTML = SRV.k ? 'کلید API: <b>✓ تنظیم‌شده توسط مدیر · روی سرور</b>' : 'کلید API: <span style="color:#a3520f">هنوز توسط مدیر وارد نشده</span>';
    const adm = box.querySelector('.adm'); if (adm) adm.hidden = !(window.VX_ADMIN && window.VX_ADMIN.can());
  }
  const CFG_K = 'vxaiCfg';
  let cfg = { mode: 'coarena', model: 'gpt-6-luna' };
  try { const o = JSON.parse(localStorage.getItem(CFG_K) || '{}'); delete o.key; delete o.mode; Object.assign(cfg, o); } catch (e) {}   /* mode comes only from the control panel (ai-config) or VX_AI_LOCAL — a device copy made the AI page start the local model */
  if (window.VX_AI_LOCAL) cfg.mode = 'local'; // page asked for the on-device model only (control panel): no outside server
  const setEl = box.querySelector('#vxaiSet');
  const fld = k => setEl.querySelector('[data-k=' + k + ']');
  function saveCfg() { try { const o = Object.assign({}, cfg); delete o.mode; localStorage.setItem(CFG_K, JSON.stringify(o)); } catch (e) {} setEl.classList.toggle('loc', cfg.mode === 'local'); label(); }
  function label() { if (VIAHUB && cfg.mode !== 'local') { stEl.textContent = 'آنلاین · Coarena از طریق سرور خودمان · ' + cfg.model; return; } if (cfg.mode === 'local') { if (!ready) stEl.textContent = 'محلی · Qwen 0.5B · بدون سرور'; } else stEl.textContent = 'آنلاین · Coarena · ' + cfg.model + (SRV.k ? '' : ' · کلید در کنترل پنل وارد نشده'); }
  fld('mode').value = cfg.mode;
  ['mode', 'model'].forEach(k => fld(k).addEventListener('change', () => { cfg[k] = fld(k).value.trim(); if (k === 'model') cfg.modelSet = 1; saveCfg(); if (k === 'mode' && cfg.mode === 'local') ensureWorker(); }));
  let modelsLoaded = false;
  function loadModels() {
    if (modelsLoaded) return; modelsLoaded = true;
    fetch(API + '/models').then(r => r.json()).then(j => {
      const ids = (j.data || []).map(m => m.id); if (!ids.length) return;
      if (!ids.includes(cfg.model)) ids.unshift(cfg.model);
      fld('model').innerHTML = ids.map(i => '<option>' + i.replace(/</g, '') + '</option>').join(''); fld('model').value = cfg.model;
    }).catch(() => { modelsLoaded = false; });
  }
  box.querySelector('[data-x=set]').addEventListener('click', () => { setEl.hidden = !setEl.hidden; loadModels(); kst(); });
  box.querySelector('[data-x=savekey]').addEventListener('click', async (e) => {
    const b = e.target, k = fld('key').value.trim();
    if (!/^coa_/.test(k)) { sys('کلید Coarena باید با coa_ شروع شود.'); return; }
    b.disabled = true; b.textContent = 'در حال ذخیره…';
    try {
      const t = Date.now();
      await window.VX_ADMIN.put('shared/ai/config.json', { k: enc(k), model: cfg.model, t, note: 'Coarena key set by the ecosystem admin from msp-bi' });
      SRV = { k, model: cfg.model, t }; fld('key').value = ''; kst(); label();
      sys('✓ کلید روی سرور (مخزن GitHub) ذخیره شد و برای همه‌ی کاربران فعال است.');
    } catch (err) { sys('ذخیره انجام نشد: ' + String(err.message || err).replace(/</g, '&lt;')); }
    b.disabled = false; b.textContent = 'ذخیره روی سرور';
  });
  saveCfg(); loadSrv();

  const API = 'https://coarena.ai/api/v1';
  // On our own server the hub holds the Coarena key (config ai_key) and proxies: /api/v1/ai/stream, /api/v1/ai/feedback.

  // ── provider chain (control panel → هوش مصنوعی): Coarena first unless the admin reorders; any OpenAI-compatible API can be added; on failure the next one answers
  const isOwnerSess = () => { try { const x = JSON.parse(localStorage.getItem('vxSess') || sessionStorage.getItem('vxSess') || 'null'); return !!(x && x.role === 'admin') } catch (e) { return false } };
  const utcDay = () => new Date().toISOString().slice(0, 10);
  function chain(model) {
    const L = []; const P = (SRV.prov || []).filter(p => p.k);
    const hasCo = P.some(p => /coarena\.ai/.test(p.base));
    if (SRV.k && !hasCo) { L.push({ id: 'coarena', name: 'Coarena', base: API, k: SRV.k, model: model || cfg.model, pri: -1 }); if ((model || cfg.model) !== 'gpt-6-luna') L.push({ id: 'coarena-free', name: 'Coarena (free model)', base: API, k: SRV.k, model: 'gpt-6-luna', pri: 99 }) }
    /* Danial-only free tier (freellmapi idea): providers marked tier 'owner' are free-tier keys only Danial (role admin) uses; everyone else gets the public list.
       A provider field may hold several keys (space, comma or new line): each key becomes its own route entry, so the router rotates them
       and a key that hits its quota cools down while the next key answers. rpd = optional requests-per-day cap per key (resets 00:00 UTC). */
    const own = isOwnerSess();
    P.forEach(p => { if (p.tier === 'owner' && !own) return; const ks = String(p.k).split(/[\s,;]+/).filter(Boolean), md = p.model || (/coarena\.ai/.test(p.base) ? (model || cfg.model) : '');
      ks.forEach((k, n) => L.push(Object.assign({}, p, { id: ks.length > 1 ? p.id + '#' + (n + 1) : p.id, name: ks.length > 1 ? p.name + ' #' + (n + 1) : p.name, k, model: md }))) });
    L.forEach(p => { if (/\/ai\/v1$/.test(p.base) && /deepseek-r1-distill/.test(p.model)) p.model = '@cf/meta/llama-3.3-70b-instruct-fp8-fast' });
    if (!L.some(p => /workers\.dev\/ai\/v1$/.test(p.base))) L.push({ id: 'cfai', name: 'Cloudflare Workers AI (free)', base: 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev/ai/v1', k: 'free', model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast', pri: 999 });
    return L.filter(p => p.model).sort((a, b) => a.pri - b.pri);
  }

  /* ── AI ROUTER (one channel for the whole ecosystem) ─────────────────────────────────────────────
     Every platform asks through window.VXAI; the router decides which provider answers:
     1) fastest first: providers are ranked by measured speed (rolling average of their recent answers,
        on this device and, merged in, the ecosystem usage doc «ai-usage» so new devices start smart);
     2) a provider that fails or times out is skipped for a cool-down (1 min, doubling up to 15 min);
     3) every attempt has a time limit (first token for streams, full answer for ask) — a hanging
        provider never blocks: the next one takes over automatically;
     4) short questions (ask) are hedged: if the fastest has not answered in HEDGE ms the second
        fastest starts too, and the first good answer wins.
     Admin order (control panel › AI) is the tie-breaker and is used as-is when cfg.route === 'priority'. */
  const RT_K = 'vxaiRoute', HEDGE = 3500, T_FIRST = 15000, T_ASK = 45000;
  let RT = {}; try { RT = JSON.parse(localStorage.getItem(RT_K) || '{}') } catch (e) { RT = {} }
  const rtSave = () => { try { localStorage.setItem(RT_K, JSON.stringify(RT)) } catch (e) { } };
  const rtGet = id => (RT[id] = RT[id] || { ms: 0, n: 0, fail: 0, until: 0 });
  function rtOk(id, ms) { const r = rtGet(id); if (r.day !== utcDay()) { r.day = utcDay(); r.cnt = 0 } r.cnt = (r.cnt || 0) + 1; r.ms = r.n ? Math.round(r.ms * 0.7 + ms * 0.3) : Math.round(ms); r.n = Math.min(50, r.n + 1); r.fail = 0; r.until = 0; rtSave() }
  function rtBad(id, why) { const r = rtGet(id); if (/balance|insufficient|quota|daily free limit|402/i.test(why || '')) { r.fail = 5; r.until = Date.now() + 6 * 3600000; rtSave(); return } r.fail = Math.min(5, r.fail + 1); r.until = Date.now() + Math.min(15, Math.pow(2, r.fail - 1)) * 60000; rtSave() }
  (async () => { try { const CL = await needCloud(); if (!CL || !CL.on) return; const j = await CL.getDoc('ai-usage'); const D = (j && j.d) || {}; const days = Object.keys(D).sort().slice(-7), agg = {};
    days.forEach(d => Object.keys(D[d]).forEach(pid => { const a = D[d][pid], b = agg[pid] = agg[pid] || { ok: 0, ms: 0 }; b.ok += a.ok || 0; b.ms += a.ms || 0 }));
    Object.keys(agg).forEach(pid => { const a = agg[pid]; if (a.ok >= 3) { const r = rtGet(pid); if (!r.n) { r.ms = Math.round(a.ms / a.ok); r.n = 1 } } }); rtSave() } catch (e) { } })();
  /* task routing: a provider whose name/URL says FreeLLMAPI (or that the admin tags «translate») goes first for translation, so the
     translator's bulk work uses the free pool and leaves the paid/limited providers for people's questions */
  const forTask = (p, task) => task === 'translate' && (p.task === 'translate' || /freellm/i.test((p.name || '') + ' ' + (p.base || '')));
  function route(C, task) { const L = route0(C); if (!task) return L; return L.filter(p => forTask(p, task)).concat(L.filter(p => !forTask(p, task))) }
  function route0(C) {
    const now = Date.now(), cool = p => (RT[p.id] && RT[p.id].until > now) || (p.rpd && RT[p.id] && RT[p.id].day === utcDay() && RT[p.id].cnt >= p.rpd), up = C.filter(p => !cool(p)), down = C.filter(cool).sort((a, b) => ((RT[a.id] || {}).until || 0) - ((RT[b.id] || {}).until || 0));
    if (cfg.route !== 'priority') { const known = up.filter(p => RT[p.id] && RT[p.id].n).map(p => RT[p.id].ms), mid = Math.max(4000, known.length ? known.sort((a, b) => a - b)[Math.floor(known.length / 2)] : 0);
      up.sort((a, b) => { const x = RT[a.id] && RT[a.id].n ? RT[a.id].ms : mid, y = RT[b.id] && RT[b.id].n ? RT[b.id].ms : mid; return (x - y) || (a.pri - b.pri) }) }
    return up.concat(down);   /* providers in cool-down are still tried last, so a fully down channel recovers by itself */
  }
  async function callOne(p, msgs, max, signal) {
    const t0 = performance.now(), lim = new AbortController(), tm = setTimeout(() => lim.abort(), T_ASK), onAb = () => lim.abort(); if (signal) signal.addEventListener('abort', onAb);
    try { const r = await fetch(p.base + '/chat/completions', { method: 'POST', signal: lim.signal, headers: { 'Authorization': 'Bearer ' + p.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: p.model, messages: msgs, max_tokens: max }) });
      const j = await r.json(); if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || r.status); let a = String(((j.choices || [{}])[0].message || {}).content || '');
      if (!a && max < 2500) { const r2 = await fetch(p.base + '/chat/completions', { method: 'POST', signal: lim.signal, headers: { 'Authorization': 'Bearer ' + p.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: p.model, messages: msgs, max_tokens: 3000 }) }); const j2 = await r2.json(); if (r2.ok) a = String(((j2.choices || [{}])[0].message || {}).content || '') }
      if (!a) throw new Error('empty answer');
      const ms = performance.now() - t0; meter(p.id, true, ms); rtOk(p.id, ms); return a.replace(/^\s*\[\?\]\s*/, '') }
    catch (e) { if (!(signal && signal.aborted)) { meter(p.id, false, performance.now() - t0); rtBad(p.id, String(e.message || e)) } else { const r = rtGet(p.id), el = performance.now() - t0 + HEDGE; if (!r.n || r.ms < el) { r.ms = Math.round(Math.max(r.ms, el)); r.n = Math.max(1, r.n); rtSave() } } throw new Error(p.name + ': ' + (lim.signal.aborted && !(signal && signal.aborted) ? 'timeout' : (e.message || e))) }
    finally { clearTimeout(tm); if (signal) signal.removeEventListener('abort', onAb) }
  }
  function askRouted(C, msgs, max, task) {
    const L = route(C, task); return new Promise((res, rej) => { let i = 0, live = 0, done = false, errs = [], hedge = 0; const stop = new AbortController();
      const next = () => { if (done || i >= L.length) { if (!live && !done) rej(new Error(errs.join(' · ') || 'no provider')); return } const p = L[i++]; live++;
        clearTimeout(hedge); if (i < L.length) hedge = setTimeout(next, HEDGE);
        callOne(p, msgs, max, stop.signal).then(a => { if (done) return; done = true; clearTimeout(hedge); stop.abort(); res(a) }).catch(e => { live--; if (done) return; errs.push(e.message); clearTimeout(hedge); next() }) };
      next() }) }
  window.VXAI_ROUTE = () => { const C = chain(); return route(C).map(p => ({ id: p.id, name: p.name, ms: RT[p.id] && RT[p.id].n ? RT[p.id].ms : null, coolDownUntil: RT[p.id] && RT[p.id].until > Date.now() ? new Date(RT[p.id].until).toISOString() : null })) };
  const PLAT = (() => { const m = location.pathname.match(/\/([\w-]+)\/(?:index\.html)?$/); return m ? m[1] : 'home' })();
  const USE_K = 'vxaiUse';
  function meter(pid, ok, ms) {
    try { const U = JSON.parse(localStorage.getItem(USE_K) || '{}'), d = new Date().toISOString().slice(0, 10); const a = ((U[d] = U[d] || {})[pid] = U[d][pid] || { ok: 0, err: 0, ms: 0, pg: {} }); ok ? a.ok++ : a.err++; a.ms += Math.round(ms || 0); a.pg[PLAT] = (a.pg[PLAT] || 0) + 1; localStorage.setItem(USE_K, JSON.stringify(U)); } catch (e) {}
    clearTimeout(meter.t); meter.t = setTimeout(flushUse, 20000);
  }
  async function flushUse() {
    let U; try { U = JSON.parse(localStorage.getItem(USE_K) || '{}') } catch (e) { return } if (!Object.keys(U).length) return;
    try { const CL = await needCloud(); if (!CL || !CL.on) return;
      for (let k = 0; k < 3; k++) { const j = (await CL.getDoc('ai-usage')) || { d: {} }; j.d = j.d || {};
        Object.keys(U).forEach(d => Object.keys(U[d]).forEach(pid => { const a = U[d][pid], b = ((j.d[d] = j.d[d] || {})[pid] = j.d[d][pid] || { ok: 0, err: 0, ms: 0, pg: {} }); b.ok += a.ok; b.err += a.err; b.ms += a.ms; Object.keys(a.pg || {}).forEach(g => { b.pg[g] = (b.pg[g] || 0) + a.pg[g] }) }));
        Object.keys(j.d).sort().slice(0, -60).forEach(d => delete j.d[d]);
        try { await CL.putDoc('ai-usage', { t: Date.now(), d: j.d }, j.t || 0); localStorage.removeItem(USE_K); return } catch (e) { if (!e.conflict) return } }
    } catch (e) {}
  }
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushUse() });

  let ctl = null;
  async function online(msgs) {
    if (!VIAHUB) { const C = chain(); if (C.length) return onlineChain(msgs, route(C)); }
    ctl = new AbortController();
    let r;
    if (VIAHUB) return viaHub(msgs);
    try {
      r = await fetch(API + '/chat/completions', { method: 'POST', signal: ctl.signal, headers: { 'Authorization': 'Bearer ' + SRV.k, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: cfg.model, messages: msgs, stream: true, max_tokens: 3000 }) });
      if (!r.ok) { let t = ''; try { const j = await r.json(); t = (j.error && j.error.message) || ''; } catch (e) {}
        // Free Coarena accounts only allow some models: switch to a free one and retry once.
        if ((r.status === 402 || /free tier/i.test(t)) && cfg.model !== 'gpt-6-luna' && !msgs.__retry) { cfg.model = 'gpt-6-luna'; label(); msgs.__retry = 1; ctl = null; return online(msgs); }
        throw new Error(r.status + ' ' + t); }
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', id = '';
      for (;;) {
        const { value, done } = await rd.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let i; while ((i = buf.indexOf('\n')) >= 0) {
          const ln = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!ln.startsWith('data:')) continue; const d = ln.slice(5).trim(); if (d === '[DONE]') continue;
          try { const j = JSON.parse(d); id = id || j.id || ''; const x = j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content; if (x && cur) { cur.textContent += x; log.scrollTop = log.scrollHeight; } } catch (e) {}
        }
      }
      const el = cur; finish(); meter('coarena', true, 0); if (id && el) rateBar(el, id);
    } catch (e) { const el = cur; finish(); if (e.name === 'AbortError') return; meter('coarena', false, 0); if (el && !el.textContent) el.remove(); sys('خطا: ' + String(e.message || e).replace(/</g, '&lt;')); }
  }
  async function onlineChain(msgs, C) {
    let lastErr = '';
    for (const p of C) {
      ctl = new AbortController(); const t0 = performance.now(), my = ctl; let slow = false, ft = setTimeout(() => { slow = true; my.abort() }, T_FIRST);
      try {
        const r = await fetch(p.base + '/chat/completions', { method: 'POST', signal: ctl.signal, headers: { 'Authorization': 'Bearer ' + p.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: p.model, messages: msgs, stream: true, max_tokens: 3000 }) });
        if (!r.ok) { let t = ''; try { const j = await r.json(); t = (j.error && (j.error.message || j.error)) || '' } catch (e) {} throw new Error(r.status + ' ' + t) }
        const rd = r.body.getReader(), td = new TextDecoder(); let buf = '', id = '', got = false;
        for (;;) { const { value, done } = await rd.read(); if (done) break; buf += td.decode(value, { stream: true }); let i;
          while ((i = buf.indexOf('\n')) >= 0) { const ln = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!ln.startsWith('data:')) continue; const d = ln.slice(5).trim(); if (d === '[DONE]') continue;
            try { const j = JSON.parse(d); id = id || j.id || ''; const x = j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content; if (x && cur) { if (!got) { clearTimeout(ft); rtOk(p.id, performance.now() - t0) } got = true; cur.textContent += x; log.scrollTop = log.scrollHeight; } } catch (e) {} } }
        if (!got) throw new Error('پاسخ خالی');
        meter(p.id, true, performance.now() - t0); const el = cur; finish(); if (id && el && /coarena\.ai/.test(p.base)) rateBar(el, id); return;
      } catch (e) { clearTimeout(ft); if (e.name === 'AbortError' && !slow) { const el = cur; finish(); return } meter(p.id, false, performance.now() - t0); rtBad(p.id, String(e.message || e)); lastErr = p.name + ': ' + (slow ? 'no answer in ' + (T_FIRST / 1000) + ' s' : (e.message || e)); if (cur) cur.textContent = ''; }
    }
    const el = cur; finish(); if (el && !el.textContent) el.remove(); sys('خطا: هیچ‌کدام از سرویس‌های هوش مصنوعی پاسخ ندادند — ' + String(lastErr).replace(/</g, '&lt;'));
  }
  async function viaHub(msgs) {
    try {
      const sysm = msgs[0] && msgs[0].role === 'system' ? msgs[0].content : '';
      const r = await fetch('/api/v1/ai/stream', { method: 'POST', signal: ctl.signal, headers: { 'Authorization': 'Bearer ' + htok(), 'Content-Type': 'application/json' }, body: JSON.stringify({ system: sysm, messages: msgs.filter(m => m.role !== 'system'), model: cfg.model }) });
      if (!r.ok) { let t = ''; try { t = (await r.json()).error || ''; } catch (e) {} throw new Error(r.status === 401 ? 'ابتدا وارد شوید' : r.status === 501 ? 'کلید هوش مصنوعی روی سرور تنظیم نشده' : r.status + ' ' + t); }
      const rd = r.body.getReader(), dec = new TextDecoder(); let buf = '', id = '';
      for (;;) {
        const { value, done } = await rd.read(); if (done) break;
        buf += dec.decode(value, { stream: true }); let i;
        while ((i = buf.indexOf('\n')) >= 0) { const ln = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!ln.startsWith('data:')) continue;
          try { const j = JSON.parse(ln.slice(5)); if (j.t && cur) { cur.textContent += j.t; log.scrollTop = log.scrollHeight; } if (j.id) id = j.id; } catch (e) {} }
      }
      const el = cur; finish(); if (id && el) rateBar(el, id);
    } catch (e) { const el = cur; finish(); if (e.name === 'AbortError') return; if (el && !el.textContent) el.remove(); sys('خطا: ' + String(e.message || e).replace(/</g, '&lt;')); }
  }
  async function logQA(q, a, na) {
    try { const CL = await needCloud(); if (!CL || !CL.on || !q) return; let u = ''; try { u = (JSON.parse(localStorage.getItem('vxSess') || 'null') || {}).u || '' } catch (e) {}
      const it = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), u, page: (document.title || location.pathname).slice(0, 60), q: q.slice(0, 600), a: String(a || '').slice(0, 1500), na: na ? 1 : 0 };
      for (let k = 0; k < 3; k++) { const j = (await CL.getDoc('ai-log')) || { items: [] }; const L = (j.items || []).concat([it]).slice(-600); try { await CL.putDoc('ai-log', { t: Date.now(), items: L }, j.t || 0); break } catch (e) { if (!e.conflict) throw e } }
      return it.id; } catch (e) { }
  }
  async function markQA(id, o) { try { const CL = await needCloud(); const j = await CL.getDoc('ai-log'); if (!j) return; (j.items || []).forEach(x => { if (x.id === id) Object.assign(x, o) }); await CL.putDoc('ai-log', { t: Date.now(), items: j.items }, j.t || 0) } catch (e) { } }
  async function flagQA(id) { try { const CL = await needCloud(); const j = await CL.getDoc('ai-log'); if (!j) return; (j.items || []).forEach(x => { if (x.id === id) x.na = 2 }); await CL.putDoc('ai-log', { t: Date.now(), items: j.items }, j.t || 0) } catch (e) { } }
  /* VX-109 actions: a page that sets window.VXAI_ACT lets the assistant record what it is told (typed or spoken) */
  function runActions(el) { if (!window.VXAI_ACT || !el) return; const t = el.textContent, re = /```\s*action\s*([\s\S]*?)```/gi; let m, acts = [];
    while ((m = re.exec(t))) { try { acts.push(JSON.parse(m[1].trim())) } catch (e) { } }
    if (!acts.length) return; el.textContent = t.replace(re, '').trim() || 'Done.';
    acts.forEach(a => { const n = document.createElement('div'); n.className = 'm sys vxact'; n.textContent = '… ' + (a.type || 'action'); log.appendChild(n); log.scrollTop = log.scrollHeight;
      Promise.resolve().then(() => VXAI_ACT.run(a)).then(r => { n.textContent = r; n.classList.add('ok') }, e => { n.textContent = '✕ ' + (e && e.message || e); n.classList.add('err') }) }) }
  function postAnswer(el) { runActions(el); if (!el || !el.textContent) return; let t = el.textContent, na = /^\s*\[\?\]/.test(t); if (na) t = t.replace(/^\s*\[\?\]\s*/, ''); if (window.__vxChat) { __vxChat.add('a', t); el.innerHTML = __vxChat.md(t); __vxChat.tools(el, t) } else el.textContent = t; if (na) { const n = document.createElement('div'); n.className = 'm sys'; n.textContent = 'این پرسش برای بررسی به مدیر سیستم فرستاده شد.'; el.after(n); }
    el.classList.add('vxtype'); try { window.vxScramble && vxScramble(el) } catch (e) {}
    el.__vxq = lastQ; el.__vxa = t; logQA(lastQ, t, na).then(id => { if (id) el.dataset.qa = id; try { window.dispatchEvent(new CustomEvent('vxai-answer', { detail: { q: lastQ, a: t, na } })) } catch (e) { } }); }
  function finish() { if (cur && cur.textContent) { postAnswer(cur); hist.push({ role: 'assistant', content: cur.textContent }); if (window.__vxSay) window.__vxSay(cur.textContent); } cur = null; gen = false; ctl = null; fab.classList.remove('busy'); btn.textContent = '↑'; }
  function rateBar(el, id) {
    const d = document.createElement('div'); d.className = 'rate';
    d.innerHTML = '<button type="button" data-r="up" title="خوب">👍</button><button type="button" data-r="down" title="بد">👎</button>';
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]'); if (!b) return;
      const on = b.classList.contains('on'); d.querySelectorAll('button').forEach(x => x.classList.remove('on')); if (!on) b.classList.add('on');
      if (!on && b.dataset.r === 'down' && el.dataset.qa) flagQA(el.dataset.qa);
      if (!on && b.dataset.r === 'up' && el.dataset.qa) markQA(el.dataset.qa, { g: 1 }); if (!on && b.dataset.r === 'up' && el.__vxq) learnFromGood(el.__vxq, el.__vxa || el.textContent);
      if (VIAHUB) { fetch('/api/v1/ai/feedback', { method: 'POST', headers: { 'Authorization': 'Bearer ' + htok(), 'Content-Type': 'application/json' }, body: JSON.stringify({ request_id: id, rating: on ? null : b.dataset.r }) }).catch(() => {}); return; }
      fetch(API + '/feedback', { method: 'POST', headers: { 'Authorization': 'Bearer ' + SRV.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ request_id: id, rating: on ? null : b.dataset.r }) }).catch(() => {});
    });
    el.after(d);
  }

  const btn = box.querySelector('form button[type=submit]');
  function send(q, regen) { if (window.VXAI_PREFIX && q && !regen) { q = window.VXAI_PREFIX + q; window.VXAI_PREFIX = '' }
    q = (q || '').trim(); if (!q) return; lastQ = q;
    if (gen) return;
    const isOn = cfg.mode !== 'local';
    if (isOn && !SRV.k && !VIAHUB) { setEl.hidden = false; loadModels(); kst(); sys('دستیار هنوز راه‌اندازی نشده: مدیر باید در کنترل پنل ← «هوش مصنوعی» کلید Coarena را وارد کند.'); return; }
    const quick = !isOn && facts(q); if (quick) { msg('u', q); msg('a', quick); if (window.__vxSay) window.__vxSay(quick); return; }
    if (!isOn) ensureWorker();
    msg('u', q); hist.push({ role: 'user', content: q }); hist = hist.slice(-4); if (window.__vxChat && !regen) __vxChat.add('u', q);
    cur = msg('a', ''); gen = true; fab.classList.add('busy'); btn.textContent = '■';
    const msgs = [{ role: 'system', content: context(q) }].concat(hist); window.VXAI.last = msgs;
    if (isOn) online(msgs); else worker.postMessage({ t: 'chat', messages: msgs });
  }
  box.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); if (gen) { if (ctl) ctl.abort(); else if (worker) worker.postMessage({ t: 'stop' }); return; } send(ta.value); ta.value = ''; });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); box.querySelector('form').requestSubmit(); } });
  box.querySelectorAll('.chips button').forEach(b => b.addEventListener('click', () => send(b.textContent)));
  box.querySelector('[data-x=close]').addEventListener('click', toggle);
  const fullB = box.querySelector('[data-x=full]');
  function needTabs() { if (window.__vxTabs) return; window.__vxTabs = 1; ['freetier-core.js?v=1', 'tabs.js?v=3'].forEach(f => { const sc = document.createElement('script'); sc.src = new URL(f, BASE).href; document.head.appendChild(sc) }) }
  function setFull(on) { if (window.VX_MOBILE) on = false; /* phone: one clean chat, no platform tabs */ if (on) needTabs(); box.classList.toggle('full', on); fullB.textContent = on ? '⤡' : '⤢'; fullB.title = on ? 'Small window' : 'Full-screen assistant'; try { localStorage.setItem('vxaiFull', on ? '1' : '0') } catch (e) {} }
  fullB.addEventListener('click', () => setFull(!box.classList.contains('full')));
  try { if (localStorage.getItem('vxaiFull') === '1') setFull(true) } catch (e) {}
  if (/^#ai$/.test(location.hash)) setTimeout(() => { setFull(true); if (!box.classList.contains('open')) toggle(); }, 800);
  loadKB(); loadSnap(); loadLearn();
  // The reset action is wired below, after the guarded conversation controller.

  // ── voice: speak the question (Web Speech recognition) and optionally hear the answer (speech synthesis)
  const mic = box.querySelector('.mic'), ttsB = box.querySelector('[data-x=tts]');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, recOn = false, tts = false;
  try { tts = localStorage.getItem('vxaiTts') === '1'; } catch (e) {}
  if (!('speechSynthesis' in window)) ttsB.hidden = true;
  const ttsPaint = () => { ttsB.classList.toggle('on', tts); ttsB.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10z"/>' + (tts ? '<path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>' : '<path d="M17 9l4 6M21 9l-4 6"/>') + '</svg>'; ttsB.title = tts ? 'خواندن پاسخ: روشن' : 'خواندن پاسخ: خاموش'; ttsB.setAttribute('aria-pressed', String(tts)); };
  ttsPaint();
  /* VX-135 Mine switch: while it is on (its own colour), every answer is kept on the user's private page «Mine» */
  let mineOn = false; try { mineOn = localStorage.getItem('vxMineOn') === '1' } catch (e) {}
  const mineB = document.createElement('button'); mineB.type = 'button'; mineB.className = 'minesw';
  /* VX-150 Mine sits next to the message box (desktop) or under the tiles above the Talk button (phone); while on, the whole screen gets a Mine-coloured glow */
  if (!window.VXMINE_ADD) window.VXMINE_ADD = function (it) { let o = { items: [] }; try { const v = JSON.parse(localStorage.getItem('vxMine') || 'null'); if (v && v.items) o = v } catch (e) {} it.id = 'm' + Date.now().toString(36); it.ts = Date.now(); o.items.unshift(it); try { localStorage.setItem('vxMine', JSON.stringify(o)) } catch (e) {} try { window.VXPREFS && VXPREFS.push && VXPREFS.push() } catch (e) {} };
  const glow = document.createElement('div'); glow.id = 'vxMineGlow'; glow.setAttribute('aria-hidden', 'true'); document.body.appendChild(glow);
  const minePaint = () => { mineB.hidden = !window.VXMINE_ADD; mineB.classList.toggle('on', mineOn); document.documentElement.classList.toggle('mineglow', mineOn && box.classList.contains('open')); mineB.textContent = mineOn ? '● Mine' : '○ Mine'; mineB.title = mineOn ? 'On: answers are saved to your page «Mine»' : 'Off: tap to save answers to your page «Mine»'; mineB.setAttribute('aria-pressed', mineOn) };
  minePaint(); setTimeout(minePaint, 3000);
  mineB.addEventListener('click', () => { mineOn = !mineOn; try { localStorage.setItem('vxMineOn', mineOn ? '1' : '0') } catch (e) {} minePaint() });
  window.addEventListener('vxai-answer', e => { if (!mineOn || !window.VXMINE_ADD || !e.detail || !e.detail.a) return; try { VXMINE_ADD({ t: String(e.detail.q || 'Answer').slice(0, 90), q: '', a: String(e.detail.a).replace(/```action[\s\S]*?```/g, '').trim() }) } catch (x) {} });
  ttsB.addEventListener('click', () => { tts = !tts; try { localStorage.setItem('vxaiTts', tts ? '1' : '0'); } catch (e) {} if (!tts) try { speechSynthesis.cancel(); } catch (e) {} ttsPaint(); });
  const isFa = (t) => /[؀-ۿ]/.test(t);
  function say(t) {
    if (!tts || !t || !('speechSynthesis' in window)) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/[*#`_>|]/g, ' ').slice(0, 1200)); u.lang = isFa(t) ? 'fa-IR' : 'en-US';
      const v = speechSynthesis.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(u.lang.slice(0, 2))); if (v) u.voice = v; u.rate = 1.02; speechSynthesis.speak(u); } catch (e) {}
  }
  window.__vxSay = say;
  /* VX-140 pages can put question cards into the AI conversation and start voice */
  window.VXAI_UI = { log: () => log, mic: () => mic.click(), send: (q) => send(q), box: () => box };
  // Voice input = record with the microphone (MediaRecorder) + Whisper in the browser (shared/ai/stt.js). Works in Safari on iPad;
  // the browser asks for microphone permission on the first tap.
  let micLang = 'fa'; try { micLang = localStorage.getItem('vxaiMicLang') || 'fa'; } catch (e) {}
  const lngB = box.querySelector('.lng'); const lngPaint = () => { lngB.textContent = micLang === 'en' ? 'EN' : 'فا'; lngB.title = micLang === 'en' ? 'زبان گفتار: انگلیسی' : 'زبان گفتار: فارسی'; }; lngPaint();
  lngB.addEventListener('click', () => { micLang = micLang === 'en' ? 'fa' : 'en'; try { localStorage.setItem('vxaiMicLang', micLang); } catch (e) {} lngPaint(); });
  let sttW = null, sttReady = false, sttId = 0, mr = null, stream = null, recT = 0, recHint = null;
  function stt() {
    if (sttW) return sttW;
    sttW = new Worker(BASE + 'stt.js', { type: 'module' });
    sttW.onmessage = (e) => { const m = e.data;
      if (m.t === 'prog' && recHint && !sttReady) recHint.textContent = 'بار اول: دریافت مدل تبدیل صدا… ' + m.p + '٪';
      if (m.t === 'ready') sttReady = true;
      if (m.t === 'text') { if (recHint) { recHint.remove(); recHint = null; } mic.classList.remove('busy'); if (m.text) { ta.value = ''; send(m.text); } else sys('صدایی تشخیص داده نشد؛ دوباره امتحان کنید.'); }
      if (m.t === 'err') { if (recHint) { recHint.remove(); recHint = null; } mic.classList.remove('busy'); const oom = /allocate|Aborted|memory|buffer/i.test(String(m.e)); if (oom) { try { localStorage.setItem('vxSttBad', '1') } catch (e) {} try { sttW.terminate() } catch (e) {} sttW = null; sttReady = false; } sys(oom && SR ? 'This device does not have enough memory for the voice model. From now on the phone\'s own speech recognition is used — tap 🎙 again.' : 'تبدیل صدا انجام نشد: ' + String(m.e).replace(/</g, '&lt;')); }
    };
    return sttW;
  }
  async function toPcm16k(blob) {
    const AC = window.AudioContext || window.webkitAudioContext; const ac = new AC();
    const buf = await ac.decodeAudioData(await blob.arrayBuffer()); try { ac.close(); } catch (e) {}
    const len = Math.max(1, Math.ceil(buf.duration * 16000)); const oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, len, 16000);
    const src = oc.createBufferSource(); src.buffer = buf; src.connect(oc.destination); src.start(); const r = await oc.startRendering(); return r.getChannelData(0);
  }
  function stopRec() { if (mr && mr.state !== 'inactive') try { mr.stop(); } catch (e) {} clearTimeout(recT); }
  mic.addEventListener('click', async () => {
    if (mic.classList.contains('busy')) return;
    if (mr && mr.state === 'recording') { stopRec(); return; }
    /* VX-130: phones can't hold the in-browser Whisper model (out of memory: "failed to allocate buffer", "Aborted()").
       On phones — or once Whisper failed on this device — use the phone's own speech recognition (Chrome on Android, Safari on iPhone/iPad), which is free and needs no download. */
    let sttBad = false; try { sttBad = localStorage.getItem('vxSttBad') === '1' } catch (e) {}
    if (SR && (window.VX_MOBILE || sttBad || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent))) { if (recOn) { recKeep = false; try { rec.stop() } catch (e) { resetRec() } return } startRec(micLang === 'en' ? 'en-US' : 'fa-IR'); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { sys('این مرورگر ضبط صدا را پشتیبانی نمی‌کند؛ از دکمه‌ی 🎤 صفحه‌کلید استفاده کنید.'); return; }
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { sys(e && e.name === 'NotAllowedError' ? 'اجازه‌ی میکروفون داده نشد. در Safari: آیکن «aA» کنار نشانی ← Website Settings ← Microphone ← Allow.' : 'میکروفون در دسترس نیست: ' + String(e && e.message || e)); return; }
    stt(); if (!sttReady) sttW.postMessage({ t: 'load' });
    const chunks = []; mr = new MediaRecorder(stream);
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = async () => {
      mic.classList.remove('rec'); try { stream.getTracks().forEach(t => t.stop()); } catch (e) {}
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/mp4' }); if (!blob.size) { if (recHint) { recHint.remove(); recHint = null; } return; }
      mic.classList.add('busy'); if (recHint) recHint.textContent = sttReady ? 'در حال تبدیل صدا به متن…' : 'بار اول: دریافت مدل تبدیل صدا (حدود ۷۷ مگابایت)…';
      try { const pcm = await toPcm16k(blob); stt().postMessage({ t: 'stt', id: ++sttId, audio: pcm, lang: micLang === 'en' ? 'english' : 'persian' }, [pcm.buffer]); }
      catch (e) { mic.classList.remove('busy'); if (recHint) { recHint.remove(); recHint = null; } sys('خواندن صدای ضبط‌شده ممکن نشد.'); }
    };
    mr.start(); mic.classList.add('rec'); if (recHint) recHint.remove(); recHint = sys('🎙 در حال شنیدن… حرفتان که تمام شد دوباره 🎙 را بزنید');
    recT = setTimeout(stopRec, 30000);
  });
  const ERR = { 'not-allowed': 'اجازه‌ی میکروفون داده نشده. در Safari: آیکن «aA» کنار نشانی ← Website Settings ← Microphone ← Allow.',
    'service-not-allowed': 'تبدیل صدا به متن در این دستگاه خاموش است. در iPad: Settings ← General ← Keyboard ← Enable Dictation را روشن کنید (و Siri).',
    'audio-capture': 'میکروفونی پیدا نشد یا برنامه‌ی دیگری از آن استفاده می‌کند.', 'network': 'برای تبدیل صدا به اینترنت نیاز است.',
    'no-speech': 'صدایی شنیده نشد؛ دوباره 🎙 را بزنید و صحبت کنید.', 'language-not-supported': 'زبان فارسی برای تبدیل صدا پشتیبانی نشد؛ به انگلیسی امتحان شد.' };
  let hint = null, dog = 0, recKeep = false, recT0 = 0, recAcc = '';   /* VX-176 longer talks: keep listening through pauses (6 s of silence ends it), restart when the browser cuts off, up to 3 minutes */
  function resetRec(m) { recOn = false; clearTimeout(dog); mic.classList.remove('rec'); if (hint) { hint.remove(); hint = null; } try { rec && rec.abort(); } catch (e) {} if (m) sys(m); }
  function startRec(lang, retried, cont) {
    if (!cont) { recKeep = true; recT0 = Date.now(); recAcc = ta.value ? ta.value + ' ' : '' }
    rec = new SR(); rec.lang = lang; rec.interimResults = true; rec.continuous = !/Android/i.test(navigator.userAgent);   /* VX-187: Android Chrome repeats earlier sentences in continuous mode; there we listen in short turns and restart (recKeep) instead */ rec.maxAlternatives = 1;
    const base = recAcc; let finalT = '', any = !!cont, err = '';
    let started = false;
    rec.onstart = () => { started = true; };
    rec.onaudiostart = () => { started = true; };
    rec.onresult = (e) => { any = true; started = true; clearTimeout(dog); dog = setTimeout(() => { recKeep = false; try { rec.stop(); } catch (x) {} }, 6000); let it = '', F = []; for (let i = 0; i < e.results.length; i++) { const r = e.results[i], t = String(r[0].transcript || '').trim(); if (!t) continue; if (!r.isFinal) { it += (it ? ' ' : '') + t; continue; } const pv = F[F.length - 1]; if (pv && (t === pv || pv.endsWith(t))) continue; if (pv && t.startsWith(pv)) F[F.length - 1] = t; else F.push(t); }
      /* VX-187: rebuild from all results each time and drop repeats (before: finals were appended again on every event, so one sentence was written over and over) */
      finalT = F.join(' '); if (finalT && base.trim().endsWith(finalT)) finalT = ''; if (it && (finalT.endsWith(it) || it === finalT)) it = ''; ta.value = base + finalT + (finalT && it ? ' ' : '') + it; };
    rec.onerror = (e) => { err = e.error || 'error'; };
    rec.onend = () => {
      clearTimeout(dog); recOn = false; mic.classList.remove('rec'); if (hint && !(recKeep && Date.now() - recT0 < 180000)) { hint.remove(); hint = null; }
      if (err === 'language-not-supported' && !retried) { sys(ERR[err]); return startRec('en-US', true); }
      recAcc = (base + finalT).trim() ? (base + finalT).trim() + ' ' : base;
      if (recKeep && (!err || err === 'no-speech') && Date.now() - recT0 < 180000) { ta.value = recAcc; return startRec(lang, retried, true) }   /* the browser stopped by itself: keep listening */
      recKeep = false;
      if (err && err !== 'aborted') { sys(ERR[err] || ('تبدیل صدا انجام نشد (' + err + ')')); return; }
      const q = recAcc.trim() || (any ? ta.value.trim() : '');
      if (q) { ta.value = ''; send(q); } else if (!err) sys(ERR['no-speech']);
    };
    if (!cont) { if (hint) hint.remove(); hint = sys('🎙 در حال شنیدن… صحبت کنید (برای توقف دوباره بزنید)'); }
    try { rec.start(); recOn = true; mic.classList.add('rec'); } catch (e) { resetRec('شروع ضبط صدا ممکن نشد: ' + String(e.message || e).replace(/</g, '&lt;')); return; }
    // Safari on iPad sometimes starts but never answers: stop after a while and explain.
    dog = setTimeout(() => { if (recOn && !any) resetRec(started ? 'صدایی دریافت نشد؛ دوباره 🎙 را بزنید و بلافاصله صحبت کنید.' : 'مرورگر به میکروفون پاسخ نداد. اگر در iPad هستید: Settings ← General ← Keyboard ← Enable Dictation را روشن کنید؛ یا داخل کادر پیام دکمه‌ی 🎤 صفحه‌کلید را بزنید.'); }, 8000);
  }
  ta.addEventListener('input', () => { ta.style.height = '32px'; ta.style.height = Math.min(90, ta.scrollHeight) + 'px'; });
  /* owner rule 1405/09/14: every AI button in the ecosystem opens the AI platform page (VERTEX/ai/) instead of a box on top of the page.
     Questions sent from other pages travel with ?q= and are asked there. VXAI.ask (answers inside a page's own feature) is unchanged. */
  function goAI(q) { try { chSave() } catch (e) { } location.href = AIROOT + (/\/msp-bi\//.test(location.pathname) ? 'msp-bi/?ai=1' + (q ? '&q=' + encodeURIComponent(q) : (CH.cur ? '&c=' + encodeURIComponent(CH.cur) : '')) : 'ai/' + (q ? '?q=' + encodeURIComponent(q) : (CH.cur ? '?c=' + encodeURIComponent(CH.cur) : ''))) }
  function toggle() { if (!window.VXAI_PAGE && !window.VX_MOBILE && !box.classList.contains('open')) return goAI(); /* phone app: AI opens as a tab, in place */ box.classList.toggle('open'); if (box.classList.contains('open')) { if (cfg.mode === 'local') ensureWorker(); else loadModels(); if (!window.VX_MOBILE) ta.focus(); } }
  fab.addEventListener('click', toggle);
  // Programmatic one-shot question (no chat UI): used by page widgets (e.g. the home spotlight). Resolves to the answer text.
  async function ask(q, sysTxt, opt) {
    opt = opt || {}; if (cfg.enabled === false) throw new Error('off');
    const msgs = [{ role: 'system', content: opt.raw ? (sysTxt || '') : (sysTxt || '') + '\n\n' + context(q) }, { role: 'user', content: q }];
    if (VIAHUB && cfg.mode !== 'local') { const r = await fetch('/api/v1/ai', { method: 'POST', headers: { 'Authorization': 'Bearer ' + htok(), 'Content-Type': 'application/json' }, body: JSON.stringify({ system: msgs[0].content, prompt: q, model: cfg.model }) }); const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status); return j.text || ''; }
    const C = chain();
    if (cfg.mode !== 'local' && C.length) { let le = '';
      return askRouted(C, msgs, opt.max || 700, opt.task); }
    if (cfg.mode === 'local' || !SRV.k) throw new Error('no-online-ai');
    const call = async (model) => fetch(API + '/chat/completions', { method: 'POST', headers: { 'Authorization': 'Bearer ' + SRV.k, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, messages: msgs, max_tokens: opt.max || 700 }) });
    let r = await call(cfg.model); if (r.status === 402 && cfg.model !== 'gpt-6-luna') r = await call('gpt-6-luna');
    const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || r.status);
    return String(((j.choices || [{}])[0].message || {}).content || '').replace(/^\s*\[\?\]\s*/, '');
  }
  // ── ChatGPT-like page: conversations archive (this device + online per user), new chat, search, rename, pin, delete, export, markdown, copy, regenerate
  const side = box.querySelector('#vxaiSide');
  const who = () => { try { return (JSON.parse(localStorage.getItem('vxSess') || 'null') || {}).u || 'guest' } catch (e) { return 'guest' } };
  const CK = () => 'vxaiChats.' + who(), DOCN = () => 'ai-chats-' + String(who()).toLowerCase().replace(/[^a-z0-9._-]/g, '_').slice(0, 40);
  let CH = { list: [], cur: '' }, chSaveT = 0, chQ = '';
  /* VX-036 capabilities: named instruction sets (like custom assistants). Cloud doc ai-skills {t, items:[{id,n,ic,p}]}; the ecosystem admin adds/removes them. */
  let SK = [], SKP = '', skOpen = true, skForm = false; try { skOpen = localStorage.getItem('vxaiSkOpen') !== '0' } catch (e) { }
  const isAdm = () => { try { const x = JSON.parse(localStorage.getItem('vxSess') || sessionStorage.getItem('vxSess') || 'null'); return !!(x && x.role === 'admin') } catch (e) { return false } };
  async function skLoad() { try { const CL = await needCloud(); if (CL && CL.on) { const j = await CL.getDoc('ai-skills'); SK = (j && j.items) || []; chSide() } } catch (e) { } }
  async function skSave() { const CL = await needCloud(); if (CL && CL.on) await CL.putDoc('ai-skills', { t: Date.now(), items: SK }) }
  const skCur = () => { const c = chCur(); const id = (c && c.sk) || SKP; return id ? SK.find(x => x.id === id) : null };
  function skChip() { const h = box.querySelector('.skchip'); const k = skCur(); if (h) { h.textContent = k ? k.n : ''; h.hidden = !k } }
  try { CH.list = JSON.parse(localStorage.getItem(CK()) || '[]') } catch (e) { }
  try { const f0 = JSON.parse(localStorage.getItem(CK() + ':f') || 'null'); if (f0) { CH.folders = f0.folders || []; CH.ft = f0.ft || 0 } } catch (e) { } if (!CH.folders) { CH.folders = []; CH.ft = 0 }
  const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function chCur() { return CH.list.find(c => c.id === CH.cur) }
  function chSave() { try { localStorage.setItem(CK(), JSON.stringify(CH.list.slice(0, 300))); localStorage.setItem(CK() + ':f', JSON.stringify({ folders: CH.folders, ft: CH.ft })) } catch (e) { } clearTimeout(chSaveT); chSaveT = setTimeout(async () => { try { const CL = await needCloud(); if (CL && CL.on) await CL.putDoc(DOCN(), { t: Date.now(), list: CH.list.slice(0, 300), folders: CH.folders, ft: CH.ft }) } catch (e) { } }, 2000) }
  async function chPull() { try { const CL = await needCloud(); if (!CL || !CL.on) return; const j = await CL.getDoc(DOCN()); if (!j || !j.list) return; if (j.folders && (j.ft || 0) > (CH.ft || 0)) { CH.folders = j.folders; CH.ft = j.ft; try { localStorage.setItem(CK() + ':f', JSON.stringify({ folders: CH.folders, ft: CH.ft })) } catch (e) { } } const by = {}; CH.list.concat(j.list).forEach(c => { if (!by[c.id] || (c.t || 0) > (by[c.id].t || 0)) by[c.id] = c }); CH.list = Object.values(by).filter(c => !c.del).sort((a, b) => b.t - a.t); try { localStorage.setItem(CK(), JSON.stringify(CH.list.slice(0, 300))) } catch (e) { } chSide() } catch (e) { } }
  function chAdd(r, c) { let ch = chCur(); if (!ch) { ch = { id: nid(), title: '', t: Date.now(), m: [] }; if (SKP) { ch.sk = SKP; SKP = '' } if (PENDF) { ch.f = PENDF; PENDF = '' } CH.list.unshift(ch); CH.cur = ch.id } ch.m.push({ r, c, t: Date.now() }); ch.t = Date.now(); if (!ch.title && r === 'u') ch.title = c.replace(/\s+/g, ' ').slice(0, 48); CH.list.sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.t - a.t); box.classList.add('has'); chSave(); chSide() }
  function esc2(t) { return String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])) }
  function md(t) {
    const blocks = []; t = String(t).replace(/```[\w-]*\n?([\s\S]*?)```/g, (m, c) => { blocks.push('<pre><code>' + esc2(c) + '</code></pre>'); return '\u0000' + (blocks.length - 1) + '\u0000' });
    let h = esc2(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|\s)\*([^*\n]+)\*/g, '$1<i>$2</i>');
    const L = h.split('\n'), out = []; let ul = 0, ol = 0, tb = [];
    const flushT = () => { if (!tb.length) return; const rows = tb.filter(r => !/^\s*\|?\s*:?-{2,}/.test(r)); out.push('<table>' + rows.map((r, i) => '<tr>' + r.replace(/^\s*\||\|\s*$/g, '').split('|').map(c => (i ? '<td>' : '<th>') + c.trim() + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table>'); tb = [] };
    const close = () => { if (ul) { out.push('</ul>'); ul = 0 } if (ol) { out.push('</ol>'); ol = 0 } };
    L.forEach(l => { if (/^\s*\|.*\|\s*$/.test(l)) { close(); tb.push(l); return } flushT();
      let m; if ((m = l.match(/^\s*[-*•]\s+(.*)/))) { if (!ul) { close(); out.push('<ul>'); ul = 1 } out.push('<li>' + m[1] + '</li>'); return }
      if ((m = l.match(/^\s*[\d۰-۹]+[.)]\s+(.*)/))) { if (!ol) { close(); out.push('<ol>'); ol = 1 } out.push('<li>' + m[1] + '</li>'); return }
      close(); if ((m = l.match(/^#{1,4}\s+(.*)/))) { out.push('<h4>' + m[1] + '</h4>'); return } out.push(l.trim() ? l + '<br>' : '<br>') });
    flushT(); close(); return out.join('').replace(/\u0000(\d+)\u0000/g, (m, i) => blocks[+i]).replace(/(<br>)+$/, '');
  }
  function tools(el, text) { if (el.nextElementSibling && el.nextElementSibling.classList.contains('tools')) return; const d = document.createElement('div'); d.className = 'tools';
    d.innerHTML = '<button type="button" data-t="copy" title="کپی">⧉ کپی</button><button type="button" data-t="regen" title="پاسخ دوباره">↻ دوباره</button>';
    d.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'copy') { try { navigator.clipboard.writeText(text); b.textContent = '✓ کپی شد'; setTimeout(() => b.textContent = '⧉ کپی', 1200) } catch (x) { } } else { const ch = chCur(); const lastU = ch && ch.m.slice().reverse().find(x => x.r === 'u'); if (lastU && !gen) { if (ch.m.length && ch.m[ch.m.length - 1].r === 'a') ch.m.pop(); hist = hist.filter((x, i, a) => !(i === a.length - 1 && x.role === 'assistant')); if (hist.length && hist[hist.length - 1].role === 'user') hist.pop(); el.remove(); d.remove(); const um = [...log.querySelectorAll('.m.u')].pop(); if (um) um.remove(); send(lastU.c, 1) } } });
    el.after(d) }
  function chShow(id) { CH.cur = id; setTimeout(skChip, 0); const ch = chCur(); log.querySelectorAll('.m,.rate,.tools').forEach(x => x.remove()); hist = []; if (ch) { ch.m.forEach(x => { const d = msg(x.r === 'u' ? 'u' : 'a', x.c); if (x.r === 'a') { d.innerHTML = md(x.c); tools(d, x.c) } }); hist = ch.m.slice(-4).map(x => ({ role: x.r === 'u' ? 'user' : 'assistant', content: x.c })) } box.classList.toggle('has', !!(ch && ch.m.length)); if (!ch || !ch.m.length) box.classList.remove('kbon'); box.classList.remove('sopen'); chSide(); log.scrollTop = log.scrollHeight }
  // The explicit New Conversation action creates and selects a visible empty draft.
  // Never switch a pending response into another conversation.
  let chUserNav = false;
  function chNew(create) {
    if (gen) { sys('Finish or stop the current response before starting a new conversation.'); return false; }
    SKP = ''; PENDF = ''; chUserNav = true; clearTimeout(side.t); chQ = '';
    if (create === true) {
      let draft = chCur();
      if (!draft || draft.m.length || draft.sk || draft.f) {
        draft = { id: nid(), title: '', t: Date.now(), m: [] };
        CH.list.unshift(draft);
      }
      CH.cur = draft.id;
      chSave();
      try { const u = new URL(location.href); u.searchParams.delete('c'); history.replaceState(null, '', u.href); } catch (e) {}
    } else CH.cur = '';
    log.querySelectorAll('.sys').forEach(x => x.remove());
    ta.value = '';
    chShow(CH.cur); skChip(); const key = box.querySelector('.type-key'); if (key) key.focus();
    return true;
  }
  function grp(t) { const d0 = new Date(); d0.setHours(0, 0, 0, 0); const D = 864e5; return t >= +d0 ? 'امروز' : t >= +d0 - D ? 'دیروز' : t >= +d0 - 7 * D ? '۷ روز گذشته' : t >= +d0 - 30 * D ? '۳۰ روز گذشته' : 'قدیمی‌تر' }
  function skHtml() { const cur = skCur(), adm = isAdm();
    return '<div class="sec' + (skOpen ? '' : ' cl0') + '"><button type="button" class="sh" data-a="sk-t" aria-expanded="' + skOpen + '"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>قابلیت‌ها <small style="opacity:.6;font-weight:400">' + SK.length + '</small></button>' + (adm ? '<button type="button" class="ad" data-a="sk-new" title="قابلیت تازه" aria-label="قابلیت تازه">+</button>' : '') + '</div>'
      + '<div class="skl"' + (skOpen ? '' : ' hidden') + '>'
      + (skForm ? '<form class="skf" data-a="sk-form"><input name="n" placeholder="نام قابلیت (مثلاً: نامه‌ی رسمی)" required maxlength="40"><input name="ic" placeholder="نشان یک‌حرفی (مثلاً: ن)" maxlength="2"><textarea name="p" placeholder="دستورالعمل: دستیار در این قابلیت چه کند و چطور پاسخ دهد" required></textarea><div><button type="submit" class="p">افزودن</button><button type="button" data-a="sk-cancel">انصراف</button></div></form>' : '')
      + SK.map(k => '<button type="button" class="sk' + (cur && cur.id === k.id ? ' on' : '') + '" data-a="sk-use" data-k="' + esc2(k.id) + '" title="' + esc2(k.p.slice(0, 160)) + '"><i>' + esc2(k.ic || k.n.slice(0, 1)) + '</i><span>' + esc2(k.n) + '</span>' + (adm ? '<b class="x" data-a="sk-del" data-k="' + esc2(k.id) + '" title="حذف">×</b>' : '') + '</button>').join('')
      + (!SK.length && !skForm ? '<div class="gp">' + (adm ? 'با + اولین قابلیت را بسازید.' : 'هنوز قابلیتی تعریف نشده.') + '</div>' : '') + '</div>' }
  const DOTS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>';
  function row(c) { return '<div class="it' + (c.id === CH.cur ? ' on' : '') + '" data-c="' + c.id + '"><button type="button" class="t" data-a="open" title="' + esc2(c.title || 'گفتگو') + '">' + (c.pin ? '<span class="pn">•</span>' : '') + esc2(c.title || 'New conversation') + '</button><button type="button" class="mo" data-a="menu" title="گزینه‌ها" aria-label="گزینه‌ها">' + DOTS + '</button></div>' }
  let fdOpen = true; try { fdOpen = localStorage.getItem('vxaiFdOpen') !== '0' } catch (e) { }
  function fdHtml(L) { const F = CH.folders || [];
    return '<div class="sec' + (fdOpen ? '' : ' cl0') + '"><button type="button" class="sh" data-a="fd-t" aria-expanded="' + fdOpen + '"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>پروژه‌ها <small style="opacity:.6;font-weight:400">' + F.length + '</small></button><button type="button" class="ad" data-a="fd-new" title="پروژه‌ی تازه" aria-label="پروژه‌ی تازه">+</button></div>'
      + '<div class="skl fdl"' + (fdOpen ? '' : ' hidden') + '>' + F.map(f => { const C = L.filter(c => c.f === f.id); return '<div class="fd' + (f.open ? ' op' : '') + '" data-f="' + f.id + '"><div class="fh"><button type="button" class="t" data-a="fd-o"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg><span>' + esc2(f.n) + '</span><small>' + C.length + '</small></button><button type="button" class="mo" data-a="fmenu" title="گزینه‌ها" aria-label="گزینه‌ها">' + DOTS + '</button></div>' + (f.open ? '<div class="fc">' + (C.map(row).join('') || '<div class="gp">خالی — گفتگو را با ⋯ به این پروژه ببرید</div>') + '</div>' : '') + '</div>' }).join('') + (!F.length ? '<div class="gp">با + پروژه بسازید و گفتگوها را در آن بگذارید.</div>' : '') + '</div>' }
  /* one small menu for ⋯, right-click and long-press */
  const mnu = document.createElement('div'); mnu.className = 'vxmenu'; mnu.hidden = true; box.appendChild(mnu);
  function menuAt(x, y, items) { mnu.innerHTML = items.map(i => i === '-' ? '<hr>' : '<button type="button" data-m="' + i[0] + '"' + (i[2] ? ' class="dg"' : '') + '>' + i[1] + '</button>').join(''); mnu.hidden = false; const r = box.getBoundingClientRect(), w = mnu.offsetWidth, h = mnu.offsetHeight; mnu.style.left = Math.max(6, Math.min(x - r.left - w, r.width - w - 6)) + 'px'; mnu.style.top = Math.max(6, Math.min(y - r.top, r.height - h - 6)) + 'px' }
  function chatMenu(id, x, y) { const ch = CH.list.find(c => c.id === id); if (!ch) return; mnu.dataset.c = id; mnu.dataset.f = '';
    menuAt(x, y, [['pin', ch.pin ? 'برداشتن سنجاق' : 'سنجاق کردن'], ['ren', 'تغییر نام'], '-'].concat((CH.folders || []).filter(f => f.id !== ch.f).map(f => ['mv:' + f.id, 'انتقال به «' + esc2(f.n) + '»'])).concat(ch.f ? [['mv:', 'بیرون از پروژه']] : []).concat([['mvnew', 'انتقال به پروژه‌ی تازه…'], '-', ['exp', 'دانلود'], ['del', 'حذف', 1]])) }
  function folderMenu(fid, x, y) { mnu.dataset.c = ''; mnu.dataset.f = fid; menuAt(x, y, [['fren', 'تغییر نام پروژه'], ['fnew', 'گفتگوی تازه در این پروژه'], '-', ['fdel', 'حذف پروژه (گفتگوها می‌مانند)', 1]]) }
  function newFolder(n) { n = (n || '').trim().slice(0, 40); if (!n) return null; const f = { id: 'f' + Date.now().toString(36), n, open: true }; CH.folders.push(f); CH.ft = Date.now(); return f }
  document.addEventListener('pointerdown', e => { if (!mnu.hidden && !mnu.contains(e.target) && !e.target.closest('[data-a=menu],[data-a=fmenu]')) mnu.hidden = true }, true);
  mnu.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m, id = mnu.dataset.c, fid = mnu.dataset.f, ch = CH.list.find(c => c.id === id), fo = (CH.folders || []).find(f => f.id === fid); mnu.hidden = true;
    if (ch) { if (m.indexOf('mv:') === 0) { ch.f = m.slice(3) || undefined; ch.t = Date.now(); chSave(); return chSide() } if (m === 'mvnew') { const f = newFolder(prompt('نام پروژه‌ی تازه:', '')); if (f) { ch.f = f.id; ch.t = Date.now(); chSave(); chSide() } return }
      const fake = side.querySelector('[data-c="' + id + '"] [data-a=open]'); if (fake) { fake.dataset.a = m; fake.click(); fake.dataset.a = 'open' } return }
    if (fo) { if (m === 'fren') { const n = prompt('نام پروژه:', fo.n); if (n && n.trim()) { fo.n = n.trim().slice(0, 40); CH.ft = Date.now(); chSave(); chSide() } }
      if (m === 'fdel') { if (!confirm('پروژه‌ی «' + fo.n + '» حذف شود؟ گفتگوهایش سر جایشان می‌مانند.')) return; CH.list.forEach(c => { if (c.f === fo.id) { c.f = undefined; c.t = Date.now() } }); CH.folders = CH.folders.filter(f => f !== fo); CH.ft = Date.now(); chSave(); chSide() }
      if (m === 'fnew') { chNew(); PENDF = fo.id } } });
  side.addEventListener('contextmenu', e => { const it = e.target.closest('.it[data-c]'), fd = e.target.closest('.fd[data-f]'); if (!it && !fd) return; e.preventDefault(); it ? chatMenu(it.dataset.c, e.clientX, e.clientY) : folderMenu(fd.dataset.f, e.clientX, e.clientY) });
  let lpT = 0; side.addEventListener('touchstart', e => { const it = e.target.closest('.it[data-c]'), fd = e.target.closest('.fd[data-f] .fh'); if (!it && !fd) return; const t = e.touches[0]; lpT = setTimeout(() => { lpT = -1; it ? chatMenu(it.dataset.c, t.clientX, t.clientY) : folderMenu(fd.closest('.fd').dataset.f, t.clientX, t.clientY) }, 500) }, { passive: true });
  side.addEventListener('touchend', e => { if (lpT === -1) { e.preventDefault(); lpT = 0 } else clearTimeout(lpT) }); side.addEventListener('touchmove', () => clearTimeout(lpT), { passive: true });
  let PENDF = '';
  function chSide() { if (!side) return; const q = chQ.trim(); const L = CH.list.filter(c => !q || (c.title + ' ' + c.m.map(x => x.c).join(' ')).indexOf(q) >= 0); let g0 = '', h = '';
    L.filter(c => !c.f || !CH.folders.some(f => f.id === c.f)).forEach(c => { const g = c.pin ? 'سنجاق‌شده' : grp(c.t); if (g !== g0) { h += '<div class="gp">' + g + '</div>'; g0 = g } h += row(c) });
    side.innerHTML = '<button type="button" class="nw" data-a="new">＋ گفتگوی تازه</button><input type="search" placeholder="جست‌وجو در گفتگوها" value="' + esc2(chQ) + '" data-a="q">' + skHtml() + fdHtml(L) + '<div class="sec"><span class="sh" style="cursor:default">گفتگوها</span></div><div class="cl">' + (h || '<div class="gp">' + (q ? 'گفتگویی پیدا نشد' : 'هنوز گفتگویی نیست') + '</div>') + '</div><div class="ft"><span>' + CH.list.length + ' گفتگو · روی همه‌ی دستگاه‌های شما</span><button type="button" data-a="delall">پاک کردن همه</button></div>' }
  side.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const it = b.closest('[data-c]'), id = it && it.dataset.c, ch = CH.list.find(c => c.id === id), a = b.dataset.a;
    if (a === 'menu') { const r = b.getBoundingClientRect(); return chatMenu(id, r.left + r.width, r.bottom) }
    if (a === 'fmenu') { const r = b.getBoundingClientRect(); return folderMenu(b.closest('.fd').dataset.f, r.left + r.width, r.bottom) }
    if (a === 'fd-t') { fdOpen = !fdOpen; try { localStorage.setItem('vxaiFdOpen', fdOpen ? '1' : '0') } catch (e) { } return chSide() }
    if (a === 'fd-new') { const f = newFolder(prompt('نام پروژه (مثلاً: حمزه):', '')); if (f) { fdOpen = true; chSave(); chSide() } return }
    if (a === 'fd-o') { const f = CH.folders.find(x => x.id === b.closest('.fd').dataset.f); if (f) { f.open = !f.open; CH.ft = Date.now(); chSave(); chSide() } return }
    if (a === 'sk-t') { skOpen = !skOpen; try { localStorage.setItem('vxaiSkOpen', skOpen ? '1' : '0') } catch (e) { } return chSide() }
    if (a === 'sk-new') { skForm = true; skOpen = true; chSide(); const f = side.querySelector('.skf input'); f && f.focus(); return }
    if (a === 'sk-cancel') { skForm = false; return chSide() }
    if (a === 'sk-del') { e.stopPropagation(); const k = SK.find(x => x.id === b.dataset.k); if (k && confirm('حذف قابلیت «' + k.n + '»؟')) { SK = SK.filter(x => x !== k); skSave().catch(() => alert('ذخیره نشد')); chSide() } return }
    if (a === 'sk-use') { const id2 = b.dataset.k; CH.cur = ''; chShow(''); SKP = id2; skChip(); chSide(); ta.focus(); if (matchMedia('(max-width:820px)').matches) box.classList.remove('sopen'); return }
    if (a === 'new') return chNew(true); if (a === 'open') { if (gen) { sys('Finish or stop the current response before switching conversations.'); return; } chUserNav = true; return chShow(id); }
    if (a === 'pin') { ch.pin = !ch.pin; ch.t = Date.now(); CH.list.sort((x, y) => (y.pin ? 1 : 0) - (x.pin ? 1 : 0) || y.t - x.t); chSave(); return chSide() }
    if (a === 'ren') { const n = prompt('نام گفتگو:', ch.title || ''); if (n != null) { ch.title = n.trim().slice(0, 60); ch.t = Date.now(); chSave(); chSide() } return }
    if (a === 'exp') { const t = '# ' + (ch.title || 'گفتگو') + '\n\n' + ch.m.map(x => (x.r === 'u' ? '**شما:** ' : '**دستیار:** ') + x.c).join('\n\n'); const bl = new Blob([t], { type: 'text/markdown' }), u = URL.createObjectURL(bl), l = document.createElement('a'); l.href = u; l.download = (ch.title || 'chat').replace(/[\\/:*?"<>|]/g, '_') + '.md'; document.body.appendChild(l); l.click(); setTimeout(() => { URL.revokeObjectURL(u); l.remove() }, 1000); return }
    if (a === 'del') { if (!confirm('این گفتگو حذف شود؟')) return; CH.list = CH.list.filter(c => c.id !== id); if (CH.cur === id) chNew(); chSave(); return chSide() }
    if (a === 'delall') { if (!confirm('همه‌ی گفتگوها حذف شوند؟')) return; CH.list = []; chNew(); chSave(); chSide() } });
  side.addEventListener('input', e => { if (e.target.dataset.a === 'q') { chQ = e.target.value; clearTimeout(side.t); side.t = setTimeout(() => { chSide(); const i = side.querySelector('input[data-a=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length) }, 200) } });
  function sidebarAccessibility() {
    const expanded = matchMedia('(max-width:820px)').matches ? box.classList.contains('sopen') : !box.classList.contains('sideoff');
    ['side', 'side2'].forEach(k => { const b = box.querySelector('[data-x=' + k + ']'); if (b) { b.setAttribute('aria-controls', side.id); b.setAttribute('aria-expanded', String(expanded)); } });
  }
  box.querySelector('[data-x=side]').addEventListener('click', () => { if (matchMedia('(max-width:820px)').matches) box.classList.toggle('sopen'); else { box.classList.toggle('sideoff'); try { localStorage.setItem('vxaiSideOff', box.classList.contains('sideoff') ? '1' : '0') } catch (e) { } } sidebarAccessibility(); });
  try { if (localStorage.getItem('vxaiSideOff') === '1') box.classList.add('sideoff') } catch (e) { }
  box.querySelector('[data-x=side2]').addEventListener('click', () => box.querySelector('[data-x=side]').click());
  sidebarAccessibility();
  new MutationObserver(sidebarAccessibility).observe(box, {attributes:true,attributeFilter:['class']});
  window.addEventListener('resize', sidebarAccessibility, {passive:true});
  side.addEventListener('submit', e => { const f = e.target.closest('.skf'); if (!f) return; e.preventDefault(); const n = f.n.value.trim(), pr = f.p.value.trim(); if (!n || !pr) return; SK.push({ id: 's' + Date.now().toString(36), n, ic: f.ic.value.trim(), p: pr.slice(0, 4000) }); skForm = false; chSide(); skSave().catch(() => alert('ذخیره در فضای ابری نشد')) });
  skLoad();
  const TCSS = document.createElement('style'); TCSS.textContent = `
#vxai.full{box-sizing:border-box!important}#vxai.full .log{overflow-x:hidden}
#vxai.full header{padding:10px 16px;gap:10px;min-height:64px;box-sizing:border-box}
#vxai.full header b{font-size:16px}#vxai.full header small{font-size:12px;max-width:40vw}
#vxai.full header button{width:48px;height:48px;border-radius:14px;font-size:19px}
#vxai.full header .hb{gap:4px}
#vxai.full form{gap:10px;padding-block:14px;align-items:flex-end}
#vxai.full textarea{min-height:56px;height:56px;max-height:200px;font-size:16px;border-radius:18px;padding:14px 16px}
#vxai.full form button{width:56px;height:56px;border-radius:18px;font-size:20px}
#vxai.full form .lng{width:48px!important;font-size:13px!important}
#vxai.full form .mic svg{width:22px;height:22px}
#vxai.full .tools button{font-size:15px;padding:10px 14px;min-height:44px;border-radius:12px;opacity:.75}
#vxai.full .side{padding:14px;gap:10px}
#vxai.full .side .nw{min-height:48px;font-size:14px;border-radius:14px;background:linear-gradient(135deg,#1b6f52,#2f78c4);color:#fff;border:0}
#vxai.full .side input{min-height:42px;font-size:14px;border-radius:12px}
#vxai.full .side .it>button.t{min-height:40px;font-size:13.5px}
#vxai.full .side .it .ac button{min-width:30px!important;min-height:30px!important;font-size:13px!important}
#vxai.full .side .it.on .ac{display:flex}
#vxai.full .side .ft button{min-height:32px;padding:0 4px}
#vxai.full:not(.has) .log{padding-inline:28px!important}
#vxai.full .welcome{width:100%;max-width:1200px;box-sizing:border-box;gap:14px;padding:8px 0}
#vxai.full .welcome .vxh{background:none!important;color:inherit!important}
#vxai.full .welcome .vxh{display:grid;justify-items:center;gap:6px}
#vxai.full .welcome .orb{width:56px;height:56px;border-radius:18px;display:grid;place-items:center;color:#fff;background:conic-gradient(from 200deg,#1b6f52,#2f78c4,#7a5cd6,#1b6f52);box-shadow:0 12px 30px rgba(47,120,196,.3);animation:vxorb 6s ease-in-out infinite}
#vxai.full .welcome .orb svg{width:36px;height:36px}
@keyframes vxorb{50%{transform:translateY(-4px) rotate(4deg)}}
#vxai.full .welcome h2{font-size:24px}
#vxai.full .welcome .sub{color:var(--muted,#7a8380);font-size:14px}
#vxai.full .welcome .svc{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
#vxai.full .welcome .svc span{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:99px;font-size:13px;background:rgba(127,127,127,.09)}
#vxai.full .welcome .svc i{width:8px;height:8px;border-radius:50%;background:#2fa36b;box-shadow:0 0 0 3px rgba(47,163,107,.2)}
#vxai.full .welcome .svc .off i{background:#c98a1a;box-shadow:0 0 0 3px rgba(201,138,26,.2)}
#vxai.full .welcome .cats{display:flex;gap:8px;overflow-x:auto;max-width:100%;padding:2px 4px 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch}
#vxai.full .welcome .cats button{flex:none;min-height:48px;padding:0 20px;border-radius:99px;border:1px solid rgba(127,127,127,.25);background:transparent;color:inherit;font:inherit;font-size:15px;font-weight:600;cursor:pointer}
#vxai.full .welcome .cats button.on{background:var(--ink,#14181a);color:var(--card,#fff);border-color:transparent}
#vxai.full .welcome .cards{display:flex!important;gap:12px;width:100%;overflow-x:auto;padding:4px 4px 10px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:thin;justify-content:safe center}
#vxai.full .welcome .cards button{flex:0 0 clamp(190px,22%,260px);scroll-snap-align:start}
#vxai.full .welcome .cards{scroll-snap-type:x proximity}
/* one fixed card size on every category tab: titles and hints clamp to 2 lines, so the box never grows or shrinks */
#vxai.full .welcome .cards button{height:190px;min-height:190px;max-height:190px;overflow:hidden;align-content:start}
#vxai.full .welcome .cards b,#vxai.full .welcome .cards small{display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#vxai.full .welcome .cats{flex-wrap:nowrap}
#vxai.full .welcome .cards button{position:relative;display:grid;grid-template-rows:auto 1fr;gap:10px;min-height:150px;padding:16px;border-radius:22px;font-size:15px;line-height:1.7;border:1px solid rgba(127,127,127,.18);background:linear-gradient(160deg,color-mix(in srgb,var(--c) 14%,var(--card,#fff)),var(--card,#fff) 70%);box-shadow:0 2px 10px rgba(0,0,0,.04);transition:transform .15s,box-shadow .15s;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
#vxai.full .welcome .cards button:active{transform:scale(.97)}
@media (hover:hover){#vxai.full .welcome .cards button:hover{transform:translateY(-3px);box-shadow:0 10px 24px rgba(0,0,0,.09)}}
#vxai.full .welcome .cards .ic{width:48px;height:48px;border-radius:16px;display:grid;place-items:center;font-size:24px;background:color-mix(in srgb,var(--c) 22%,transparent)}
#vxai.full .welcome .cards b{display:block;font-size:15.5px}#vxai.full .welcome .cards small{display:block;color:var(--muted,#7a8380);font-size:13px;font-weight:400}
#vxai.full .welcome .cards .nw{position:absolute;top:12px;inset-inline-end:12px;font-size:11px;font-weight:700;padding:3px 8px;border-radius:99px;background:#7a5cd6;color:#fff}
#vxai.full .welcome .cards .ed{position:absolute;bottom:10px;inset-inline-end:10px;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;font-size:16px;opacity:.55}
@media (max-width:820px){#vxai.full .welcome .cards button{flex-basis:165px}}
`; document.head.appendChild(TCSS);
  if (!document.querySelector('link[href*="imagine.css"]')) { const IL = document.createElement('link'); IL.rel = 'stylesheet'; IL.href = new URL('../../ai/imagine.css?v=5', BASE).href; document.head.appendChild(IL) }
  // suggestion tiles: q = prompt sent; e = true → put in the box to edit first (needs the user's text)
  const TILES = [
    ['Project', '#1b6f52', [
      ['📊', 'All projects status', 'Summary, progress and risks', 'Give a status summary of all projects: planned and actual progress, deviation and the main risks'],
      ['⏱️', 'Most delayed', 'Which project and why', 'Which project has the largest delay and what are the main causes? Suggest how to recover'],
      ['🧱', 'Upcoming concreting', 'Next 7 days', 'Which concrete pours are planned in the next 7 days? With date and project'],
      ['🚨', 'Late critical path', 'Critical activities', 'List the late critical activities and their effect on the finish date'],
      ['🗓️', 'This week', 'Starts and finishes', 'List the activities that must start or finish this week, by project'],
      ['🔮', 'Finish forecast', 'At the current pace', 'At the current pace, forecast the finish date of each project and compare it with the plan', 1]]],
    ['Writing', '#2f78c4', [
      ['✉️', 'Formal letter', 'To client or contractor', 'Write a formal letter to ', 0, 1],
      ['📝', 'Weekly report', 'From project data', 'Write a formal weekly progress report for the client from the project data'],
      ['🤝', 'Meeting minutes', 'From your notes', 'Turn these notes into formal meeting minutes with decisions, owner and deadline:\n', 0, 1],
      ['🌐', 'Technical translation', 'Persian ⇄ English', 'Translate this text with correct construction terminology:\n', 0, 1],
      ['✨', 'Polish my text', 'More formal and shorter', 'Rewrite this text to be formal, precise and shorter:\n', 1, 1]]],
    ['Engineering', '#c46a2f', [
      ['📐', 'Quantity take-off', 'Concrete / rebar volume', 'Estimate the approximate quantities for ', 0, 1],
      ['💰', 'Cost estimate', 'Approximate, in rials', 'Estimate the approximate cost of this item with clear assumptions: ', 1, 1],
      ['🌡️', 'Concreting conditions', 'Temperature, wind, curing', 'What site and curing precautions do I need for concreting in cold or hot weather? Give a checklist', 1],
      ['🦺', 'Safety checklist', 'For one activity', 'Give a site safety checklist for this activity: ', 1, 1],
      ['📏', 'Building code', 'Iranian National Building Regulations', 'According to the Iranian National Building Regulations: ', 0, 1]]],
    ['Management', '#7a5cd6', [
      ['⚖️', 'Risk analysis', 'Probability × impact', 'Give the main project risks in a table with probability, impact and preventive action', 1],
      ['👷', 'Labour plan', 'From the activities', 'Suggest the workforce and equipment needed for the activities of the next two weeks', 1],
      ['📦', 'Material orders', 'What and when', 'Based on the schedule, which materials must I order within the next two weeks?'],
      ['📈', 'Recover a delay', 'Schedule compression', 'Suggest compression options (crashing / fast-tracking) to recover the delayed project', 1]]]];
  let tCat = 0;
  const wel = document.createElement('div'); wel.className = 'welcome';
  function welSvc() {
    const L = chain().filter((p, i, a) => a.findIndex(q => (q.name || q.id) === (p.name || p.id)) === i); const n = L.length;
    return n ? L.slice(0, 4).map(p => '<span><i></i>' + esc(p.name || p.id) + '</span>').join('') + (n > 4 ? '<span>+' + (n - 4) + '</span>' : '')
      : '<span class="off"><i></i>Offline — answers from dashboard data</span>';
  }
  function welDraw() {
    const nm = (window.VX_USER && VX_USER.name) || ((JSON.parse(localStorage.getItem('vxSess') || '{}') || {}).name) || '';
    const nT = TILES.reduce((n, c) => n + c[2].length, 0);
    wel.innerHTML = '<div class="vxh"><div class="trust"><span class="orb">' + ICON + '</span><span><b>★★★★★</b><small>' + nT + ' ready skills · ' + chain().length + ' AI services</small></span></div>'
      + '<h2>' + (nm ? 'Hi ' + esc(nm) + ', ' : '') + 'run your projects<br>faster and with more control</h2>'
      + '<div class="aqone" aria-live="polite"></div><div class="aqdef"><div class="sub">V reads your schedules and dashboard, writes reports and letters, estimates, and explains delays.</div>'
      + '<div class="cta"><button type="button" data-go="ask">Start a chat</button><button type="button" data-go="demo" class="ol">Dashboard demo</button></div></div>'
      + '<div class="chk"><span>✓ Uses your real project data</span><span>✓ English and Persian</span><span>✓ Synced on all devices</span></div></div>'
      + '<div class="vxf"><div class="fbar"><span class="fl">' + ICON + ' V</span><div class="svc">' + welSvc() + '</div></div>'
      + '<div class="cats">' + TILES.map((c, i) => '<button type="button" data-c="' + i + '" class="' + (i === tCat ? 'on' : '') + '">' + c[0] + '</button>').join('') + '</div>'
      + '<div class="cards">' + TILES[tCat][2].map((t, i) => '<button type="button" data-t="' + i + '" style="--c:' + TILES[tCat][1] + '"><span class="ic">' + t[0] + '</span><span><b>' + t[1] + '</b><small>' + t[2] + '</small></span>' + (t[4] ? '<span class="nw">New</span>' : '') + (t[5] ? '<span class="ed">✎</span>' : '') + '</button>').join('') + '</div></div>'
      ;
  }
  function esc(x) { return String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]) }
  /* VX-131 phone: the Talk button replaces the message box; the keyboard opens only from "Type a message instead" */
  { const tb = document.createElement('div'); tb.className = 'talkbar';
    tb.innerHTML = '<div class="talkrow"><button type="button" class="tk" data-go="talk"><span class="tki"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></span><span><b>Talk to V</b><small>Tap and speak — V listens and answers</small></span></button><button type="button" class="type-key" data-go="ask" aria-label="Type a message" title="Type a message"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M10.3 10h.01M13.7 10h.01M17 10h.01M7 13h.01M10.3 13h.01M13.7 13h.01M17 13h.01M8 16h8"/></svg></button></div>';
    const fm = box.querySelector('form'); fm.parentNode.insertBefore(tb, fm); box.classList.add('talkmode');
    const kb = (on) => { box.classList.toggle('kbon', on); if (on) ta.focus(); };
    tb.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (!g) return; if (g.dataset.go === 'talk') { if (box.classList.contains('kbon')) kb(false); mic.click() } else kb(true) });
    const bk = document.createElement('button'); bk.type = 'button'; bk.className = 'kbback'; bk.title = 'Back to voice'; bk.setAttribute('aria-label', 'Back to voice'); bk.textContent = '🎙'; fm.insertBefore(bk, fm.firstChild); bk.addEventListener('click', () => kb(false));
    /* VX-150 Mine button: phone → its own row above the Talk button; desktop → beside the message box and the Talk button */
    const mr = document.createElement('div'); mr.className = 'minerow'; mr.appendChild(mineB); tb.insertBefore(mr, tb.firstChild);
    if (!window.VX_MOBILE) { const m2 = mineB.cloneNode(true); m2.classList.add('mine2'); fm.insertBefore(m2, fm.firstChild); m2.addEventListener('click', () => mineB.click()); new MutationObserver(() => { m2.className = mineB.className + ' mine2'; m2.textContent = mineB.textContent; m2.hidden = mineB.hidden; m2.title = mineB.title }).observe(mineB, { attributes: true, childList: true });
      document.addEventListener('keydown', e => { if (!box.classList.contains('open') || box.classList.contains('kbon') || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return; kb(true) }); }
    new MutationObserver(minePaint).observe(box, { attributes: true, attributeFilter: ['class'] }); }
  /* VX-120 Talk button reports the mic state: black idle, green + pulse while listening, red for ~1.5 s after it stops */
  let talkSt = 'idle', talkT = 0;
  function talkPaint() { const b = box.querySelector('.talkbar .tk'); if (!b) return; b.dataset.st = talkSt;
    const T = { idle: ['Talk to V', 'Tap and speak — V listens and answers'], on: ['Listening…', 'Take your time — pauses are fine · tap again to finish'], off: ['Stopped', 'Got it — working on your words'], busy: ['Converting your voice…', 'One moment'] }[talkSt];
    b.querySelector('b').textContent = T[0]; b.querySelector('small').textContent = T[1]; }
  new MutationObserver(() => { const rec = mic.classList.contains('rec'), busy = mic.classList.contains('busy');
    if (rec) { clearTimeout(talkT); talkSt = 'on' } else if (talkSt === 'on') { talkSt = 'off'; clearTimeout(talkT); talkT = setTimeout(() => { talkSt = mic.classList.contains('busy') ? 'busy' : 'idle'; talkPaint(); if (talkSt === 'busy') { const w = setInterval(() => { if (!mic.classList.contains('busy')) { clearInterval(w); talkSt = 'idle'; talkPaint() } }, 400) } }, 1500) } else if (talkSt !== 'off') talkSt = busy ? 'busy' : 'idle';
    talkPaint() }).observe(mic, { attributes: true, attributeFilter: ['class'] });
  const welDraw0 = welDraw; welDraw = function () { welDraw0(); talkPaint() };
  welDraw(); setTimeout(welDraw, 2500);
  /* mouse wheel scrolls the cards sideways (works for LTR and RTL); the page only scrolls when the row is at its end */
  wel.addEventListener('wheel', e => { const c = e.target.closest('.cards'); if (!c || c.scrollWidth <= c.clientWidth + 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const rtl = getComputedStyle(c).direction === 'rtl', d = (rtl ? -1 : 1) * e.deltaY, max = c.scrollWidth - c.clientWidth, pos = Math.abs(c.scrollLeft);
    if ((e.deltaY > 0 && pos >= max - 1) || (e.deltaY < 0 && pos <= 1)) return; e.preventDefault(); c.scrollBy({ left: d, behavior: 'smooth' }) }, { passive: false });
  log.appendChild(wel); wel.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { if (g.dataset.go === 'demo') { location.href = AIROOT + 'msp-bi/?demo' } else if (g.dataset.go === 'talk') { box.querySelector('.mic').click() } else { box.classList.add('kbon'); ta.focus(); } return }
    const c = e.target.closest('[data-c]'); if (c) { tCat = +c.dataset.c; return welDraw() }
    const b = e.target.closest('[data-t]'); if (!b) return; const t = TILES[tCat][2][+b.dataset.t];
    if (t[5]) { box.classList.add('kbon'); const ta = box.querySelector('textarea'); ta.value = t[3]; ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.dispatchEvent(new Event('input')) } else send(t[3]);
  });
  box.querySelector('[data-x=clear]').addEventListener('click', () => chNew(true));
  chSide(); chPull();
  window.__vxChat = { add: chAdd, md, tools };
  // standalone AI platform (ai/) and the hand-off from the floating panel: every chat lives in the same archive
  const AIROOT = (() => { try { return new URL('../../', [...document.scripts].map(x => x.src).find(x => /shared\/ai\/ai\.js/.test(x))).href } catch (e) { return '/' } })();
  /* VX-150 back to the dashboard (desktop); on the dashboard itself it just closes the assistant */
  box.querySelector('[data-x=dash]').addEventListener('click', () => { if (/\/msp-bi\//.test(location.pathname) && !window.VXAI_PAGE) { if (box.classList.contains('open')) toggle() } else if (/\/msp-bi\//.test(location.pathname)) { try { chSave() } catch (e) {} location.href = AIROOT + 'msp-bi/' } else { try { chSave() } catch (e) {} location.href = AIROOT + 'msp-bi/' } });
  { const db = box.querySelector('[data-x=dash]'), hb = box.querySelector('header .hb'); if (db && hb && window.VXAI_PAGE) hb.appendChild(db) }
  /* VX-165 the central AI layer (questions one by one, team bank, found answers, corrections, digest, baseline) is loaded on every page that has the AI */
  if (!window.VXASK && !document.querySelector('script[src*="aiask.js"]')) { const sc = document.createElement('script'); sc.src = AIROOT + 'msp-bi/aiask.js?v=16'; document.head.appendChild(sc) }
  { const wd = welDraw; welDraw = function () { wd(); try { window.VXASK && VXASK.paint && VXASK.paint() } catch (e) {} } }
  { const st = document.createElement('style'); st.textContent = `
#vxai header .dashb{width:auto!important;height:32px!important;padding:0 12px 0 10px!important;gap:6px;display:inline-flex!important;align-items:center;border:1px solid var(--line,rgba(127,127,127,.28))!important;border-radius:999px!important;background:var(--card,#fff)!important;color:var(--text,inherit)!important;font-weight:700!important;font-size:12.5px!important;margin-inline-start:10px}
#vxai header .dashb svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
html.vx-m #vxai header .dashb{display:none!important}
#vxai header .hb{gap:6px}
#vxai header .hb button{width:34px;height:34px;border-radius:50%;border:1px solid var(--line,rgba(127,127,127,.28));background:var(--card,#fff);color:var(--text,#1f2328)}
#vxai header .hb button svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#vxai header .hb button:hover{border-color:currentColor}
#vxai header .hb button.on{background:var(--text,#1f2328);color:var(--card,#fff);border-color:transparent}
#vxai header .hb .minesw{display:none}
#vxai .minerow{display:flex;justify-content:center}
#vxai form .mine2{align-self:center;flex:none;margin-inline-end:6px}
#vxai .talkbar{display:none}
#vxai.open .talkbar{display:flex;flex-direction:column;align-items:stretch;gap:8px;width:min(640px,calc(100% - 24px));margin:8px auto 10px;flex-shrink:0}
#vxai.open .talkbar .tk{display:flex;align-items:center;gap:14px;padding:12px 16px;border:0;border-radius:22px;background:#111;color:#fff;box-shadow:0 10px 26px rgba(0,0,0,.18);text-align:start;min-height:66px;cursor:pointer;font:inherit;transition:background .25s,box-shadow .25s}
#vxai.open .talkbar .tki{width:44px;height:44px;min-width:44px;border-radius:50%;display:grid;place-items:center;background:#e5484d;color:#fff}
#vxai.open .talkbar .tki svg{width:22px;height:22px}
#vxai.open .talkbar b{display:block;font-size:16px;font-weight:800}#vxai.open .talkbar small{display:block;font-size:12px;opacity:.75;margin-top:2px}
#vxai.open .talkbar .ty{border:0;background:none;color:var(--muted,#7a8380);font:inherit;font-size:13px;padding:4px;text-decoration:underline;cursor:pointer;align-self:center}
#vxai.open .talkbar .tk[data-st="on"]{background:#16a34a;box-shadow:0 10px 30px rgba(22,163,74,.45)}#vxai.open .talkbar .tk[data-st="on"] .tki{background:#fff;color:#16a34a}
#vxai.open .talkbar .tk[data-st="off"]{background:#dc2626;box-shadow:0 10px 30px rgba(220,38,38,.4)}#vxai.open .talkbar .tk[data-st="off"] .tki{background:#fff;color:#dc2626}
html body #vxai.open.talkmode:not(.kbon):not(.has)>form{display:none!important}
html body #vxai.open.talkmode.has>form{display:flex!important}
html body #vxai.open.talkmode:is(.kbon,.has) .talkbar{display:none!important}
html body #vxai.open.talkmode.has>form .kbback{display:none!important}
#vxai .talkbar .talkrow{--key-size:66px;display:grid;grid-template-columns:minmax(0,1fr) var(--key-size);gap:10px;align-items:stretch}
html.vx-m #vxai .talkbar .talkrow{--key-size:76px}
#vxai .talkbar .talkrow .tk{min-width:0;box-sizing:border-box;min-height:var(--key-size)!important;height:var(--key-size);overflow:hidden}
#vxai .talkbar .talkrow .tk>span:last-child{min-width:0}
#vxai .talkbar .talkrow .tk small{line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
#vxai .talkbar .type-key{width:var(--key-size);height:var(--key-size);box-sizing:border-box;border-radius:50%;border:1px solid var(--line,#bbb);background:var(--card,#fff);color:var(--ink,#14181a);cursor:pointer;display:grid;place-items:center;touch-action:manipulation;flex:none}
#vxai .talkbar .type-key svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#vxai .talkbar .type-key:focus-visible{outline:2px solid currentColor;outline-offset:3px}

#vxai>form .kbback{width:40px;height:40px;min-width:40px;border-radius:50%;border:0;background:rgba(127,127,127,.14);font-size:17px;cursor:pointer;align-self:center}
html[data-theme=dark] #vxai.open .talkbar .tk[data-st="idle"],html[data-theme=dark] #vxai.open .talkbar .tk:not([data-st]){background:#f2f2f2;color:#111}
#vxMineGlow{position:fixed;inset:0;pointer-events:none;z-index:2147483000;opacity:0;transition:opacity .45s;border-radius:inherit;
 box-shadow:inset 0 0 0 3px var(--tm-lav,#8b6cf6),inset 0 0 26px 6px color-mix(in srgb,var(--tm-lav,#8b6cf6) 55%,transparent),inset 0 0 70px 10px color-mix(in srgb,#ff6ec7 22%,transparent)}
html.mineglow #vxMineGlow{opacity:1;animation:mineBreath 3.2s ease-in-out infinite}
@keyframes mineBreath{50%{box-shadow:inset 0 0 0 3px var(--tm-lav,#8b6cf6),inset 0 0 36px 9px color-mix(in srgb,var(--tm-lav,#8b6cf6) 65%,transparent),inset 0 0 90px 14px color-mix(in srgb,#4cc9f0 25%,transparent)}}
@media (prefers-reduced-motion:reduce){html.mineglow #vxMineGlow{animation:none}}
/* VX-158 desktop composer: one rounded bar — [back to Talk] [Mine] [message] [language] [mic] [send] */
html:not(.vx-m) #vxai.open>form{width:min(760px,calc(100% - 24px));margin:6px auto 14px;box-sizing:border-box;border:1px solid var(--line,rgba(127,127,127,.25))!important;border-radius:28px;padding:6px!important;background:var(--card,#fff);box-shadow:0 8px 28px rgba(0,0,0,.08);align-items:center!important;gap:6px!important}
html:not(.vx-m) #vxai.open>form:focus-within{border-color:var(--tm-lav,#6b45d6)!important;box-shadow:0 0 0 3px color-mix(in srgb,var(--tm-lav,#6b45d6) 18%,transparent),0 8px 28px rgba(0,0,0,.08)}
html:not(.vx-m) #vxai.open>form textarea{order:3;flex:1;min-width:0;border:0!important;outline:0;background:transparent!important;font-size:14.5px!important;line-height:1.6;height:42px;min-height:42px;max-height:160px;padding:10px 6px!important;box-shadow:none!important}
html:not(.vx-m) #vxai.open>form .kbback{order:1;width:40px;height:40px;min-width:40px;font-size:16px}
html:not(.vx-m) #vxai.open>form .mine2{order:2;margin:0!important;height:34px;position:static!important;display:inline-flex!important;align-items:center;gap:6px;flex:none;padding:0 12px!important;border:1px solid color-mix(in srgb,var(--tm-lav,#6b45d6) 55%,transparent)!important;border-radius:999px!important;background:transparent;color:var(--tm-lav,#6b45d6);font-size:12.5px!important;font-weight:700;white-space:nowrap;width:auto!important;cursor:pointer}html:not(.vx-m) #vxai.open>form .mine2.on{background:var(--tm-lav,#6b45d6);color:#fff}html:not(.vx-m) #vxai.open>form .mine2[hidden]{display:none!important}
html:not(.vx-m) #vxai.open>form .lng{order:4;width:34px;height:34px;min-width:34px;border-radius:50%;border:1px solid var(--line,rgba(127,127,127,.25));background:transparent;color:inherit;font-size:12px;font-weight:700;cursor:pointer}
html:not(.vx-m) #vxai.open>form .mic{order:5;width:40px;height:40px;min-width:40px;border-radius:50%;border:0;background:rgba(127,127,127,.12);color:inherit;display:grid;place-items:center;cursor:pointer}
html:not(.vx-m) #vxai.open>form .mic svg{width:18px;height:18px}
html:not(.vx-m) #vxai.open>form .kbback,html:not(.vx-m) #vxai.open>form .lng,html:not(.vx-m) #vxai.open>form .mic,html:not(.vx-m) #vxai.open>form button[type=submit]{border-radius:50%!important}html:not(.vx-m) #vxai.open>form textarea{padding:9px 6px 8px!important}
html:not(.vx-m) #vxai.open>form button[type=submit]{order:6;width:40px;height:40px;min-width:40px;border-radius:50%;border:0;background:var(--text,#111);color:var(--card,#fff);font-size:18px;font-weight:700;cursor:pointer}
`; document.head.appendChild(st) }
  // The displayed header may be light even when the host platform's theme is dark.
  // Read its painted surface instead of inheriting the global icon button tone.
  function toolbarTone(surface, fallback) {
    // Composite translucent computed rgba/rgb colors from the header toward the root.
    let a = 0, rgb = [0, 0, 0];
    for (let node = surface; node && a < .999; node = node.parentElement) {
      const css = getComputedStyle(node).backgroundColor;
      const m = css.match(/^rgba?\(([^)]+)\)$/i);
      if (!m) continue;
      const parts = m[1].trim().split(/[,\s/]+/);
      if (parts.length < 3) continue;
      const channels = parts.slice(0, 3).map(v => parseFloat(v) * (v.endsWith('%') ? 2.55 : 1));
      const alpha = parts.length > 3 ? parseFloat(parts[3]) * (parts[3].endsWith('%') ? .01 : 1) : 1;
      if (!Number.isFinite(alpha) || channels.some(v => !Number.isFinite(v))) continue;
      const weight = (1 - a) * Math.max(0, Math.min(1, alpha));
      rgb = rgb.map((v, i) => v + weight * Math.max(0, Math.min(255, channels[i])));
      a += weight;
    }
    const base = fallback === 'dark' ? 0 : 255;
    rgb = rgb.map(v => (v + (1 - a) * base) / 255).map(v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4));
    return (.2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]) >= .18 ? 'light' : 'dark';
  }
  // The AI header uses the same display settings as the dashboard, not a second theme preference.
  function requestAITheme(next, host, root) {
    if (next !== 'light' && next !== 'dark') return;
    if (host.DS && typeof host.applyDS === 'function') {
      host.DS.theme = next;
      try { host.applyDS(); } catch (e) {}
      if (root.dataset.theme !== next) root.dataset.theme = next;
      if (typeof host.refreshView === 'function') try { host.refreshView(); } catch (e) {}
    } else root.dataset.theme = next; // shared/auth.js and the Theme bridge observe the root.
  }
  const aiThemeB = box.querySelector('[data-x=theme]');
  const aiThemeSun = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M19.07 4.93l-2.12 2.12M7.05 16.95l-2.12 2.12"/></svg>';
  const aiThemeMoon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/></svg>';
  let aiThemePainted = '';
  function paintAITheme(tone) {
    if (tone === aiThemePainted) return;
    aiThemePainted = tone;
    const dark = tone === 'dark', label = dark ? 'Switch to light mode' : 'Switch to dark mode';
    aiThemeB.innerHTML = dark ? aiThemeSun : aiThemeMoon;
    aiThemeB.setAttribute('aria-label', label); aiThemeB.title = label;
    aiThemeB.setAttribute('aria-pressed', String(dark));
  }
  // The actual AI canvas must not depend on '--t-surface' from a stale Theme engine.
  // Keep the host preference canonical, but paint the renderer locally and immediately.
  function applyAITheme(tone) {
    if (tone !== 'dark' && tone !== 'light') return;
    if (box.dataset.aiTheme !== tone) box.dataset.aiTheme = tone;
    if (box.dataset.toolbarTone !== tone) box.dataset.toolbarTone = tone;
    paintAITheme(tone);
  }
  function syncAITheme() {
    const root = document.documentElement;
    const mode = root.dataset.theme;
    applyAITheme(mode === 'dark' || mode === 'light' ? mode :
      (box.dataset.aiTheme || toolbarTone(box.querySelector('header'), 'light')));
  }
  aiThemeB.addEventListener('click', () => {
    const root = document.documentElement;
    const next = (box.dataset.aiTheme || root.dataset.theme) === 'dark' ? 'light' : 'dark';
    applyAITheme(next); // paint before waiting for dashboard/Theme adapter.
    requestAITheme(next, window, root);
  });
  {
    const style = document.createElement('style'); style.textContent = `
/* Scoped AI light/dark palette: never inherit a mismatched or unloaded Theme engine.
   This also overrides phone UI tokens (which may be controlled by a stale .dark class).
   No dashboard page, data source, archive or auth state is changed. */
html body #vxai[data-ai-theme="light"]{
  color-scheme:light;--bg:#fff;--bg1:#fff;--bg2:#fff;--bg3:#f5f5f7;--card:#fff;--card2:#f5f5f7;--ink:#14181a;--ink2:#343a40;--text:#14181a;--muted:#565d65;--faint:#626a72;--line:#c8cbd0;--line2:#aeb3ba;--glass:#f5f5f7;--glass2:#f5f5f7;--primary:#14181a;--on-primary:#fff;
  --m-bg:#fff;--m-card:#fff;--m-ink:#14181a;--m-mut:#565d65;--m-line:#c8cbd0;--m-soft:#ededf0;--m-act:#14181a;--m-on:#fff;--m-sh:0 2px 6px rgba(0,0,0,.08);--tm-lav:#6242c4;--ai-user:#e9f3ee;--ai-user-ink:#14181a
}
html body #vxai[data-ai-theme="dark"]{
  color-scheme:dark;--bg:#101012;--bg1:#101012;--bg2:#101012;--bg3:#1c1c20;--card:#18181b;--card2:#232327;--ink:#f5f5f7;--ink2:#e1e1e5;--text:#f5f5f7;--muted:#b7b7bf;--faint:#a5a5ae;--line:#414147;--line2:#66666e;--glass:#232327;--glass2:#232327;--primary:#f5f5f7;--on-primary:#14181a;
  --m-bg:#101012;--m-card:#18181b;--m-ink:#f5f5f7;--m-mut:#b7b7bf;--m-line:#414147;--m-soft:#232327;--m-act:#f5f5f7;--m-on:#14181a;--m-sh:0 2px 6px rgba(0,0,0,.35);--tm-lav:#b2a1ff;--ai-user:#243d35;--ai-user-ink:#f5f5f7
}
/* Explicit surfaces win over late global/mobile stylesheet loads. */
html body #vxai[data-ai-theme].open{background:var(--bg)!important;color:var(--ink)!important}
html body #vxai[data-ai-theme].open>header,html body #vxai[data-ai-theme].open>.log{background:var(--bg)!important;color:var(--ink)!important;border-color:var(--line)!important}
html body #vxai[data-ai-theme].open>.side{background:var(--card2)!important;color:var(--ink)!important;border-color:var(--line)!important}
html body #vxai[data-ai-theme].open>form{background:var(--card)!important;color:var(--ink)!important;border-color:var(--line)!important}
html body #vxai[data-ai-theme].open textarea,html body #vxai[data-ai-theme].open input{color:var(--ink)!important}
html body #vxai[data-ai-theme].open .m.u{background:var(--ai-user)!important;color:var(--ai-user-ink)!important}
/* Welcome canvas and capability tiles follow the same local palette.
   Keep the existing per-capability accents and the Talk state colors. */
html body #vxai[data-ai-theme].open .welcome,html body #vxai[data-ai-theme].open .welcome .vxh{color:var(--ink)!important}
html body #vxai[data-ai-theme].open .welcome h2{background:none!important;color:var(--ink)!important}
html body #vxai[data-ai-theme].open .welcome .sub,html body #vxai[data-ai-theme].open .welcome .cards small{color:var(--muted)!important}
html body #vxai[data-ai-theme].open .welcome .cats button{background:var(--card)!important;color:var(--ink)!important;border-color:var(--line)!important}
html body #vxai[data-ai-theme].open .welcome .cats button.on{background:var(--ink)!important;color:var(--card)!important;border-color:var(--ink)!important}
html body #vxai[data-ai-theme].open .welcome .cards button{background:var(--card)!important;background:linear-gradient(160deg,color-mix(in srgb,var(--c,#7a5cd6) 14%,var(--card)),var(--card) 70%)!important;color:var(--ink)!important;border-color:var(--line)!important}
html body #vxai[data-ai-theme].open .talkbar .tk:is([data-st="idle"],:not([data-st])){background:var(--ink)!important;color:var(--bg)!important}
html body #vxai[data-ai-theme].open .talkbar .ty{color:var(--muted)!important}
html body #vxai[data-ai-theme].open header button:not([hidden]),html body #vxai[data-ai-theme].open header button:not([hidden]) :is(span,svg,path,circle){
  color:var(--ai-toolbar-ink)!important
}
html body #vxai[data-ai-theme="light"]{--ai-toolbar-ink:#000}
html body #vxai[data-ai-theme="dark"]{--ai-toolbar-ink:#fff}
html body #vxai[data-ai-theme].open header button:not([hidden]){background:transparent!important;border:1px solid var(--ai-toolbar-ink)!important;box-shadow:none!important;opacity:1!important}
html body #vxai[data-ai-theme].open header button:not([hidden]):is(:hover,.on){background:color-mix(in srgb,var(--ai-toolbar-ink) 12%,transparent)!important}
html #vxai[data-toolbar-tone="light"] header button:not([hidden]){background:transparent!important;color:#000!important;border:1px solid #000!important;opacity:1!important;box-shadow:none!important}
html #vxai[data-toolbar-tone="dark"] header button:not([hidden]){background:transparent!important;color:#fff!important;border:1px solid #fff!important;opacity:1!important;box-shadow:none!important}
html #vxai[data-toolbar-tone="light"] header button:not([hidden]):is(:hover,.on){background:rgba(0,0,0,.10)!important}
html #vxai[data-toolbar-tone="dark"] header button:not([hidden]):is(:hover,.on){background:rgba(255,255,255,.15)!important}
html #vxai[data-toolbar-tone] header button:not([hidden]) svg{color:inherit!important;stroke:currentColor!important}
/* Correct the Imagine skin's light-only surfaces in AI dark mode. */
html body #vxai[data-ai-theme="dark"].open{--il:#414147;--ig:#232327}
html body #vxai[data-ai-theme="dark"].open .side input,html body #vxai[data-ai-theme="dark"].open textarea{background:#232327!important;color:#f5f5f7!important;border-color:#62626a!important}
html body #vxai[data-ai-theme="dark"].open :is(input,textarea)::placeholder{color:#b7b7bf!important;opacity:1!important}
html body #vxai[data-ai-theme="dark"].open .side .nw{background:#303037!important;color:#f5f5f7!important;border:1px solid #62626a!important}
html body #vxai[data-ai-theme="dark"].open .side .it:is(.on,:hover){background:#303037!important}
html body #vxai[data-ai-theme="dark"].open .welcome :is(.trust b,.trust small,.chk,.chk span){color:#e1e1e5!important}
html body #vxai[data-ai-theme="dark"].open .welcome .trust .orb{background:#232327!important;color:#f5f5f7!important;box-shadow:0 0 0 2px #62626a,14px 0 0 0 #414147,28px 0 0 0 #303037!important}
html body #vxai[data-ai-theme="dark"].open .welcome .cta button{background:#303037!important;color:#f5f5f7!important;border:1px solid #62626a!important}
html body #vxai[data-ai-theme="dark"].open .welcome .cta button.ol{background:#18181b!important;color:#f5f5f7!important;border:1px solid #62626a!important}
html body #vxai[data-ai-theme="dark"].open .welcome .vxf{background:#18181b!important;color:#f5f5f7!important;border-color:#414147!important}
html body #vxai[data-ai-theme="dark"].open .welcome .fbar{border-color:#414147!important;color:#f5f5f7!important}
html body #vxai[data-ai-theme="dark"].open .welcome .fl,html body #vxai[data-ai-theme="dark"].open .welcome .fl svg{color:#f5f5f7!important}
html body #vxai[data-ai-theme="dark"].open .welcome .svc span{background:#303037!important;color:#f5f5f7!important;border:1px solid #414147}
html body #vxai[data-ai-theme="dark"].open .welcome .cards .ic{background:#303037!important;color:#f5f5f7!important;box-shadow:none!important}
html body #vxai[data-ai-theme="dark"].open .welcome .cards b{color:#f5f5f7!important}
html body #vxai[data-ai-theme="dark"].open .welcome .cards .nw{background:#303037!important;color:#f5f5f7!important;border:1px solid #62626a}
html body #vxai[data-ai-theme="dark"].open .talkbar .tk:is([data-st="idle"],:not([data-st])){background:#232327!important;color:#f5f5f7!important;border:1px solid #414147!important}
html body #vxai[data-ai-theme="dark"].open .talkbar .tk:is([data-st="idle"],:not([data-st])) :is(b,small){color:#f5f5f7!important;opacity:1!important}
html body #vxai[data-ai-theme="dark"].open header>svg{color:#f5f5f7!important}
html body #vxai[data-ai-theme] header button[hidden]{display:none!important}
`; document.head.appendChild(style);
    let pending = false;
    const schedule = () => {
      if (pending) return; pending = true;
      requestAnimationFrame(() => { pending = false; syncAITheme(); });
    };
    const observer = new MutationObserver(schedule);
    [document.documentElement, document.body, box, box.querySelector('header')].filter(Boolean).forEach(n => observer.observe(n, {attributes:true,attributeFilter:['data-theme','class','style']}));
    window.addEventListener('resize', schedule, {passive:true});
    document.addEventListener('load', e => { if (e.target && e.target.tagName === 'LINK') schedule(); }, true);
    syncAITheme(); schedule(); setTimeout(schedule, 600); setTimeout(schedule, 1500);
  }
  box.querySelector('[data-x=page]').addEventListener('click', () => { chSave(); location.href = AIROOT + 'msp-bi/?ai=1' + (CH.cur ? '&c=' + encodeURIComponent(CH.cur) : '') });
  if (window.VXAI_PAGE) {
    document.documentElement.classList.add('vxai-page'); setFull(true); if (!box.classList.contains('open')) toggle();
    ['close', 'full', 'page'].forEach(k => { const x = box.querySelector('[data-x=' + k + ']'); if (x) x.hidden = true }); fab.style.display = 'none';
    const q0 = new URLSearchParams(location.search).get('q'); if (q0) { history.replaceState(null, '', location.pathname); setTimeout(() => send(q0), 900) } const c0 = new URLSearchParams(location.search).get('c'); const go = () => { if (!chUserNav && c0 && CH.list.find(c => c.id === c0)) chShow(c0); chSide() }; go(); setTimeout(() => { chPull && chPull(); setTimeout(go, 800) }, 300);
  }
  /* for the AI platform tabs (shared/ai/tabs.js): the live route with its memory, and one question to one chosen service */
  const svcList = () => { const C = chain(); return route(C).map((p, i) => { const r = RT[p.id] || {}; return { id: p.id, name: p.name, base: p.base, model: p.model, owner: p.tier === 'owner', rank: i + 1, ms: r.n ? r.ms : null, n: r.n || 0, fail: r.fail || 0, until: r.until > Date.now() ? r.until : 0, today: r.day === utcDay() ? (r.cnt || 0) : 0, rpd: p.rpd || 0 } }) };
  async function askVia(id, q) { const p = chain().find(x => x.id === id); if (!p) throw new Error('unknown service'); const t0 = performance.now(); const a = await callOne(p, [{ role: 'system', content: 'Answer clearly and briefly.' }, { role: 'user', content: q }], 800); return { a, ms: Math.round(performance.now() - t0) } }
  window.VXAI = { open: () => { if (!box.classList.contains('open')) toggle(); }, full: (on) => { if (!window.VXAI_PAGE) return goAI(); setFull(on !== false); if (!box.classList.contains('open')) toggle(); }, send: (q, r) => window.VXAI_PAGE ? send(q, r) : goAI(q), ask, services: svcList, askVia, ready: () => !!(cfg && (VIAHUB || (cfg.mode !== 'local' && SRV.k))) };
})();
