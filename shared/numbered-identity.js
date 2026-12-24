/* Approved Brand Studio display marks; never modifies legacy platform IDs or BRAND. */
(function(w){
'use strict';
let serial=0;
function svg(identity,tone){
 if(!identity||!/^\d{2}$/.test(identity.id)||!/^#[\da-f]{6}$/i.test(identity.color)||!/^#[\da-f]{6}$/i.test(identity.highlight)) return '';
 const dark=tone==='dark', uid='vxnumber-'+identity.id+'-'+(++serial), v=uid+'-v', t=uid+'-t';
 const fill1=dark?'#C6CED1':'#3B3D42',fill2=dark?'#515861':'#101114',stroke=dark?'#33393E':'#050607';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Identity '+identity.id+'" class="numbered-'+(dark?'dark':'light')+'"><defs><linearGradient id="'+v+'" x1="0" y1="0" x2=".28" y2="1"><stop stop-color="'+fill1+'"/><stop offset="1" stop-color="'+fill2+'"/></linearGradient><linearGradient id="'+t+'" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="'+identity.highlight+'"/><stop offset="1" stop-color="'+identity.color+'"/></linearGradient></defs><path d="M8 23H22Q28 23 32 30L50 59L68 30Q72 23 78 23H92L63 77Q58 86 50 86Q42 86 37 77Z" fill="url(#'+v+')" stroke="'+stroke+'" stroke-width=".3"/><path d="M50 59L41 78" stroke="'+stroke+'" stroke-width=".6"/><path d="M36 31H64L50 56Z" fill="url(#'+t+')"/><text x="50" y="40.2" fill="#08090B" font-size="8.7" font-weight="700" font-family="DejaVu Sans,Arial,sans-serif" text-anchor="middle" dominant-baseline="middle">'+identity.id+'</text></svg>';
}
w.VXNumberedIdentity=Object.freeze({svg, pair:identity=>svg(identity,'light')+svg(identity,'dark')});
})(window);
