import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, mkdtemp, rm, appendFile } from 'node:fs/promises';
import { resolve, dirname, join, extname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { chromium } from 'playwright-core';

const root=resolve(process.argv[2]), here=dirname(fileURLToPath(import.meta.url));
const pin=JSON.parse(await readFile(join(here,'manifest.json'),'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const emit=(name,data)=>console.log('LAB '+name+' '+JSON.stringify(data));
const results=[], errors=[], screenshots=[];
const gate=async(id,name,fn)=>{
  try {const data=await fn(); results.push({id,name,status:'PASS',data});}
  catch(e){results.push({id,name,status:'FAIL',error:String(e.message).slice(0,800)});}
  emit('CASE',results.at(-1));
};
const nv=(id,name,reason)=>{results.push({id,name,status:'NOT VERIFIED',reason});emit('CASE',results.at(-1));};
const files=async d=>(await Promise.all((await readdir(d,{withFileTypes:true})).map(async e=>{
  const p=join(d,e.name); assert(!e.isSymbolicLink()); return e.isDirectory()?files(p):[relative(root,p).split(sep).join('/')];
}))).flat().sort();
const expected=new Map(pin.assets.map(a=>[a[0],a]));
assert.deepEqual(await files(root),[...expected.keys()].sort());
for(const [p,n,h] of pin.assets){const b=await readFile(join(root,p));assert.equal(b.length,n,p);assert.equal(sha(b),h,p);}
emit('DIST',{head:pin.head,tree:pin.tree,assets:13,status:'PASS'});
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2','.svg':'image/svg+xml','.txt':'text/plain'};
const server=createServer(async(req,res)=>{
  try{const p=new URL(req.url,'http://127.0.0.1').pathname.slice(1)||'index.html';
    if(!expected.has(p)){res.writeHead(404);return res.end();}
    res.setHeader('Content-Type',types[extname(p)]||'application/octet-stream');
    res.end(await readFile(join(root,p)));
  }catch{res.writeHead(500);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const profile=await mkdtemp(join(tmpdir(),'lab-browser-'));
let ctx;
const views=[['sorting','/algorithms/bubble-sort'],['search','/algorithms/linear-search'],
 ...['array','static-array','dynamic-array','matrix','stack','queue','linked-list','bst','hash-table','graph'].map(x=>[x,'/structures/'+x])];
try{
 ctx=await chromium.launchPersistentContext(profile,{headless:false,channel:'chromium',chromiumSandbox:true,viewport:null,colorScheme:'light',reducedMotion:'no-preference',args:['--window-size=1440,900','--disable-extensions-except='+join(here,'zoom-extension'),'--load-extension='+join(here,'zoom-extension')]});
 const page=ctx.pages()[0]||await ctx.newPage();
 page.setDefaultTimeout(3500);
 page.on('pageerror',e=>errors.push({type:'pageerror',message:e.message}));
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push({type:m.type(),message:m.text().slice(0,500),url:m.location().url});});
 page.on('requestfailed',r=>errors.push({type:'requestfailed',url:r.url(),error:r.failure()?.errorText}));
 const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:10000});
 const zoom=async factor=>{
   const z=await worker.evaluate(async({origin,factor})=>{
     const t=(await chrome.tabs.query({})).find(x=>x.url?.startsWith(origin));
     if(!t)throw Error('No matching tab');
     await chrome.tabs.setZoomSettings(t.id,{mode:'automatic',scope:'per-tab'});
     await chrome.tabs.setZoom(t.id,factor);
     return {actual:await chrome.tabs.getZoom(t.id),settings:await chrome.tabs.getZoomSettings(t.id)};
   },{origin:url,factor}); assert.equal(z.actual,factor);assert.equal(z.settings.mode,'automatic');return z;
 };
 const rect=async()=>page.evaluate(()=>({innerWidth,innerHeight,outerWidth,outerHeight,dpr:devicePixelRatio,visualScale:visualViewport.scale,client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,sidebar:document.querySelector('#sidebar')?.getBoundingClientRect().width}));
 const vis=async s=>{await page.locator(s).waitFor({state:'visible'});};
 const go=async(route,id)=>{await page.goto(url+'/#'+route);await vis('#'+id+'-section');};
 const click=async s=>page.locator(s).click();
 const fill=async(s,v)=>page.locator(s).fill(String(v));
 const select=async(s,v)=>page.locator(s).selectOption(v);
 const txt=async s=>(await page.locator(s).textContent()).trim();
 const num=async s=>Number(await txt(s));
 const end=async prefix=>{
   const loc=page.locator('#'+prefix+'-step-slider');
   await loc.waitFor({state:'visible'});assert(await loc.isEnabled(),'Trace slider disabled');
   await loc.focus();await loc.press('End');
   assert.equal(await loc.inputValue(),await loc.getAttribute('max'));
 };
 const shot=async name=>{
   const b=await page.screenshot({type:'jpeg',quality:50});
   const size=screenshots.reduce((n,x)=>n+x.bytes,0)+b.length;
   assert(size<10*1024*1024,'Screenshot budget');
   screenshots.push({name,bytes:b.length,sha256:sha(b)});
   // Logs, not billable artifact/cache storage. Only public demo data.
   emit('IMAGE',{name,bytes:b.length,sha256:sha(b),base64:b.toString('base64')});
 };
 await gate('L01','Exact local HTTP asset parity',async()=>{
   await go('/','dashboard');
   for(const [p,n,h] of pin.assets){const r=await page.request.get(url+'/'+p);assert.equal(r.status(),200);const b=await r.body();assert.equal(b.length,n,p);assert.equal(sha(b),h,p);}
   return {browser:await page.evaluate(()=>navigator.userAgent),viewport:await rect(),scope:'loopback only'};
 });
 nv('L01','Direct Preview response parity','Preview uses Vercel Authentication; no secret, bypass or share link authorized.');
 await gate('L02','Dashboard, library and palette',async()=>{
   await go('/','dashboard');assert.match(await page.title(),/AlgoVision Lab/);
   await shot('dashboard-light');
   await click('#sidebar-collapse');assert.equal(await page.locator('#sidebar-collapse').getAttribute('aria-expanded'),'false');
   await click('#sidebar-collapse');
   await click('#global-search-open');await vis('#global-search');await fill('#global-search-query','Graph');
   assert.match(await txt('#global-search-results'),/Graph/i);await page.keyboard.press('Escape');
   assert.equal(await page.evaluate(()=>document.activeElement.id),'global-search-open');
   await page.goto(url+'/#/structures');await vis('#structure-library');
   assert.equal(await page.locator('[data-structure-target]').count(),10);
   await shot('library-light');
 });
 nv('L02','Full navigation/catalogue visual review','Manual review of 7 algorithm cards, real trace mini-preview and tooltip still required.');
 await gate('L03','Hash routing and browser history',async()=>{
   await go('/algorithms/bubble-sort','sorting');await click('#run-sort');
   await click('[data-page="dashboard"]');await vis('#dashboard-section');
   await page.goBack();await vis('#sorting-section');
   await page.reload();await vis('#sorting-section');
   await page.goForward();await vis('#dashboard-section');
   await page.goto(url+'/#/invalid-lab-path');await vis('#dashboard-section');
   assert.equal(new URL(page.url()).hash,'#/');
 });
 nv('L03','Timer/listener and pause lifecycle','History/navigation sampled; lifecycle instrumentation not included.');
 const ops={
  sorting:async()=>{
   for(const name of ['bubble','selection','insertion']){
    await go('/algorithms/'+name+'-sort','sorting');await click('#start-button');
    const vals=await page.locator('#array-bars .bar-value').allTextContents();
    assert(vals.length>1);assert.deepEqual(await page.locator('#array-bars .bar-index').allTextContents(),vals.map((_,i)=>String(i)));
    await end('sort');const sorted=(await page.locator('#array-bars .bar-value').allTextContents()).map(Number);
    assert.deepEqual(sorted,vals.map(Number).sort((a,b)=>a-b));await click('#reset-sort');
   }
   await go('/algorithms/bubble-sort','sorting');await click('#start-button');
   let animation=false;
   for(let i=0;i<80 && await page.locator('#step-sort').isEnabled();i++){
    await click('#step-sort');
    const a=await page.locator('#array-bars').evaluate(el=>el.getAnimations({subtree:true}).some(x=>x.effect?.getKeyframes().some(k=>typeof k.transform==='string'&&k.transform.includes('translateX'))));
    if(a){animation=true;break;}
   }
   assert(animation,'No live swap animation sampled');
  },
  search:async()=>{
   for(const name of ['linear','binary']){await go('/algorithms/'+name+'-search','search');await click('#search-new-array');await end('search');await click('#search-reset');}
   await click('#search-compare');await vis('#search-comparison');
  },
  array:async()=>{await click('#array-reset');const before=await txt('#array-visualizer');await fill('#array-value',97);await click('#array-append');assert.notEqual(await txt('#array-visualizer'),before);assert.match(await txt('#array-visualizer'),/97/);await click('#array-reset');assert.equal(await txt('#array-visualizer'),before);},
  'static-array':async()=>{await click('#array-static-form [type=reset]');const before=await txt('#array-static-slots');await fill('#array-static-index',0);await fill('#array-static-value',97);await click('#array-static-form [value=update]');assert.match(await txt('#array-static-slots'),/97/);assert.equal(await num('#array-static-size'),5);await click('#array-static-form [type=reset]');assert.equal(await txt('#array-static-slots'),before);},
  'dynamic-array':async()=>{await click('#array-dynamic-reset');for(const v of [97,98,99]){await fill('#array-dynamic-value',v);await click('#array-dynamic-form [type=submit]');}assert.equal(await num('#array-dynamic-size'),3);assert(await num('#array-dynamic-capacity')>=3);assert(await num('#array-dynamic-copies')>=2);await click('#array-dynamic-reset');assert.equal(await num('#array-dynamic-size'),0);},
  matrix:async()=>{await click('#array-matrix-form [type=reset]');const before=await txt('#array-matrix-slots');await fill('#array-matrix-row',0);await fill('#array-matrix-column',1);await fill('#array-matrix-value',97);await click('#array-matrix-form [value=update]');assert.match(await txt('#array-matrix-slots'),/97/);await click('#array-matrix-form [type=reset]');assert.equal(await txt('#array-matrix-slots'),before);},
  stack:async()=>{await click('#stack-reset');for(const v of [97,98]){await fill('#stack-value',v);await click('#stack-push');}await click('#stack-pop');assert.match(await txt('#stack-visualizer'),/97/);assert.doesNotMatch(await txt('#stack-visualizer'),/98/);await click('#stack-reset');},
  queue:async()=>{await click('#queue-reset');for(const v of [97,98]){await fill('#queue-value',v);await click('#queue-enqueue');}await click('#queue-dequeue');assert.match(await txt('#queue-visualizer'),/98/);assert.doesNotMatch(await txt('#queue-visualizer'),/97/);await click('#queue-reset');},
  'linked-list':async()=>{await click('#linked-list-reset');await fill('#linked-list-value',97);await click('#linked-list-append');assert.match(await txt('#linked-list-visualizer'),/97/);await fill('#linked-list-target',97);await click('#linked-list-find');assert.match(await txt('#linked-list-status'),/97/);await click('#linked-list-reset');},
  bst:async()=>{await click('#bst-clear');for(const v of [40,20,60]){await select('#bst-operation','insert');await fill('#bst-value',v);await click('#bst-apply');await end('bst');}assert.equal(await page.locator('#bst-tree [data-value="40"]').count(),1);await select('#bst-operation','inorder');await click('#bst-apply');await end('bst');assert.match(await txt('#bst-output'),/20.*40.*60/);await select('#bst-operation','search');await fill('#bst-value',20);await click('#bst-apply');await end('bst');await select('#bst-operation','delete');await click('#bst-apply');await end('bst');assert.equal(await page.locator('#bst-tree [data-value="20"]').count(),0);},
  'hash-table':async()=>{for(const strategy of ['chaining','probing']){await select('#hash-table-strategy',strategy);await click('#hash-table-clear');for(const v of [1,8]){await select('#hash-table-operation','insert');await fill('#hash-table-key',v);await click('#hash-table-apply');await end('hash-table');}assert.equal(await page.locator('#hash-table-svg [data-key="8"]').count(),1);const bucket=await page.locator('#hash-table-svg [data-key="8"]').getAttribute('data-bucket');assert.equal(bucket,strategy==='chaining'?'1':'2');await select('#hash-table-operation','search');await fill('#hash-table-key',8);await click('#hash-table-apply');await end('hash-table');await select('#hash-table-operation','delete');await click('#hash-table-apply');await end('hash-table');assert.equal(await page.locator('#hash-table-svg [data-key="8"]').count(),0);}},
  graph:async()=>{
   await click('#graph-preset-sample');await select('#graph-operation','bfs');await click('#graph-apply');await end('graph');
   await select('#graph-operation','dfs');await click('#graph-apply');await end('graph');
   await select('#graph-representation','matrix');await vis('#graph-matrix-panel');await select('#graph-representation','list');await vis('#graph-list-panel');
   const ids=await page.locator('#graph-svg .graph-vertex').evaluateAll(x=>x.map(y=>y.dataset.id));
   assert(ids.length>=3);
   for(let i=0;i<3;i++){
    const v=page.locator('#graph-svg .graph-vertex').nth(i);await v.scrollIntoViewIfNeeded();const b=await v.locator('.graph-vertex-box').boundingBox();assert(b);
    const label=v.locator('.graph-vertex-box');const x=Number(await label.getAttribute('x')),y=Number(await label.getAttribute('y'));
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+15,b.y+b.height/2+12,{steps:4});await page.mouse.up();
    assert(Number(await label.getAttribute('x'))!==x||Number(await label.getAttribute('y'))!==y,'Graph pointer move not observed');
   }
   assert.deepEqual(await page.locator('#graph-svg .graph-vertex').evaluateAll(x=>x.map(y=>y.dataset.id)),ids);
   const v=page.locator('#graph-svg .graph-vertex').first();const x=await v.locator('.graph-vertex-box').getAttribute('x');await v.focus();await v.press('ArrowRight');assert.notEqual(await v.locator('.graph-vertex-box').getAttribute('x'),x);
  }
 };
 const gid=id=>id==='sorting'||id==='search'?'L04':id==='bst'||id==='hash-table'?'L06':id==='graph'?'L07':'L05';
 for(const [id,route] of views){
  await gate(gid(id),id+' representative operation',async()=>{await go(route,id);await ops[id]();return {url:page.url(),viewport:await rect()};});
  await gate('L08',id+' light/dark render',async()=>{await go(route,id);await page.evaluate(()=>document.fonts.ready);await shot(id+'-light');await click('#theme-toggle');await click('#theme-toggle');assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');await shot(id+'-dark');await click('#theme-toggle');});
 }
 nv('L04','Full playback/compare state assertions','Representative trace checks and animation sampled; full scheduler, counter, and semantic states not exhaustively measured.');
 nv('L05','Cross-workspace independent state','Representative operations checked; complete topology/independence sequence not measured.');
 nv('L06','Full BST/hash semantics','Representative CRUD and traversal checked; all queries, exact buckets/collision/probe states need review.');
 nv('L07','Full topology and edge-label/detour qualification','Pointer and keyboard movement sampled; all topology editing and edge geometry need review.');
 await gate('L08','Theme and reduced motion',async()=>{
  await go('/','dashboard');await click('#theme-toggle');assert.equal(await page.locator('html').getAttribute('data-theme'),'light');await click('#theme-toggle');assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');await click('#theme-toggle');assert.equal(await page.locator('html').getAttribute('data-theme'),null);
  await click('#motion-toggle');assert.equal(await page.locator('#motion-toggle').getAttribute('aria-pressed'),'true');await click('#motion-toggle');
  await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('#motion-toggle').getAttribute('aria-pressed'),'true');await page.emulateMedia({reducedMotion:'no-preference'});
 });
 nv('L08','Complete semantic/design acceptance','Images require visual review; exact semantic token, typeface and contrast inventory not fully asserted.');
 let zoomVerified=false;
 await gate('L09','Native browser page zoom',async()=>{
  await go('/','dashboard');await zoom(1);const one=await rect();assert(one.innerWidth>=1280);const z=await zoom(2);await page.waitForFunction(w=>innerWidth<w*.65,one.innerWidth);const two=await rect();
  assert(Math.abs(two.dpr/one.dpr-2)<.1,'DPR ratio');assert.equal(two.outerWidth,one.outerWidth);assert.equal(two.visualScale,1);assert(two.innerWidth<one.innerWidth*.65);assert(Math.abs(two.sidebar-72)<2,'Sidebar rail');assert(two.scroll<=two.client+1,'Horizontal document overflow');
  await vis('.narrow-viewport-notice');await click('#narrow-viewport-dismiss');assert.equal(await page.locator('.narrow-viewport-notice').isVisible(),false);assert.equal(await page.evaluate(()=>document.activeElement.id),'global-search-open');
  await shot('zoom-200-dashboard');zoomVerified=true;return {one,two,z};
 });
 if(zoomVerified){
  for(const [id,route] of views){await gate('L09',id+' at native zoom 200%',async()=>{
   await go(route,id);await zoom(2);await page.waitForFunction(()=>devicePixelRatio>=1.9);const before=await rect();assert(before.scroll<=before.client+1,'Document overflow');assert(Math.abs(before.sidebar-72)<2);
   const control=page.locator('#'+id+'-section button:visible:enabled').first();await control.focus();assert(await control.evaluate(el=>el===document.activeElement));await shot('zoom-200-'+id);await ops[id]();const after=await rect();assert(after.scroll<=after.client+1,'Post-operation overflow');return {before,after};
  });}
  await zoom(1);
 }else nv('L09','All-workspace native 200% checks','Native zoom prerequisite failed.');
 nv('L09','Complete accessibility','Complete contrast, touch/control sizes, focus visibility, keyboard-only flows and all operations at zoom 200% require review; viewport threshold comparisons not exhaustive.');
 for(const [id,route] of views){await gate('L10',id+' smoke',async()=>{await go(route,id);assert(await page.locator('#'+id+'-section button:visible:enabled').count()>0);return {section:id};});}
 await gate('L10','App console',async()=>{emit('CONSOLE',errors);assert.equal(errors.filter(e=>e.type==='pageerror'||(e.type==='error'&&e.url?.startsWith(url))||(e.type==='requestfailed'&&e.url?.startsWith(url))).length,0);});
}catch(e){nv('ENV','Browser qualification',String(e.message).slice(0,1000));}
finally{
 await ctx?.close();await new Promise(r=>server.close(r));await rm(profile,{recursive:true,force:true});
 const summary={head:pin.head,tree:pin.tree,results,screenshots,errors,verdict:'HOLD MERGE',reason:'Scoped loopback QA; direct Preview parity and full manual accessibility/design acceptance remain unverified.'};
 emit('SUMMARY',summary);
 if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,'# LAB-2 scoped browser QA\n\nHOLD MERGE. Detailed cases and image receipts in job log.\n\n'+results.map(x=>'- '+x.id+' '+x.name+': '+x.status).join('\n')+'\n');
 if(results.some(x=>x.status==='FAIL')||!results.some(x=>x.id==='L09'&&x.status==='PASS'))process.exitCode=1;
}
