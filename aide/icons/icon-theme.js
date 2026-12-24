/* Approved AIDE 02 identity. Only presentation assets; no app state. */
(function(){
  'use strict';
  var html=document.documentElement;
  var script=document.currentScript;
  var base=new URL('./',script.src);
  var mq=matchMedia('(prefers-color-scheme: dark)');
  var last='';
  function theme(){var t=html.dataset.theme;return t==='dusk'||t==='dark'?'dark':t==='paper'||t==='light'?'light':mq.matches?'dark':'light'}
  function asset(name){return new URL(name+'?brand=02-v1',base).href}
  function applyMark(el){
    if(!el)return;
    var url=asset(theme()+'.svg'),im=el.querySelector('img[data-aide-brand]');
    if(!im){
      im=document.createElement('img');im.dataset.aideBrand='02';
      im.alt='AIDE 02';im.style.width='100%';im.style.height='100%';im.style.objectFit='contain';
      el.replaceChildren(im);el.style.setProperty('background','transparent','important');el.style.boxShadow='none';
    }
    if(im.src!==url)im.src=url;
  }
  function update(force){
    var t=theme();if(!force&&t===last)return;last=t;
    var f=document.querySelector('link[rel="icon"]');if(!f){f=document.createElement('link');f.rel='icon';document.head.appendChild(f)}
    f.type='image/svg+xml';f.href=asset(t+'.svg');
    var a=document.querySelector('link[rel="apple-touch-icon"]');if(!a){a=document.createElement('link');a.rel='apple-touch-icon';document.head.appendChild(a)}
    a.href=asset('icon-180.png');
    document.querySelectorAll('.brand-mark').forEach(applyMark);
  }
  function start(){
    update(true);
    new MutationObserver(function(){update(false)}).observe(html,{attributes:true,attributeFilter:['data-theme']});
    if(document.body)new MutationObserver(function(records){records.forEach(function(rec){rec.addedNodes.forEach(function(n){if(n.nodeType!==1)return;if(n.matches('.brand-mark'))applyMark(n);n.querySelectorAll('.brand-mark').forEach(applyMark)})})}).observe(document.body,{childList:true,subtree:true});
    mq.addEventListener?mq.addEventListener('change',function(){update(false)}):mq.addListener(function(){update(false)});
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start,{once:true}):start();
})();
