// Offline project editor tests with an isolated DOM and subscription store.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const db={'msp-index.json':{files:['101']}},els={},$=q=>els[q]||={},sheet={classList:{add(){},contains(){return true}},querySelector:()=>null,querySelectorAll:()=>[]};
let fail=true,renders=0;
const ctx={$,sheet,scrim:sheet,document:{createElement:()=>({}),head:{appendChild(){}}},PINFO:{rows:{}},GHS:{rt:1,q:Promise.resolve()},CLOUDF:true,GH_ON:false,VX_CLOUD:{tenant:()=> 'sample',getDoc:async k=>db[k],putDocNow:async(k,v,expected)=>{assert.equal(expected,db[k]?.t||0);if(fail===true||fail===k)throw Error('offline');db[k]=v}},VXPDATA:{render(){renders++},selectSaved(){renders++}},cur:"pdata",syncPX(){},gsPill(){},GS:"all",gsSet(x){ctx.GS=x},_dPraw:()=>[],pxCode:String,dlNorm:String,dlRealRows:()=>[],FILES:[],dHist:()=>[],kvSet:async()=>{},realSet(){},console};ctx.window=ctx;
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const start=html.indexOf('try{(function(){',html.indexOf('/* VX-030 · Project information'));
const end=html.indexOf('/* Design Planning:',start);
assert(start>0&&end>start);
vm.runInNewContext(html.slice(html.indexOf('var ARCH={codes:'),html.indexOf('var TABS_OPT='))+
 html.slice(html.indexOf('function projectRegistry()'),html.indexOf('window.VX_DATA=function'))+
 html.slice(start,end),ctx);
const values={no:'۱۲۳۴',name:'Sample',pct:'٢٥٫٥',start:'۱۴۰۵/۰۱/۱۵'};
const form={dataset:{},isConnected:true,elements:{namedItem:k=>({value:values[k]||''})}};
const submit=async()=>{$('#piF').onsubmit({preventDefault(){},target:form});await new Promise(r=>setImmediate(r));return $('#piMsg').textContent};
(async()=>{
ctx.VXPINFO.open('new');assert.match(await submit(),/offline/);assert.equal(renders,0);assert.equal(Object.keys(ctx.PINFO.rows).length,0);
fail=false;ctx.g2j=()=>[1405,1,15];assert.match(await submit(),/1234 saved/);assert.equal(renders,1);assert.equal(db['msp-pinfo.json'].rows['1234'].pct,25.5);assert.deepEqual(db['msp-index.json'].files,['101']);
ctx.VXPINFO.open('new');assert.match(await submit(),/already/);values.no='1235';ctx.GHS.rt=0;assert.match(await submit(),/loading/);
ctx.GHS.empty=true;fail='msp-index.json';assert.match(await submit(),/offline/);fail=false;assert.match(await submit(),/1235 saved/);
const api=ctx.VX_PD;
ctx._dPraw=()=>[{code:'1234',fa:'Old name',n:1},{code:'1234',fa:'Duplicate',n:2},{code:'1999',fa:'Old sample'},{code:'3333',fa:'Sample II',n:1}];
assert.equal(api.all().length,3);
assert.equal(api.all()[0].n,'Sample');
ctx.dlRealRows=()=>[{p:'1234',pn:'Sample II'},{p:'3333',pn:'Sample'},{pn:'Sample II'},{pn:'Sample'}];
assert.equal(api.delays('1234').length,1); // Ambiguous names must not match.
assert.equal(api.delays('3333').length,2);
const holder={},events={};
Object.assign(ctx.document,{querySelector:q=>q==='#v-pdata .pdx'?holder:null,getElementById:()=>null,addEventListener:(k,fn)=>events[k]=fn});
ctx.VX_CLOUD.on=true;ctx.VX_CLOUD.listFiles=async()=>[];
ctx.VXD={confirm:async()=>false};
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'../pdata.js'),'utf8'),ctx);
const panel=ctx.VXPDATA;
panel.render();assert.match(holder.innerHTML,/Active \(3\)/);
assert.equal(await panel.remove('1234'),false);
await api.change('1234','archive');
assert.match(holder.innerHTML,/Archive \(1\)/);
assert.doesNotMatch(holder.innerHTML,/data-pdo="1234"/);
const tab=k=>events.click({target:{dataset:{pdview:k},closest(q){return q==='#v-pdata'||q==='button'?this:null}}});
tab('archive');assert.match(holder.innerHTML,/data-pdo="1234"/);
await api.change('1234','restore');
tab('active');ctx.VXD.confirm=async()=>true;
fail='msp-archive';
await assert.rejects(panel.remove('1234'),/offline/);
assert.match(holder.innerHTML,/data-pdo="1234"/);
fail=false;
for(const c of ['1234','1235','3333'])await panel.remove(c);
assert.match(holder.innerHTML,/Active \(0\)/);
ctx.ARCH={deleted:{},codes:{},t:0};await api.reload();
assert.match(holder.innerHTML,/Deleted \(3\)/);
tab('deleted');assert.match(holder.innerHTML,/data-pdo="3333"/);
await api.change('1234','restore');tab('active');
assert.match(holder.innerHTML,/Active \(1\)/);
assert.equal(db['msp-pinfo.json'].rows['1234'].name,'Sample');
ctx.VX_RO=true;await assert.rejects(api.change('1234','delete'),/writable/);ctx.VX_RO=false;
ctx.VXACC={sees:c=>c==='1234'};assert.equal(api.all().length,1);
ctx.VXACC=null;ctx.VXPINFO.open('new');values.no='4321';values.name='Final project';
assert.match(await submit(),/4321 saved/);assert.match(holder.innerHTML,/Final project/);
assert(!html.includes('data-vxarchshow'));
db['msp-archive']={codes:{4321:1},deleted:{},t:db['msp-archive'].t+1};
await assert.rejects(api.change('4321','delete'),/changed/);
assert.equal(api.all().find(x=>x.uid==='4321').arch,true);
ctx._dPraw=()=>[];ctx.PINFO.rows={};ctx.ARCH={codes:{},deleted:{},loaded:true};
for(let i=1001;i<=1015;i++)ctx.PINFO.rows[i]={name:'Project '+i,no:String(i)};
tab('active');assert.match(holder.innerHTML,/Active \(15\)/);
assert.equal(holder.innerHTML.match(/data-pdo=/g).length,15);
console.log('PASS')
})();
