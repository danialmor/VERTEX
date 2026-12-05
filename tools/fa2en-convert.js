/* msp-bi Persian→English source conversion. Usage: node conv.js <file> [--apply]
   Translates Persian text runs inside JS string literals, comments and HTML text; never regex, object keys,
   compared/looked-up values, header-alias lists or short codes. Writes map.json (en→fa) for the translator memory. */
const acorn=require(process.env.ACORN||'acorn');const fs=require('fs');
const F=process.argv[2],APPLY=process.argv.includes('--apply');const s=fs.readFileSync(F,'utf8');const FA=/[\u0600-\u06FF]/;
const RUN=/[\u0600-\u06FF](?:[\u0600-\u06FF\u200c\u200f ،؛؟«»\-–—:\/()0-9۰-۹٪.!?,]*[\u0600-\u06FF»)؟!.])?/g;
const blocks=[];if(F.endsWith('.js'))blocks.push([0,s.length]);else{const re=/<script(?![^>]*\bsrc=)(?![^>]*type="text\/template")[^>]*>([\s\S]*?)<\/script>/g;let m;while((m=re.exec(s))){const st=m.index+m[0].indexOf('>')+1;blocks.push([st,st+m[1].length])}}
const lits=[],cms=[],keep=new Set(JSON.parse(fs.readFileSync((process.env.VOCAB||__dirname+'/fa2en-keep-vocab.json'),'utf8'))),inJS=new Uint8Array(s.length),styles=[];
{const re=/<style[^>]*>[\s\S]*?<\/style>/g;let m;while((m=re.exec(s)))for(let i=m.index;i<m.index+m[0].length;i++)inJS[i]=2}
const CMP=/(===|!==|==|indexOf \(|includes \(|test \(|startsWith \(|endsWith \(|case|has \(|replace \(|split \(|lastIndexOf \()\s*$/;
for(const [a,b] of blocks){for(let i=a;i<b;i++)inJS[i]=1;const code=s.slice(a,b);const toks=[];
 try{for(const k of acorn.tokenizer(code,{ecmaVersion:'latest',allowHashBang:true,onComment:(blk,txt,st,en)=>{if(FA.test(txt))cms.push([a+st,a+en])}}))toks.push(k)}catch(e){console.error('tokenize fail',e.message);process.exit(1)}
 const T=i=>toks[i]?code.slice(toks[i].start,toks[i].end):'';
 // header-alias arrays: array literal mixing Persian strings with English column words
 let stack=[];
 toks.forEach((k,i)=>{const raw=T(i);if(raw==='['){stack.push({i,ss:[]});return}if(raw===']'){const fr=stack.pop();if(fr){const vals=fr.ss.map(x=>x[1]);if(vals.some(v=>FA.test(v))&&vals.some(v=>/^['"](start|finish|end|duration|progress|name|wbs|% ?complete|percent complete|task name|baseline|summary|weight|critical|predecessors|resource names|outline level|status|code|title|unit|cause|date|days)/i.test(v)))vals.forEach(v=>keep.add(v.slice(1,-1)))}return}
  if(k.type.label==='string'&&stack.length)stack[stack.length-1].ss.push([i,raw]);if(k.type.label!=='string'||!FA.test(raw))return;
  const prev=[T(i-3),T(i-2),T(i-1)].join(' '),next=T(i+1),val=raw.slice(1,-1);
  if(CMP.test(prev)||/^(===|!==|==)$/.test(next)||(next===':'&&/^[{,]$/.test(T(i-1)))||(T(i-1)==='('&&/^(has|indexOf|includes|replace|split|test)$/.test(T(i-2)))||(T(i-1)===','&&T(i-3)==='replace'))keep.add(val);

  lits.push([a+k.start,a+k.end,raw[0]])})}
// HTML text outside script/style
const html=[];{const re=/>([^<]*[\u0600-\u06FF][^<]*)</g;let m;while((m=re.exec(s))){const st=m.index+1;if(!inJS[st])html.push([st,st+m[1].length,null])}
 const ra=/\s(title|placeholder|aria-label|alt|content)="([^"]*[\u0600-\u06FF][^"]*)"/g;while((m=ra.exec(s))){const st=m.index+m[0].indexOf('"')+1;if(!inJS[st])html.push([st,st+m[2].length,'"'])}}
// collect segments
const segs=new Set();const spans=[...lits.map(x=>[...x,'lit']),...cms.map(x=>[...x,null,'cm']),...html.map(x=>[...x,'html'])];
spans.forEach(sp=>{const t=s.slice(sp[0],sp[1]);if(sp[3]==='lit'&&keep.has(t.slice(1,-1)))return;(t.match(RUN)||[]).forEach(r=>{if(!keep.has(r.trim()))segs.add(r.trim())})});
console.log(F,'literals',lits.length,'kept values',keep.size,'comments',cms.length,'html',html.length,'unique segments',segs.size);
fs.writeFileSync(__dirname+'/segs-'+F.split('/').pop()+'.json',JSON.stringify({segs:[...segs],keep:[...keep]}));
if(!APPLY)return;
const MAP=JSON.parse(fs.readFileSync((process.env.MAP||__dirname+'/fa2en-map.json'),'utf8'));
let out='',pos=0,n=0,miss=0;spans.sort((x,y)=>x[0]-y[0]);
for(const sp of spans){if(sp[0]<pos)continue;let t=s.slice(sp[0],sp[1]);if(sp[3]==='lit'&&keep.has(t.slice(1,-1)))continue;
 const q=sp[3]==='lit'?sp[2]:sp[3]==='html'?sp[2]:null;
 const nt=t.replace(RUN,r=>{const k=r.trim();if(keep.has(k))return r;const e=MAP[k];if(!e){miss++;return r}n++;let v=r.replace(k,e);if(q==="'")v=v.replace(/\\/g,'\\\\').replace(/'/g,"\\'");if(q==='"')v=v.replace(/"/g,'&quot;');if(sp[3]==='cm')v=v.replace(/\*\//g,'* /');if(q===null&&sp[3]==='html')v=v.replace(/</g,'&lt;');if(q==='`')v=v.replace(/`/g,'\\`').replace(/\$\{/g,'\\${');return v});
 out+=s.slice(pos,sp[0])+nt;pos=sp[1]}
out+=s.slice(pos);fs.writeFileSync(F,out);console.log('replaced',n,'missing',miss);
