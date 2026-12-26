// Run with node msp-bi/plugin-report.test.cjs
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(__dirname+'/index.html','utf8');
const code=html.slice(html.indexOf('function num(v){var n=Number(v)'),html.indexOf('window.VXScheduleReport='));
const report=new Function('window','jdn',code+';return pluginProgress')({},String);
const task={Start:'2030-01-01',Finish:'2030-01-31',Wbs:'1.1',PercentComplete:40,
 Extra:{BaselineStart:'2026-01-01',BaselineFinish:'2026-01-10',ActualStart:'2026-01-04'}};
const run=(...Tasks)=>report({Extra:{StatusDate:'2026-01-05T17:00:00'},Tasks});
const a=run({Summary:true,PercentComplete:100},task);
assert.equal(a.plan,50);
assert.equal(a.act,40);
assert.equal(a.dev,-10);
assert.deepEqual(a.sc.act.slice(0,7),[0,0,0,0,20,40,null]);
assert.equal(a.sc.plan.at(-1),100);
assert.equal(a.sc.perA.reduce((x,y)=>x+y),40);
const finished={...task,PercentComplete:100,ActualStart:'2026-01-01',ActualFinish:'2026-01-02'};
assert.equal(run(finished).sc.act[1],50);
assert.equal(run(finished).sc.act[3],100);
assert.equal(run({...task,Number4:3},{...finished,Number4:1}).act,55);
assert.equal(run({...task,ActualStart:'2026-01-08'}).act,0);
assert.equal(run({...task,BaselineStart:'NA'}).plan,null);
assert.equal(run({...task,ActualStart:'NA'}).undated,1);
assert.equal(run({...task,BaselineStart:'2026-01-05',BaselineFinish:'2026-01-05'}).plan,100);
assert.equal(run({Summary:true}),null);
for(let i=0;i<15;i++)assert.equal(run({...task,PercentComplete:i}).act,i);
console.log('Plugin report tests passed');
