const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = process.cwd();
const out = path.join(root,'screenshot-output');
fs.mkdirSync(out,{recursive:true});
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 try {
 const url=new URL(req.url,'http://localhost');
 let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
 let data=fs.readFileSync(file);
 // Isolated local marketing fixture only: never change production authentication.
 if(file===path.join(root,'msp-bi','index.html')){
 data=data.toString().replace(/<script\b[^>]*src="[^"]*\/(?:auth|cloud|track)\.js[^"]*"[^>]*>\s*<\/script>/gi,'');
 }
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data);
 }catch(e){res.writeHead(404).end();}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1600,height:1000},deviceScaleFactor:1.5,locale:'en-US',serviceWorkers:'block'});
 await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
 const page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const tabs={home:'executive-overview',dash:'dashboard',sched:'schedule',crit:'critical-path',base:'baselines',cal:'calendar',proj:'portfolio',eff:'performance',delay:'delays',plan:'planning',plugin:'plugin',pdata:'project-data',aip:'ai-planner'};
 const results=[];
 try{
 for(const [tab,name] of Object.entries(tabs)){
 try{
 await page.goto(origin+'/msp-bi/?tab='+tab+'&lang=en',{waitUntil:'load',timeout:30000});
 const view=page.locator('#v-'+tab);
 await view.waitFor({state:'visible',timeout:10000});
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(1200);
 if(!await view.evaluate(e=>e.getBoundingClientRect().height>50))throw Error('Empty view');
 await page.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
 results.push({tab,name,status:'captured'});
 }catch(e){results.push({tab,name,status:'failed',error:String(e)});}
 }
 }finally{fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({results,errors,source:'Original MSP-BI local source; network isolated; review before publication'},null,2));await browser.close();server.close();}
 if(results.some(r=>r.status==='failed'))process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
