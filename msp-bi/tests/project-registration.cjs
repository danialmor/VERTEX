// Offline project editor tests with an isolated DOM and subscription store.
const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const db={'msp-index.json':{files:['101']}},els={},$=q=>els[q]||={},sheet={classList:{add(){},contains(){return true}},querySelectorAll:()=>[]};
let fail=true,renders=0;
const ctx={$,sheet,scrim:sheet,document:{createElement:()=>({}),head:{appendChild(){}}},PINFO:{rows:{}},GHS:{rt:1,q:Promise.resolve()},CLOUDF:true,GH_ON:false,VX_CLOUD:{tenant:()=> 'sample',getDoc:async k=>db[k],putDocNow:async(k,v)=>{if(fail===true||fail===k)throw Error('offline');db[k]=v}},VXPDATA:{render(){renders++}},kvSet:async()=>{},realSet(){},console};ctx.window=ctx;
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const start=html.indexOf('try{(function(){',html.indexOf('/* VX-030 · Project information'));
const end=html.indexOf('/* Design Planning:',start);
assert(start>0&&end>start);
vm.runInNewContext(html.slice(start,end),ctx);
const values={no:'۱۲۳۴',name:'Sample',pct:'٢٥٫٥',start:'۱۴۰۵/۰۱/۱۵'};
const form={dataset:{},isConnected:true,elements:{namedItem:k=>({value:values[k]||''})}};
const submit=async()=>{$('#piF').onsubmit({preventDefault(){},target:form});await new Promise(r=>setImmediate(r));return $('#piMsg').textContent};
(async()=>{
ctx.VXPINFO.open('new');assert.match(await submit(),/offline/);assert.equal(renders,0);assert.equal(Object.keys(ctx.PINFO.rows).length,0);
fail=false;ctx.g2j=()=>[1405,1,15];assert.match(await submit(),/1234 saved/);assert.equal(renders,1);assert.equal(db['msp-pinfo.json'].rows['1234'].pct,25.5);assert.deepEqual(db['msp-index.json'].files,['101']);
ctx.VXPINFO.open('new');assert.match(await submit(),/already/);values.no='1235';ctx.GHS.rt=0;assert.match(await submit(),/loading/);
ctx.GHS.empty=true;fail='msp-index.json';assert.match(await submit(),/offline/);fail=false;assert.match(await submit(),/1235 saved/);
console.log('PASS')
})();
