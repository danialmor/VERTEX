/* Dedicated AI entry: the same-origin, existing project-control AI renderer remains
 * responsible for authentication, permissions, project data, Q&A and actions.
 * No token, data, chat or provider is copied into this shell. */
(function(){
'use strict';
const base=new URL('./',document.currentScript.src), root=new URL('../',base);
const shell=new URL(location.href);
const wait=document.getElementById('vxaiEntryWait'), status=document.getElementById('vxaiEntryStatus'), help=document.getElementById('vxaiEntryHelp');
document.getElementById('vxaiEntryRetry').href=shell.href;
let frame=null, pendingTimer=0, syncTimer=0, leaving=false, frameLoaded=false;
function error(){clearTimeout(pendingTimer);if(frame)frame.hidden=true;wait.hidden=false;status.textContent='VERTEX AI did not load. Retry or open the existing assistant.';help.hidden=false}
function rendererURL(){
 const dest=new URL('msp-bi/',root);
 dest.searchParams.set('ai','1');
 // Only full-view parameters, never app=, demo, a foreign URL or access override.
 ['q','c','rev','desktop','m'].forEach(key=>{if(shell.searchParams.has(key))dest.searchParams.set(key,shell.searchParams.get(key))});
 return dest;
}
const dest=rendererURL();
document.getElementById('vxaiEntryFallback').href=dest.href;
if(shell.searchParams.get('solo')==='1'){
 // Preserve the existing explicitly light entry, including its original auth guard.
 document.getElementById('vxaiEntryFallback').hidden=true;
 fetch(new URL('solo.html',base),{cache:'no-store',credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('solo unavailable');return r.text()}).then(html=>{document.open();document.write(html);document.close()}).catch(error);
 return;
}
const brand=document.createElement('script');brand.src=new URL('shared/brand.js',root).href;document.head.appendChild(brand);
function underRoot(url){return url.origin===root.origin&&url.pathname.startsWith(root.pathname)}
function fullRenderer(url,w){
 const pc=new URL('msp-bi/',root).pathname;
 return url.origin===root.origin&&[pc,pc+'index.html',pc+'m/',pc+'m/index.html'].includes(url.pathname)&&(url.searchParams.get('ai')==='1'||w.VXAI_PAGE===true)
}
function navigate(url,guard){
 if(leaving)return;
 if(!underRoot(url)){error();return}
 leaving=true;clearTimeout(pendingTimer);clearInterval(syncTimer);
 if(guard)location.replace(url.href);else location.assign(url.href);
}
function inspect(){
 if(leaving||!frame||!frameLoaded)return;
 let w,url,doc;
 try{w=frame.contentWindow;url=new URL(w.location.href);doc=frame.contentDocument}catch(e){error();return}
 if(url.protocol==='about:')return;
 if(!underRoot(url)){error();return}
 if(fullRenderer(url,w)){
   // The original auth script hides the renderer before any login/denied redirect.
   // Never reveal that hidden document or replace the original gate.
   if(!doc||!doc.documentElement||doc.documentElement.style.visibility==='hidden')return;
   clearTimeout(pendingTimer);wait.hidden=true;frame.hidden=false;
   const de=doc.documentElement, html=document.documentElement;
   const tone=doc.querySelector('#vxai')?.getAttribute('data-toolbar-tone')||de.getAttribute('data-theme');
   if(tone==='dark'||tone==='light'){if(html.dataset.theme!==tone)html.dataset.theme=tone}
   if(de.lang)html.lang=de.lang;
   if(de.dir==='rtl'||de.dir==='ltr')html.dir=de.dir;
   // The renderer consumes q via replaceState, and New Conversation removes c.
   // Drop consumed parameters in the shell too, so refreshing does not replay a question
   // or select a stale conversation. No chat text/records are read outside the renderer.
   const current=new URL(location.href);let changed=false;
   ['q','c'].forEach(k=>{if(current.searchParams.has(k)&&!url.searchParams.has(k)){current.searchParams.delete(k);changed=true}});
   if(changed)history.replaceState(null,'',current.href);
   return;
 }
 // Authentication forms and explicit dashboard navigation belong at the top level.
 // When the existing guard provided a login next= URL pointing to this renderer,
 // return to this dedicated shell instead after the original login succeeds.
 const admin=new URL('admin/',root).pathname;
 const isAdmin=url.pathname===admin||url.pathname===admin+'index.html';
 if(isAdmin&&url.searchParams.has('next')){
   try{const next=new URL(url.searchParams.get('next'),root);if(fullRenderer(next,{}))url.searchParams.set('next',location.href)}catch(e){}
 }
 const isGuard=isAdmin||url.searchParams.has('denied')||url.searchParams.get('solo')==='1';
 navigate(url,isGuard);
}
frame=document.createElement('iframe');frame.id='vxaiRenderer';frame.title='VERTEX AI assistant';
frame.hidden=true;frame.loading='eager';frame.referrerPolicy='same-origin';
frame.setAttribute('allow','microphone; clipboard-read; clipboard-write');
frame.addEventListener('load',()=>{frameLoaded=true;inspect()});frame.addEventListener('error',error);
frame.src=dest.href;document.body.appendChild(frame);
pendingTimer=setTimeout(error,25000);
// Same-origin history.replaceState does not fire load; keep mode/locale/route cleanup in sync.
syncTimer=setInterval(inspect,500);window.addEventListener('pagehide',()=>{clearInterval(syncTimer);clearTimeout(pendingTimer)},{once:true});
})();
