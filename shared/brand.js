/* ریشه‌ی برند اکوسیستم — نام، لوگو، شعارها و دوازده پلتفرم.
   برای تغییر برند در همه‌ی صفحه‌ها فقط همین فایل (و در صورت نیاز تصویر لوگو) را عوض کنید.
   هر صفحه این فایل را در <head> بارگذاری می‌کند و جاهایی که data-brand دارند خودکار پر می‌شوند:
     data-brand="name"        نام برند            data-brand="logo"     تصویر لوگو (src و alt)
     data-brand="tagline-en"  شعار انگلیسی        data-brand="tagline-fa" شعار فارسی
     data-brand="motto"       شعار پایین صفحه     data-brand="favicon"  آیکون تب مرورگر
   در عنوان صفحه، {brand} با نام برند جایگزین می‌شود. */
(function () {
  'use strict';
  var me = document.currentScript, base = me ? new URL('../', me.src).href : '/';
  var B = {
    name: 'VERTEX',
    kanji: '',
    tagline_en: 'Twelve Platforms · One Ecosystem',
    tagline_fa: 'اکوسیستم دوازده پلتفرم',
    motto: 'Where every line meets',
    logo: base + 'assets/vertex-mark.png',
    logo_alt: 'VERTEX mark: a silver and gold V with a golden orbit ring on navy',
    base: base,
    /* شماره‌ی رومی، شناسه (همان شناسه‌ی هاب)، نام و توضیح انگلیسی و فارسی، رنگ، آیکون، نشانی */
    platforms: [
      ['I', 'project-control', 'Project Control', 'کنترل پروژه', 'Scheduling and project management', 'زمان‌بندی و مدیریت پروژه', '#A970F6', 'crane', 'msp-bi/'],
      ['II', 'ai', 'AI', 'هوش مصنوعی', 'AI engine for the whole ecosystem', 'موتور هوش مصنوعی همه‌ی پلتفرم‌ها', '#f25a22', 'spark', 'ai/'],
      ['III', 'messenger', 'Messenger', 'مسنجر', 'Company communication', 'گفت‌وگوی درون‌سازمانی', '#f7941d', 'chat', 'messenger/'],
      ['IV', 'users-panel', 'User Control Panel', 'کنترل پنل کاربران', 'Accounts and permissions', 'حساب‌ها و دسترسی‌ها', '#fbb817', 'users', 'admin/'],
      ['V', 'executive-desk', 'CEO & Secretary Desk', 'میز مدیرعامل و منشی', 'Management and decisions', 'مدیریت و تصمیم‌گیری', '#e8d200', 'tie', 'aide/'],
      ['VI', 'mail', 'Letters & Email', 'نامه‌نگاری و ایمیل', 'Smart correspondence', 'مکاتبات هوشمند', '#8dc63f', 'mail', 'vmail/'],
      ['VII', 'file-manager', 'File Manager', 'فایل منیجر', 'Documents and files', 'اسناد و فایل‌ها', '#00a650', 'folder', 'files/'],
      ['VIII', 'portfolio', 'Portfolio', 'پرتفولیو', 'Activity and profile analysis', 'تحلیل فعالیت و سوابق', '#00a99d', 'chart', ''],
      ['IX', 'shared-cursor', 'Shared Cursor', 'موس مشترک', 'Real-time collaboration', 'همکاری هم‌زمان', '#0072bc', 'cursor', ''],
      ['X', 'designer', 'Designer Workspace', 'فضای طراح', 'Design and creativity', 'طراحی و خلاقیت', '#2e3192', 'pal', ''],
      ['XI', 'crm', 'CRM', 'مشتریان', 'Clients and relationships', 'مشتریان و ارتباطات', '#662d91', 'hand', ''],
      ['XII', 'trading', 'Trading', 'تریدینگ', 'Crypto market research and trading tools', 'ابزارهای تحلیل بازار و ترید کریپتو', '#c2185b', 'chart', 'trading/']
    ].map(function (p) { return { n: p[0], slug: p[1], en: p[2], fa: p[3], desc_en: p[4], desc_fa: p[5], color: p[6], icon: p[7], href: p[8] ? base + p[8] : '' } })
  };
  /* پلتفرم با شناسه */
  B.platform = function (slug) { for (var i = 0; i < B.platforms.length; i++) if (B.platforms[i].slug === slug) return B.platforms[i]; return null };
  /* «I — Project Control» یا «I — کنترل پروژه» */
  B.label = function (slug, lang) { var p = typeof slug === 'object' ? slug : B.platform(slug); return p ? p.n + ' \u2014 ' + (lang === 'fa' ? p.fa : p.en) : String(slug || '') };
  B.desc = function (slug, lang) { var p = typeof slug === 'object' ? slug : B.platform(slug); return p ? (lang === 'fa' ? p.desc_fa : p.desc_en) : '' };
  /* نشان هر پلتفرم (قانون G1): مثلث وارونه‌ی ورتکس به رنگ همان پلتفرم و شماره‌ی رومی‌اش داخل آن.
     B.mark('project-control', 40) → رشته‌ی SVG ؛ B.markURL(slug) → نشانی data برای favicon یا <img> */
  B.mark = function (slug, size, opt) {
    var p = typeof slug === 'object' ? slug : B.platform(slug); if (!p) return ''; size = size || 40; opt = opt || {};
    if (p.slug === 'project-control') { var icon = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 100 100\" role=\"img\" aria-labelledby=\"title\"><title id=\"title\">Project Control · 02</title><defs><linearGradient id=\"v\" x1=\"0\" x2=\"1\" y1=\"0\" y2=\"1\"><stop stop-color=\"#292A32\"/><stop offset=\"1\" stop-color=\"#101117\"/></linearGradient><linearGradient id=\"c\" x1=\"0\" x2=\".28\" y1=\"0\" y2=\"1\"><stop stop-color=\"#D9B6FF\"/><stop offset=\"1\" stop-color=\"#A970F6\"/></linearGradient></defs><path d=\"M12 26 H27 Q32 26 35 31 L50 59 L65 31 Q68 26 73 26 H88 L59 77 Q55 83 50 83 Q45 83 41 77 Z\" fill=\"url(#v)\" stroke=\"#555862\" stroke-width=\".28\"/><path d=\"M38.5 26 H61.5 Q65.1 26 63.8 29.5 L52.0 50.8 Q50 54.3 48 50.8 L36.2 29.5 Q34.9 26 38.5 26 Z\" fill=\"url(#c)\"/><text x=\"50\" y=\"35\" dy=\".32em\" font-family=\"system-ui,Arial,sans-serif\" font-size=\"9\" font-weight=\"650\" font-variant-numeric=\"tabular-nums\" text-anchor=\"middle\" fill=\"#08090B\">02</text></svg>"; return icon.replace('<svg ', '<svg width="' + size + '" height="' + size + '" '); }
    var c = p.color, id = 'vm' + p.n + Math.random().toString(36).slice(2, 6), L = p.n.length, fs = L >= 4 ? 21 : L === 3 ? 25 : L === 2 ? 30 : 34;
    var lum = (function (h) { h = h.replace('#', ''); var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 })(c), ink = lum > 0.62 ? '#1a1a1a' : '#ffffff';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" role="img" aria-label="' + p.n + ' — ' + p.en + '"' + (opt.cls ? ' class="' + opt.cls + '"' : '') + '>' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '"/><stop offset="1" stop-color="' + c + '" stop-opacity=".78"/></linearGradient></defs>' +
      '<path d="M8 14 Q4 8 11 8 H89 Q96 8 92 14 L54 86 Q50 93 46 86 Z" fill="url(#' + id + ')" stroke="' + c + '" stroke-width="2" stroke-linejoin="round"/>' +
      '<text x="50" y="' + (L >= 3 ? 44 : 46) + '" text-anchor="middle" dominant-baseline="middle" font-family="Georgia,\'Times New Roman\',serif" font-weight="700" font-size="' + fs + '" fill="' + ink + '" letter-spacing=".5">' + p.n + '</text></svg>';
  };
  B.markURL = function (slug, size) { return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(B.mark(slug, size || 64)) };
  /* پر کردن جاهای data-brand در صفحه */
  B.apply = function (root) {
    root = root || document;
    [].forEach.call(root.querySelectorAll('[data-brand]'), function (el) {
      var k = el.getAttribute('data-brand');
      if (k === 'logo') { el.src = B.logo; if (el.hasAttribute('data-brand-alt')) el.alt = B.logo_alt }
      else if (k === 'favicon') el.href = B.logo;
      else if (k === 'name') el.textContent = B.name;
      else if (k === 'tagline-en') el.textContent = B.tagline_en;
      else if (k === 'tagline-fa') el.textContent = B.tagline_fa;
      else if (k === 'motto') el.textContent = B.motto;
    });
    /* data-mark="slug": نشان پلتفرم داخل عنصر؛ data-mark-favicon="slug" روی <link rel=icon> */
    [].forEach.call(root.querySelectorAll('[data-mark]'), function (el) { el.innerHTML = B.mark(el.getAttribute('data-mark'), +el.getAttribute('data-mark-size') || 40) });
    [].forEach.call(root.querySelectorAll('[data-mark-favicon]'), function (el) { el.href = B.markURL(el.getAttribute('data-mark-favicon')) });
    if (document.title.indexOf('{brand}') >= 0) document.title = document.title.replace(/\{brand\}/g, B.name);
  };
  /* VX-035 single edit point: the ecosystem admin edits platform names, descriptions and colours in the control panel
     (Platforms tab) → cloud doc "brand-cfg" {t, p:{slug:{fa,en,desc_fa,desc_en,color}}}. Every page applies the cached copy at once,
     then fetches the latest; when it changed, the page reloads once so lists everywhere show the new text. */
  B.KEYS = ['fa', 'en', 'desc_fa', 'desc_en', 'color'];
  B.applyCfg = function (cfg) { var o = (cfg && cfg.p) || {}; B.platforms.forEach(function (p) { var x = o[p.slug]; if (!x) return; B.KEYS.forEach(function (k) { if (x[k] != null && String(x[k]).trim() !== '') p[k] = String(x[k]).trim() }) }) };
  B.CLOUD = 'https://vertex-cloud.0tddq47ko7zqg6gdmwllyzi.workers.dev'; try { B.CLOUD = (localStorage.getItem('vxCloud') || B.CLOUD).replace(/\/+$/, '') } catch (e) { }
  var cfg0 = null; try { cfg0 = JSON.parse(localStorage.getItem('vxBrandCfg') || 'null') } catch (e) { } if (cfg0) B.applyCfg(cfg0);
  B.cfg = cfg0 || { t: 0, p: {} };
  B.saveCfg = function (cfg) { cfg.t = Date.now(); try { localStorage.setItem('vxBrandCfg', JSON.stringify(cfg)) } catch (e) { } B.cfg = cfg; B.applyCfg(cfg); return fetch(B.CLOUD + '/doc/brand-cfg', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cfg) }).then(function (r) { if (!r.ok) throw new Error('cloud ' + r.status); return true }) };
  try { fetch(B.CLOUD + '/doc/brand-cfg', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null }).then(function (c) { if (!c || !c.t || (cfg0 && cfg0.t === c.t)) return; try { localStorage.setItem('vxBrandCfg', JSON.stringify(c)) } catch (e) { } B.cfg = c; B.applyCfg(c); B.apply(); try { if (!sessionStorage.getItem('vxBrandR' + c.t)) { sessionStorage.setItem('vxBrandR' + c.t, '1'); location.reload() } } catch (e) { } }).catch(function () { }) } catch (e) { }
  window.BRAND = B;
  // PC-042: activate the approved Project Control identity only on its own route.
  var pcRoot = new URL('msp-bi/',base);
  var pcQuery = new URLSearchParams(location.search);
  if(location.origin===pcRoot.origin && location.pathname.startsWith(pcRoot.pathname) &&
      pcQuery.get('ai')!=='1' && !pcQuery.has('app')) {
    var pcScript = document.createElement('script');
    pcScript.src = base + 'shared/project-icon.js?v=01-v1';
    document.head.appendChild(pcScript);
  }
  // VX-069: dedicated AI 03 identity, including the legacy full assistant query.
  var aiRoot = new URL('ai/',base);
  if(location.origin===aiRoot.origin &&
    ((location.pathname===aiRoot.pathname||location.pathname===aiRoot.pathname+'index.html')||
    (location.pathname.startsWith(pcRoot.pathname)&&pcQuery.get('ai')==='1'&&!pcQuery.has('app')))){
    var aiScript=document.createElement('script');
    aiScript.src=base+'shared/ai-icon.js?v=03-v1';document.head.appendChild(aiScript);
  }
  // VX-071: Control Panel 04 only while the existing authenticated panel is visible.
  var adminRoot=new URL('admin/',base);
  if(location.origin===adminRoot.origin&&(location.pathname===adminRoot.pathname||location.pathname===adminRoot.pathname+'index.html')){
    var adminScript=document.createElement('script');adminScript.src=base+'shared/admin-icon.js?v=04-v1';document.head.appendChild(adminScript);
  }
  var filesRoot=new URL('files/',base);if(location.origin===filesRoot.origin&&(location.pathname===filesRoot.pathname||location.pathname===filesRoot.pathname+'index.html')){var filesScript=document.createElement('script');filesScript.src=base+'shared/files-icon.js?v=05-v1';document.head.appendChild(filesScript)}
  var tradingRoot=new URL('trading/',base);if(location.origin===tradingRoot.origin&&(location.pathname===tradingRoot.pathname||location.pathname===tradingRoot.pathname+'index.html')){var tradingScript=document.createElement('script');tradingScript.src=base+'shared/trading-icon.js?v=06-v1';document.head.appendChild(tradingScript)}
  var messengerRoot=new URL('messenger/',base);if(location.origin===messengerRoot.origin&&(location.pathname===messengerRoot.pathname||location.pathname===messengerRoot.pathname+'index.html')){var messengerScript=document.createElement('script');messengerScript.src=base+'shared/messenger-icon.js?v=07-v1';document.head.appendChild(messengerScript)}
  var mailRoot=new URL('vmail/',base);if(location.origin===mailRoot.origin&&(location.pathname===mailRoot.pathname||location.pathname===mailRoot.pathname+'index.html')){var mailScript=document.createElement('script');mailScript.src=base+'shared/mail-icon.js?v=08-v1';document.head.appendChild(mailScript)}
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { B.apply() }); else B.apply();
})();
