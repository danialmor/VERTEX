/* Approved adaptive project identities. This rollout enables Project Control only.
 * Main VERTEX logo and Universe cards remain unchanged until final coordinated cutover. */
(function(B){
  'use strict';
  if(!B||!B.base)return;
  var root=new URL('msp-bi/',B.base), loc=location;
  if(loc.origin!==root.origin||!loc.pathname.startsWith(root.pathname))return;
  var query=new URLSearchParams(loc.search);
  if(query.get('ai')==='1'||query.has('app'))return; // routed AI, mail, messenger and desk are separate identities
  var base=new URL('branding/',root).href, rev='?brand=01-v1', html=document.documentElement;
  var mq=typeof matchMedia==='function'?matchMedia('(prefers-color-scheme: dark)'):null;
  var identity={id:'01',slug:'project-control',color:'#FC4447',highlight:'#FC6264'};
  var icons={light:base+'light.svg'+rev,dark:base+'dark.svg'+rev,touch:new URL('icon-180.png'+rev,root).href};
  var lastTheme=null;
  function theme(){var t=html.getAttribute('data-theme');return t==='dark'||t==='light'?t:(mq&&mq.matches?'dark':'light')}
  function applyImage(img){if(img&&img.getAttribute('src')!==icons[theme()]){img.src=icons[theme()];img.alt='Project Control 01'}}
  function refresh(force){
    var t=theme();if(!force&&t===lastTheme)return;lastTheme=t;
    [].forEach.call(document.querySelectorAll('link[rel="icon"]'),function(el){if(el.href!==icons[t]){el.href=icons[t];el.type='image/svg+xml'}});
    [].forEach.call(document.querySelectorAll('link[rel="apple-touch-icon"]'),function(el){if(el.href!==icons.touch)el.href=icons.touch});
    [].forEach.call(document.querySelectorAll('.vxlogo img'),applyImage);
    [].forEach.call(document.querySelectorAll('[data-mark="project-control"]'),function(el){el.innerHTML=B.mark(identity.slug,+el.getAttribute('data-mark-size')||40)});
    [].forEach.call(document.querySelectorAll('[data-mark-favicon="project-control"]'),function(el){el.href=icons[t]});
  }
  var original=B.mark, oldURL=B.markURL, svg={"light":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\" viewBox=\"0 0 100 100\" role=\"img\" aria-label=\"Project Control 01\"><defs><linearGradient id=\"v\" x1=\"0\" y1=\"0\" x2=\".28\" y2=\"1\"><stop stop-color=\"#3B3D42\"/><stop offset=\"1\" stop-color=\"#101114\"/></linearGradient><linearGradient id=\"t\" x1=\"0\" y1=\"0\" x2=\".8\" y2=\"1\"><stop stop-color=\"#FC6264\"/><stop offset=\"1\" stop-color=\"#FC4447\"/></linearGradient></defs><path d=\"M8 23H22Q28 23 32 30L50 59L68 30Q72 23 78 23H92L63 77Q58 86 50 86Q42 86 37 77Z\" fill=\"url(#v)\" stroke=\"#050607\" stroke-width=\".3\"/><path d=\"M50 59L41 78\" stroke=\"#050607\" stroke-width=\".6\"/><path d=\"M36 31H64L50 56Z\" fill=\"url(#t)\"/><text x=\"50\" y=\"40.2\" fill=\"#08090B\" font-size=\"8.7\" font-weight=\"700\" font-family=\"DejaVu Sans,Arial,sans-serif\" text-anchor=\"middle\" dominant-baseline=\"middle\">01</text></svg>","dark":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"100\" height=\"100\" viewBox=\"0 0 100 100\" role=\"img\" aria-label=\"Project Control 01\"><defs><linearGradient id=\"v\" x1=\"0\" y1=\"0\" x2=\".28\" y2=\"1\"><stop stop-color=\"#C6CED1\"/><stop offset=\"1\" stop-color=\"#515861\"/></linearGradient><linearGradient id=\"t\" x1=\"0\" y1=\"0\" x2=\".8\" y2=\"1\"><stop stop-color=\"#FC6264\"/><stop offset=\"1\" stop-color=\"#FC4447\"/></linearGradient></defs><path d=\"M8 23H22Q28 23 32 30L50 59L68 30Q72 23 78 23H92L63 77Q58 86 50 86Q42 86 37 77Z\" fill=\"url(#v)\" stroke=\"#33393E\" stroke-width=\".3\"/><path d=\"M50 59L41 78\" stroke=\"#33393E\" stroke-width=\".6\"/><path d=\"M36 31H64L50 56Z\" fill=\"url(#t)\"/><text x=\"50\" y=\"40.2\" fill=\"#08090B\" font-size=\"8.7\" font-weight=\"700\" font-family=\"DejaVu Sans,Arial,sans-serif\" text-anchor=\"middle\" dominant-baseline=\"middle\">01</text></svg>"}, count=0;
  B.mark=function(slug,size,opt){var p=typeof slug==='string'?slug:slug&&slug.slug;if(p!==identity.slug)return original.apply(this,arguments);size=Number(size)||40;var unique='pc01-'+(++count)+'-';return svg[theme()].replace('width="100" height="100"','width="'+size+'" height="'+size+'"').replace(/id="([vt])"/g,function(_,x){return 'id="'+unique+x+'"'}).replace(/url\(#([vt])\)/g,function(_,x){return 'url(#'+unique+x+')'})};
  B.markURL=function(slug){var p=typeof slug==='string'?slug:slug&&slug.slug;return p===identity.slug?icons[theme()]:oldURL.apply(this,arguments)};
  B.projectIdentity=identity;
  function start(){
    refresh(true);
    if(typeof MutationObserver==='function'){
      new MutationObserver(function(){refresh(false)}).observe(html,{attributes:true,attributeFilter:['data-theme']});
      if(document.body)new MutationObserver(function(records){records.forEach(function(rec){[].forEach.call(rec.addedNodes,function(node){if(node.nodeType!==1)return;if(node.matches&&node.matches('.vxlogo img'))applyImage(node);if(node.querySelectorAll)[].forEach.call(node.querySelectorAll('.vxlogo img'),applyImage)})})}).observe(document.body,{childList:true,subtree:true});
    }
    if(mq){var onTheme=function(){refresh(false)};if(mq.addEventListener)mq.addEventListener('change',onTheme);else if(mq.addListener)mq.addListener(onTheme)}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(window.BRAND);

