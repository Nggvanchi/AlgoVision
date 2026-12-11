// QA-only entry; no app changes, no credentials, no remote Preview bypass.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, readdir, lstat, mkdtemp, rm, appendFile } from 'node:fs/promises';
import { join, resolve, relative, sep, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(await readFile(join(here, 'manifest.json'), 'utf8'));
const sha = data => createHash('sha256').update(data).digest('hex');
const blob = data => createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');
const git = (dir, ...args) => execFileSync('git', ['-C', dir, ...args], { encoding:'utf8', maxBuffer:8*1024*1024 }).trim();
const emit = (kind, value) => console.log(`R2 ${kind} ${JSON.stringify(value)}`);
const exact = (actual, expected) => assert.deepEqual([...actual].sort(), [...expected].sort());
const digestPin = value => typeof value==='string' && /^[a-f0-9]{64}$/.test(value) && !/^0+$/.test(value);
const pin = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value) && !/^0+$/.test(value);
function requirePin(m) {
  assert.equal(m.status, 'PINNED_OWNER_APPROVED_FOR_SEPARATE_QA_RUN');
  assert(pin(m.candidate.head), 'Unpinned candidate HEAD');
  assert(pin(m.candidate.tree), 'Unpinned candidate tree');
  assert.equal(m.candidate.inventory,319);
  assert.equal(m.candidate.tree,m.candidate.currentLocalTree);
  assert.equal(m.candidate.soleParent,m.baseLAB2.head);
  assert(digestPin(m.candidate.prePublishReceiptSHA256),'Missing approved receipt SHA256');
  assert(digestPin(m.approvedQAAllowlistSHA256),'Missing approved QA allowlist SHA256');
  assert.deepEqual(m.candidate.actualCounts,{M:13,A:35,D:0});
  for (const f of m.fontProvenance.files) assert(/^[a-f0-9]{64}$/.test(f.sha256 ?? ''), 'Missing exact font SHA256');
}
function verifyEvent(event, m, env) {
  requirePin(m);
  assert.equal(env.GITHUB_REPOSITORY, m.repository); assert.equal(env.GITHUB_RUN_ATTEMPT, '1');
  assert.equal(env.GITHUB_EVENT_NAME, 'push'); assert.equal(env.GITHUB_REF, 'refs/heads/'+m.branch);
  assert.equal(event.repository.full_name, m.repository); assert.equal(event.repository.private, false);
  assert.equal(event.created, true); assert.equal(event.deleted, false); assert.equal(event.before, '0'.repeat(40));
  assert.equal(event.ref, env.GITHUB_REF); assert.equal(event.after, env.GITHUB_SHA);
}
function diffEntries(root, base, head) {
  return git(root, 'diff', '--no-renames', '--name-status', base, head).split('\n').filter(Boolean).map(line=>line.split('\t'));
}
function checkDiff(entries, paths, strict = false) {
  for (const [status,path,...rest] of entries) { assert.equal(rest.length,0); assert(paths[status]?.includes(path), `Outside allowlist ${status} ${path}`); }
  if (strict) for (const status of ['M','A','D']) exact(entries.filter(x=>x[0]===status).map(x=>x[1]),paths[status]);
}
function verifyEntry(meta, data, f) {
  assert.equal(meta,`${f.mode} blob ${f.blob}`,f.path);assert.equal(data.length,f.bytes,f.path);assert.equal(blob(data),f.blob,f.path);assert.equal(sha(data),f.sha256,f.path);
}
function uniqueAdd(seen,id) { assert(!seen.has(id),`Duplicate evidence ${id}`);seen.add(id); }
function verifyPNG(bytes,w,h) {assert(bytes.length>=24);assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.subarray(12,16).toString(),'IHDR');assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);}
function treeEntries(root, head) {
  const entries = new Map();
  for (const row of git(root,'ls-tree','-r',head).split('\n')) {
    const [meta,path] = row.split('\t'); assert(path && !entries.has(path)); entries.set(path,meta);
  }
  return entries;
}
async function verifyFonts(root,m) {
  const receipts = [];
  for (const f of [...m.fontProvenance.files,...m.fontProvenance.licenses]) {
    const bytes = await readFile(join(root,f.destination));
    assert.equal(bytes.length,f.bytes, f.destination); assert.equal(blob(bytes),f.gitBlobSha1,f.destination);
    if (f.destination.endsWith('.woff2')) { assert.equal(bytes.subarray(0,4).toString(),'wOF2'); assert.equal(sha(bytes),f.sha256); }
    receipts.push({path:f.destination,bytes:bytes.length,sha256:sha(bytes),gitBlobSha1:blob(bytes)});
  }
  emit('FONT_BYTES',receipts);
}
async function preflight() {
  const root=resolve(here,'../..'), m=manifest;
  requirePin(m);
  verifyEvent(JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH,'utf8')),m,process.env);
  const head=git(root,'rev-parse','HEAD'); assert.equal(head,process.env.GITHUB_SHA);
  assert.equal(git(root,'rev-list','--parents','-n','1',head),head+' '+m.candidate.head);
  assert.equal(git(root,'rev-parse',m.candidate.head+'^{tree}'),m.candidate.tree);
  assert.equal(git(root,'rev-parse',m.baseLAB2.head+'^{tree}'),m.baseLAB2.tree);
  assert.equal(git(root,'rev-list','--parents','-n','1',m.candidate.head),m.candidate.head+' '+m.candidate.soleParent);
  const candidate=treeEntries(root,m.candidate.head), base=treeEntries(root,m.baseLAB2.head), qa=treeEntries(root,head);
  assert.equal(base.size,284); assert.equal(candidate.size,m.candidate.inventory);
  checkDiff(diffEntries(root,m.baseLAB2.head,m.candidate.head),m.productionExactPaths,true);
  for (const f of m.productionExactFiles) {
    const data=execFileSync('git',['-C',root,'show',`${m.candidate.head}:${f.path}`],{maxBuffer:8*1024*1024});
    verifyEntry(candidate.get(f.path),data,f);
  }
  checkDiff(diffEntries(root,m.candidate.head,head),m.paths,true);
  assert.equal(qa.size,candidate.size+8);
  exact(m.qaExactNonManifestFiles.map(f=>f.path),m.paths.A.filter(p=>p!=='qa/r2/manifest.json'));
  for(const f of m.qaExactNonManifestFiles) verifyEntry(qa.get(f.path),execFileSync('git',['-C',root,'show',`${head}:${f.path}`],{maxBuffer:8*1024*1024}),f);
  emit('EXTERNAL_PIN_REVIEW_REQUIRED',{receiptSHA256:m.candidate.prePublishReceiptSHA256,draftAllowlistSHA256:m.approvedQAAllowlistSHA256,scope:'External owner review binds these hashes and the final manifest; CI validates syntax and exact tree contents, not external receipt bytes.'});
  for(const [path,meta] of candidate) assert.equal(qa.get(path),meta,`QA changed ${path}`);
  for(const [path,meta] of base) {
    assert(candidate.has(path),`Deleted ${path}`);
    if (!m.productionPaths.M.includes(path)) assert.equal(candidate.get(path),meta,`Protected ${path}`);
    assert.equal(candidate.get(path).split(' ')[0],meta.split(' ')[0],`Mode changed ${path}`);
  }
  git(root,'diff','--check',m.baseLAB2.head,head);
  assert.deepEqual(JSON.parse(await readFile(join(root,'vercel.json'),'utf8')),{git:{deploymentEnabled:{[m.branch]:false}}});
  await verifyFonts(root,m);
  await appendFile(process.env.GITHUB_OUTPUT,`candidate=${m.candidate.head}\n`);
  emit('CASE',{id:'R01',status:'PASS',scope:'exact local checkout, ancestry, allowlists, font bytes',candidate:m.candidate.head,tree:m.candidate.tree,inventory:candidate.size,qaHead:head,qaInventory:qa.size});
}
async function checkout(root) {
  requirePin(manifest);
  assert.equal(git(root,'rev-parse','HEAD'),manifest.candidate.head);
  assert.equal(git(root,'rev-parse','HEAD^{tree}'),manifest.candidate.tree);
  assert.equal(treeEntries(root,'HEAD').size,manifest.candidate.inventory);
  assert.equal(git(root,'status','--porcelain','--untracked-files=no'),'');
  await verifyFonts(root,manifest);
}
async function distInventory(root) {
  const entries=[]; const totals={JS:0,CSS:0,WOFF2:0}; const counts={JS:0,CSS:0,WOFF2:0};
  async function visit(dir) {
    assert((await lstat(dir)).isDirectory());
    for(const n of (await readdir(dir)).sort()) {
      const path=join(dir,n),st=await lstat(path); assert(!st.isSymbolicLink());
      if(st.isDirectory()) { await visit(path); continue; }
      assert(st.isFile()); const data=await readFile(path); const ext=extname(path).toLowerCase();
      const kind=['.js','.mjs','.cjs'].includes(ext)?'JS':ext==='.css'?'CSS':ext==='.woff2'?'WOFF2':null;
      if(kind) { totals[kind]+=data.length; counts[kind]++; }
      entries.push({path:relative(root,path).split(sep).join('/'),bytes:data.length,sha256:sha(data)});
    }
  }
  await visit(root); assert(entries.some(e=>e.path==='index.html'));
  return {entries,totals,counts};
}
function budgetIssues(inv,m=manifest) {
  const issues=[];
  for(const k of Object.keys(inv.totals)) {
    if(!(inv.counts[k]>0)) issues.push(`Missing ${k}`);
    if(!(inv.totals[k]<=m.budgets[k])) issues.push(`${k} raw budget exceeded: ${inv.totals[k]}`);
  }
  return issues;
}
function budgets(inv,m=manifest) { const issues=budgetIssues(inv,m); assert.equal(issues.length,0,issues.join('; ')); }
async function distCommand(command,root) {
  requirePin(manifest); const inv=await distInventory(root);
  emit('DIST_DIAGNOSTIC',{command,...inv,limits:manifest.budgets,issues:budgetIssues(inv)});
  budgets(inv);
  const record=join(process.env.RUNNER_TEMP,'algovision-r2-dist-first.json');
  if(command==='dist-record') await writeFile(record,JSON.stringify(inv),{flag:'wx'});
  else assert.deepEqual(inv,JSON.parse(await readFile(record,'utf8')),'Builds differ');
  emit('DIST',{command,...inv});
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};
async function serve(root,inventory) {
  const allowed=new Map(inventory.entries.map(e=>['/'+e.path,e]));
  const server=createServer(async(req,res)=>{
    try {
      const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname); const key=path==='/'?'/index.html':path;
      if(req.method!=='GET'||!allowed.has(key)) {res.writeHead(404);res.end();return;}
      const file=join(root,allowed.get(key).path),data=await readFile(file);
      res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Content-Length':data.length,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(data);
    }catch{res.writeHead(500);res.end();}
  });
  await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)});
  return {server,url:`http://127.0.0.1:${server.address().port}`};
}
async function parity(url,inv) {
  for(const e of inv.entries) {
    const response=await fetch(url+'/'+e.path.split('/').map(encodeURIComponent).join('/'),{redirect:'error'}); assert.equal(response.status,200,e.path);
    const data=Buffer.from(await response.arrayBuffer());assert.equal(data.length,e.bytes,e.path);assert.equal(sha(data),e.sha256,e.path);
  }
}
async function browser(root) {
  requirePin(manifest); await checkout(root);
  const inv=await distInventory(join(root,'dist'));budgets(inv);
  assert.deepEqual(inv,JSON.parse(await readFile(join(process.env.RUNNER_TEMP,'algovision-r2-dist-first.json'),'utf8')));
  const fixtureBytes=await readFile(join(root,'tests/fixtures/r2-reference.json'));assert.equal(sha(fixtureBytes),manifest.referenceFixtureSHA256);
  const fixture=JSON.parse(fixtureBytes);
  assert.equal(fixture.sourceSha256,'31589eb6799ebb798bb9b823d23c8892a2536f7aeac05ef53ba7a6f0b26d8a8c');
  assert.equal(fixture.topics.length,17);assert.equal(fixture.topics.reduce((n,t)=>n+t.stepCount,0),240);
  const {chromium}=await import('playwright-core');
  const {server,url}=await serve(join(root,'dist'),inv);const profile=await mkdtemp(join(tmpdir(),'r2-desktop-'));
  const results=[],errors=[];let ctx;let totalImages=0, imageBytes=0;const seenFrames=new Set(),seenImages=new Set(),seenOps=new Set(),sourceResults=new Map();
  const op=(id,detail)=>{assert(manifest.operationMatrix.some(o=>o.OP===id));uniqueAdd(seenOps,id);emit('OP_RECEIPT',{id,status:'PASS',scope:'specific runtime assertion',detail});};
  const record=(id,name,status,detail={})=>{const item={id,name,status,...detail};results.push(item);emit('CASE',item);};
  const gate=async(id,name,fn)=>{try{const detail=await fn();record(id,name,'PASS',{scope:detail??null});return true;}catch(e){record(id,name,'FAIL',{error:String(e.message).slice(0,1200),stack:String(e.stack).split('\n').slice(0,6).join('\n').slice(0,1800)});return false;}};
  const nv=(id,name,reason)=>record(id,name,'NOT_VERIFIED',{reason});
  try {
    await parity(url,inv); record('R10','All dist files vs loopback','PASS',{files:inv.entries.length,totals:inv.totals});
    ctx=await chromium.launchPersistentContext(profile,{headless:false,channel:'chromium',chromiumSandbox:true,viewport:null,colorScheme:'light',reducedMotion:'no-preference',args:['--window-size=1460,940','--disable-extensions-except='+join(here,'zoom-extension'),'--load-extension='+join(here,'zoom-extension')]});
    const page=ctx.pages()[0]??await ctx.newPage();page.setDefaultTimeout(3500);page.setDefaultNavigationTimeout(10000);
    page.on('pageerror',e=>errors.push({type:'pageerror',message:e.message}));
    page.on('console',e=>{if(['error','warning'].includes(e.type()))errors.push({type:e.type(),message:e.text(),url:e.location().url});});
    await ctx.route('**/*',async route=>{const target=new URL(route.request().url());if(['http:','https:'].includes(target.protocol)&&target.origin!==url){errors.push({type:'unexpected-external-request',url:target.origin});await route.abort();}else await route.continue();});
    page.on('requestfailed',r=>errors.push({type:'requestfailed',url:r.url(),message:r.failure()?.errorText}));
    page.on('response',r=>{if(r.status()>=400)errors.push({type:'http',url:r.url(),status:r.status()});});
    const loc=s=>page.locator(s), click=s=>loc(s).click(), text=async s=>(await loc(s).textContent()).trim(), vis=s=>loc(s).waitFor({state:'visible'});
    const attr=(s,a)=>loc(s).getAttribute(a), fill=(s,v)=>loc(s).fill(String(v)), select=(s,v)=>loc(s).selectOption(v), values=async s=>(await loc(s).allTextContents()).map(Number);
    const metrics=()=>page.evaluate(()=>({innerWidth,innerHeight,outerWidth,outerHeight,dpr:devicePixelRatio,visualScale:visualViewport.scale,screenWidth:screen.width,screenHeight:screen.height,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth}));
    const cdp=await ctx.newCDPSession(page),{windowId}=await cdp.send('Browser.getWindowForTarget');
    const windowTo=async(w,h)=>{
      await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal'}});
      for(let i=0;i<5;i++) {
        const m=await metrics();if(m.innerWidth===w&&m.innerHeight===h)return m;
        await cdp.send('Browser.setWindowBounds',{windowId,bounds:{left:0,top:0,width:m.outerWidth+w-m.innerWidth,height:m.outerHeight+h-m.innerHeight}});
        try{await page.waitForFunction(({w,h})=>innerWidth===w&&innerHeight===h,{w,h},{timeout:1000});}catch(e){if(i===4)throw e;}
      }
      const m=await metrics();assert.equal(m.innerWidth,w);assert.equal(m.innerHeight,h);return m;
    };
    const worker=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker',{timeout:10000});
    const zoom=async factor=>{const actual=await worker.evaluate(async({url,factor})=>{const tabs=await chrome.tabs.query({});const tab=tabs.find(t=>t.url?.startsWith(url+'/'));if(!tab?.id)throw Error('Missing loopback tab');await chrome.tabs.setZoomSettings(tab.id,{mode:'automatic',scope:'per-tab'});await chrome.tabs.setZoom(tab.id,factor);return chrome.tabs.getZoom(tab.id);},{url,factor});assert.equal(actual,factor);return actual;};
    const open=async t=>{const target=url+'/#'+t.route;if(page.url()===target&&await loc('.r2-host').isHidden())await page.reload();else await page.goto(target);await vis('.r2-host:not([hidden]) .r2-title');await page.waitForFunction(n=>document.querySelector('.r2-title')?.textContent===n,t.name,{timeout:3500});};
    const current=()=>loc('.r2-slider').inputValue();
    const goStep=async i=>{await loc('.r2-slider').focus();await page.keyboard.press('Home');for(let j=0;j<i;j++)await page.keyboard.press('ArrowRight');assert.equal(Number(await current()),i);};
    const verifyStep=async(t,i)=>{assert.equal(await text('.r2-step-count'),`Bước ${i+1} / ${t.stepCount}`);assert.equal(Number(await current()),i);assert.equal(await attr('.r2-slider','max'),String(t.stepCount-1));const active=loc('.r2-code-line[aria-current="step"]');assert.equal(await active.count(),t.lines[i]===null?0:1);if(t.lines[i]!==null)assert.equal(await active.getAttribute('data-line'),String(t.lines[i]));const expected=manifest.correctedFrameOracle.frames[t.id][i];const exception=manifest.referenceNarrationExceptions.find(x=>x.id===`${t.id}:${i}`);if(exception){assert.equal(exception.reference,t.messages[i]);assert.equal(exception.historical,expected.message);}else assert.equal(expected.message,t.messages[i]);assert.equal(await text('.r2-narration'),expected.message);assert.equal(await loc('.r2-scene svg[role="img"]').count(),1);const data=await loc('.r2-scene svg').evaluate(svg=>[Number(svg.getAttribute('width')),Number(svg.getAttribute('height')),[...svg.children].map((el,i)=>[el.localName,[...el.attributes].filter(a=>!(a.name==='width'&&svg.children[i+1]?.hasAttribute('data-status-chip'))).map(a=>[a.name,a.value]).sort(([a],[b])=>a<b?-1:a>b?1:0),el.textContent])]);assert.equal(sha(JSON.stringify(data)),expected.hash,`${t.id}:${i} scene regression`);const id=`${t.id}:${i}`, n=v=>Math.round(Number(v)*10000)/10000;const projection=data[2].map(([tag,attrs,label])=>{const a=Object.fromEntries(attrs);return tag==='rect'?[tag,n(a.x),n(a.y),a.fill==='#EEE8FC'&&Number(a.x)===39&&Number(a.height)===29?null:n(a.width),n(a.height),a.fill,a.stroke??'none',n(a['stroke-width']??1)]:tag==='circle'?[tag,n(a.cx),n(a.cy),n(a.r),a.fill,a.stroke,n(a['stroke-width'])]:tag==='line'?[tag,n(a.x1),n(a.y1),n(a.x2),n(a.y2),a.stroke,n(a['stroke-width'])]:[tag,n(a.x),n(a.y),n(a['font-size']),label,a.fill,a['text-anchor']];}).map(row=>JSON.stringify(row)).sort();const sourceHash=sha(JSON.stringify(projection)).slice(0,32);assert(manifest.sourceDesignOracle.frames[id]);if(sourceResults.has(id))assert.equal(sourceResults.get(id).actual,sourceHash,`Source projection changed on revisit ${id}`);else {const result={id,expected:manifest.sourceDesignOracle.frames[id],actual:sourceHash,match:sourceHash===manifest.sourceDesignOracle.frames[id]};sourceResults.set(id,result);emit('SOURCE_FRAME',result);}};
    const pick=async label=>{await click('.r2-topic-picker summary');await loc('.r2-topic-menu').getByRole('button',{name:label,exact:true}).click();};
    const capture=async(t,tab)=>{await page.evaluate(()=>document.fonts.ready);const size=await metrics();assert.equal(size.innerWidth,1440);assert.equal(size.innerHeight,844);assert.equal(size.dpr,1);assert.equal(size.visualScale,1);await page.evaluate(()=>scrollTo(0,0));const bounds=await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.r2-topbar,.r2-title,.r2-tabs-bar,.r2-simulation,.r2-code-panel,.r2-narration,.r2-playback,.r2-definition,.r2-example,.r2-complexity')].filter(el=>el.getClientRects().length).map(el=>{const r=el.getBoundingClientRect();return [el.className,{x:r.x,y:r.y,width:r.width,height:r.height}];})));const bytes=await page.screenshot({type:'png',animations:'allow'});assert(imageBytes+bytes.length<=10*1024*1024,'Image log byte cap');imageBytes+=bytes.length;totalImages++;const name=`${String(t.pdfPages[tab==='run'?0:1]).padStart(2,'0')}-${t.id}-${tab}.png`;const expected=manifest.screenMatrix.find(x=>x.name===name);assert(expected);assert.equal(expected.referenceStep,t.referenceStep);assert.equal(new URL(page.url()).hash,'#'+expected.route);assert.equal(await attr(`#r2-${tab}-tab`,'aria-selected'),'true');verifyPNG(bytes,1440,844);uniqueAdd(seenImages,name);const b64=bytes.toString('base64'),chunks=b64.match(/.{1,48000}/g);emit('IMAGE_RECEIPT',{name,bytes:bytes.length,sha256:sha(bytes),chunks:chunks.length,metrics:size,bounds,referenceStep:t.referenceStep});for(let i=0;i<chunks.length;i++)emit('IMAGE_CHUNK',{name,index:i,data:chunks[i]});};
    await open(fixture.topics[0]);emit('ENV',{browser:await page.evaluate(()=>navigator.userAgent),metrics:await metrics(),headless:false,sandboxConfigured:true});
    nv('R01','Independent process token evidence','Sandbox enabled in configuration; Windows token not independently inspected.');
    const wide=await gate('R09','Real 1440x844 viewport at native 100%',async()=>{await zoom(1);const m=await windowTo(1440,844);assert.equal(m.dpr,1);assert.equal(m.visualScale,1);return m;});
    const fontOK=await gate('R03','Actual loaded self-hosted font faces and R2 colors',async()=>{
      const data=await page.evaluate(async()=>{await document.fonts.ready;const text='Tiếng Việt Ắ ộ Đ ư';await Promise.all([document.fonts.load('700 16px Inter',text),document.fonts.load('400 15px "Noto Sans Mono"',text)]);return {faces:[...document.fonts].map(f=>({family:f.family.replaceAll('"',''),status:f.status,range:f.unicodeRange})),title:getComputedStyle(document.querySelector('.r2-title')).fontFamily,code:getComputedStyle(document.querySelector('.r2-code-lines')).fontFamily,bg:getComputedStyle(document.querySelector('.r2-shell')).backgroundColor,codeBg:getComputedStyle(document.querySelector('.r2-code-panel')).backgroundColor};});
      for(const name of ['Inter','Noto Sans Mono'])assert(data.faces.some(f=>f.family===name&&f.status==='loaded'&&/1EA0/i.test(f.range)),`Vietnamese font face not loaded: ${name}`);
      assert.match(data.title,/^Inter/);assert.match(data.code,/^['"]?Noto Sans Mono/);assert.equal(data.bg,'rgb(250, 249, 246)');assert.equal(data.codeBg,'rgb(25, 27, 51)');return data;
    });
    nv('R03','Glyph fallback and full token review','Loaded font face is not proof of every glyph, weight or computed color.');
    for(const t of fixture.topics) {
      await gate('R04',t.id+' all runtime step indices and active lines',async()=>{
        await open(t);await click('#r2-run-tab');await click('.r2-reset');
        for(let i=0;i<t.stepCount;i++){await verifyStep(t,i);const id=`${t.id}:${i}`;uniqueAdd(seenFrames,id);if(i<t.stepCount-1)await click('.r2-next');}
        assert.equal(await loc('.r2-next').isEnabled(),false);await click('.r2-prev');await verifyStep(t,t.stepCount-2);await goStep(t.referenceStep);await verifyStep(t,t.referenceStep);
        const prior=await current();await click('#r2-know-tab');assert.equal(await attr('#r2-know-tab','aria-selected'),'true');assert.equal(await loc('#r2-run-panel').isVisible(),false);await loc('.r2-example button').click();assert.equal(await current(),prior);
        return {steps:t.stepCount,referenceStep:t.referenceStep};
      });
      if(wide&&fontOK) for(const tab of ['run','know'])await gate('R07',t.id+' '+tab+' PNG capture',async()=>{await open(t);await click('#r2-run-tab');await goStep(t.referenceStep);await verifyStep(t,t.referenceStep);if(tab==='know')await click('#r2-know-tab');await capture(t,tab);return 'capture only, visual verdict remains NV';});
      else nv('R07',t.id+' screenshot pair','Exact viewport or font prerequisite failed.');
    }
    await gate('R04','Exact 240 unique runtime frame receipts',async()=>{exact(seenFrames,Object.entries(manifest.historicalFrameOracle.frames).flatMap(([id,frames])=>frames.map((_,i)=>`${id}:${i}`)));return {count:seenFrames.size,scope:'corrected renderer regression + reference line mapping; historical evidence retained'};});
    await gate('R04','Independent HTML simulation projection, 240 frames',async()=>{exact(sourceResults.keys(),Object.keys(manifest.sourceDesignOracle.frames));const mismatches=[...sourceResults.values()].filter(x=>!x.match);emit('SOURCE_COMPARISON',{match:sourceResults.size-mismatches.length,mismatches});assert.equal(mismatches.length,0,'Independent HTML projection differs; review before acceptance');return {count:sourceResults.size};});
    nv('R04','Independent academic truth beyond reference HTML','The design projection is source-derived; correctness of the reference itself and full pixel fidelity are separate.');
    await gate('R07','Exact unique screenshot inventory',async()=>{exact(seenImages,manifest.screenMatrix.map(x=>x.name));return {count:seenImages.size};});
    nv('R07','34-screen visual acceptance','Offline PDF/HTML pixel comparison, SSIM and manual review are separate; screenshot capture is not acceptance.');
    await gate('R02','Topic picker, history, dashboard, library and palette',async()=>{
      await open(fixture.topics[0]);await pick('Bubble Sort');await page.waitForFunction(()=>location.hash==='#/algorithms/bubble-sort');await vis('.r2-title');assert.equal(await text('.r2-title'),'Bubble Sort');await page.goBack();await page.waitForFunction(()=>location.hash==='#/structures/array');await page.waitForFunction(()=>document.querySelector('.r2-title')?.textContent==='Array (Legacy)');await page.goForward();await page.waitForFunction(()=>document.querySelector('.r2-title')?.textContent==='Bubble Sort');
      await page.reload();await vis('.r2-title');assert.equal(await text('.r2-title'),'Bubble Sort');await pick('Tìm chủ đề');await vis('#global-search');await page.keyboard.press('Escape');assert.equal(await loc('#global-search').isVisible(),false);
      await pick('Tổng quan');await vis('#dashboard-section');await click('[data-page="structures"]');await vis('#structure-library');assert.equal(await loc('[data-structure-target]:visible').count(),10);await click('[data-library-tab="algorithms"]');await vis('#algorithm-panel');assert.equal(new URL(page.url()).hash,'#/algorithms');assert.equal(await loc('#algorithm-panel .algorithm-card:visible').count(),7);await page.goto(url+'/#/invalid-r2-qa');await vis('#dashboard-section');assert.equal(new URL(page.url()).hash,'#/');
    });
    const custom=async id=>{const t=fixture.topics.find(x=>x.id===id);await open(t);await pick('Thao tác tùy chỉnh');await vis('.app-layout');};
    await gate('R05','Array custom append/remove and sample independence',async()=>{await custom('array');await click('#array-reset');const read=()=>values('#array-visualizer .array-cell-value');assert.deepEqual(await read(),[10,20,30,40,50]);await fill('#array-value',97);await click('#array-append');assert.deepEqual(await read(),[10,20,30,40,50,97]);op('OP-01',{values:await read()});await fill('#array-remove-index',1);await click('#array-remove');const state=await read();assert.deepEqual(state,[10,30,40,50,97]);op('OP-03',{values:state});await click('.r2-return-sample');await vis('.r2-host:not([hidden]) .r2-title');await pick('Thao tác tùy chỉnh');assert.deepEqual(await read(),state);await click('#array-reset');await fill('#array-value',97);await fill('#array-index',1);await click('#array-insert');assert.deepEqual(await read(),[10,97,20,30,40,50]);op('OP-02',{values:await read()});await click('#array-reset');await fill('#array-target',30);await click('#array-find');assert.equal(await text('#array-status'),'Tìm thấy 30 tại index 2.');await fill('#array-target',99);await click('#array-find');assert.equal(await text('#array-status'),'Không tìm thấy giá trị 99.');assert.deepEqual(await read(),[10,20,30,40,50]);op('OP-04',{values:await read(),missing:99});});
    await gate('R05','Queue FIFO',async()=>{await custom('queue');await click('#queue-reset');const read=()=>values('#queue-visualizer .queue-cell-value');assert.deepEqual(await read(),[10,20,30]);await fill('#queue-value',97);await click('#queue-enqueue');assert.deepEqual(await read(),[10,20,30,97]);op('OP-08',{values:await read()});await click('#queue-dequeue');assert.deepEqual(await read(),[20,30,97]);op('OP-09',{values:await read()});await click('#queue-front');assert.match(await text('#queue-status'),/20/);assert.deepEqual(await read(),[20,30,97]);op('OP-10',{result:await text('#queue-status')});});
    await gate('R05','Static array, dynamic array and matrix',async()=>{await custom('static-array');await click('#array-static-form [type=reset]');await fill('#array-static-index',0);await fill('#array-static-value',91);await click('#array-static-form [value=update]');await click('#array-static-form [value=access]');assert.match(await text('#array-static-status'),/91/);assert.equal(await text('#array-static-size'),'5');await custom('dynamic-array');await click('#array-dynamic-reset');for(const n of [92,93,94]){await fill('#array-dynamic-value',n);await click('#array-dynamic-form [type=submit]');}assert.equal(await text('#array-dynamic-size'),'3');assert.equal(await text('#array-dynamic-capacity'),'4');assert.equal(await text('#array-dynamic-copies'),'2');await custom('matrix');await click('#array-matrix-form [type=reset]');await fill('#array-matrix-row',0);await fill('#array-matrix-column',1);await fill('#array-matrix-value',95);await click('#array-matrix-form [value=update]');await click('#array-matrix-form [value=access]');assert.match(await text('#array-matrix-status'),/95/);});
    const finish=async prefix=>{const slider=loc('#'+prefix+'-step-slider');assert(await slider.isEnabled());await slider.focus();await page.keyboard.press('End');assert.equal(await slider.inputValue(),await slider.getAttribute('max'));};
    await gate('R05','Stack and linked-list direct operations',async()=>{
      await custom('stack');await click('#stack-reset');const stack=()=>values('#stack-visualizer .stack-cell-value');assert.deepEqual(await stack(),[10,20,30]);await fill('#stack-value',97);await click('#stack-push');assert.deepEqual(await stack(),[10,20,30,97]);op('OP-05',{values:await stack()});await click('#stack-peek');assert.match(await text('#stack-status'),/97/);assert.deepEqual(await stack(),[10,20,30,97]);op('OP-07',{result:await text('#stack-status')});await click('#stack-pop');assert.deepEqual(await stack(),[10,20,30]);op('OP-06',{values:await stack()});
      await custom('linked-list');await click('#linked-list-reset');const list=()=>values('#linked-list-visualizer .linked-list-node-value');assert.deepEqual(await list(),[10,20,30]);await fill('#linked-list-value',97);await click('#linked-list-append');assert.deepEqual(await list(),[10,20,30,97]);op('OP-11',{values:await list()});await fill('#linked-list-value',98);await click('#linked-list-prepend');assert.deepEqual(await list(),[98,10,20,30,97]);op('OP-12',{values:await list()});await fill('#linked-list-value',99);await fill('#linked-list-index',1);await click('#linked-list-insert');assert.deepEqual(await list(),[98,99,10,20,30,97]);op('OP-13',{values:await list()});await fill('#linked-list-target',99);await click('#linked-list-find');assert.equal(await text('#linked-list-visualizer .is-highlighted .linked-list-node-value'),'99');op('OP-15',{found:99});await fill('#linked-list-index',1);await click('#linked-list-remove');assert.deepEqual(await list(),[98,10,20,30,97]);assert.equal(await loc('#linked-list-visualizer .linked-list-node-next').last().textContent(),'next: NULL');op('OP-14',{values:await list()});
    });
    await gate('R05','BST CRUD, traversal and queries',async()=>{
      await custom('bst');await click('#bst-clear');const apply=async(op,v)=>{await select('#bst-operation',op);if(v!==undefined)await fill('#bst-value',v);await click('#bst-apply');await finish('bst');};
      for(const v of [40,20,60])await apply('insert',v);await apply('inorder');assert.equal(await text('#bst-output'),'20, 40, 60');op('OP-21',{inorder:await text('#bst-output')});
      for(const [opName,expected] of [['inorder','20, 40, 60'],['preorder','40, 20, 60'],['postorder','20, 60, 40']]){await apply(opName);assert.equal(await text('#bst-output'),expected);op(({inorder:'OP-24',preorder:'OP-25',postorder:'OP-26'})[opName],{result:expected});}
      for(const [opName,expected] of [['min','20'],['max','60'],['height','1']]){await apply(opName);assert.equal(await text('#bst-result'),expected);op(({min:'OP-27',max:'OP-28',height:'OP-29'})[opName],{result:expected});}
      await apply('search',20);assert.equal(await text('#bst-result'),'Tìm thấy 20');op('OP-22',{found:20});await apply('delete',20);await apply('search',20);assert.equal(await text('#bst-result'),'Không tìm thấy 20');op('OP-23',{missingAfterDelete:20});
    });
    await gate('R05','Hash collision, new-key search and delete in both strategies',async()=>{
      await custom('hash-table');const apply=async(op,key)=>{await select('#hash-table-operation',op);await fill('#hash-table-key',key);await click('#hash-table-apply');await finish('hash-table');};
      for(const [strategy,bucket] of [['chaining',1],['probing',2]]){await select('#hash-table-strategy',strategy);await select('#hash-table-capacity','7');await click('#hash-table-clear');await apply('insert',1);await apply('insert',8);assert.equal(await text('#hash-table-result'),'Đã chèn 8 vào ô '+bucket);await apply('search',8);assert.equal(await text('#hash-table-result'),'Tìm thấy 8 ở ô '+bucket);await apply('delete',8);assert.equal(await text('#hash-table-result'),'Đã xóa 8');await apply('search',8);assert.equal(await text('#hash-table-result'),'Không tìm thấy 8');}for(const id of ['OP-30','OP-31','OP-32'])op(id,{strategies:['chaining','probing'],key:8});
    });
    await gate('R05','Graph directed/undirected CRUD and unit labels',async()=>{
      await custom('graph');await select('#graph-operation','has-edge');
      for(const kind of ['undirected','directed']){await select('#graph-kind',kind);await click('#graph-clear');for(let i=0;i<3;i++)await click('#graph-add-vertex');const ids=await loc('#graph-svg .graph-vertex').evaluateAll(nodes=>nodes.map(x=>x.dataset.id));assert.equal(ids.length,3);await select('#graph-source',ids[0]);await select('#graph-target',ids[2]);await click('#graph-add-edge');const edge=loc('#graph-svg .graph-edge');assert.equal(await edge.count(),1);assert.equal(Boolean(await edge.getAttribute('marker-end')),kind==='directed');assert.deepEqual(await loc('#graph-svg .graph-weight').allTextContents(),['1']);await select('#graph-representation','matrix');await vis('#graph-matrix-panel');const cell=(a,b)=>loc('#graph-adjacency-matrix [data-row="'+a+'"][data-col="'+b+'"]');assert.equal(await cell(ids[0],ids[2]).getAttribute('data-value'),'1');assert.equal(await cell(ids[2],ids[0]).getAttribute('data-value'),kind==='directed'?'0':'1');await select('#graph-representation','list');await vis('#graph-list-panel');await click('#graph-remove-edge');assert.equal(await edge.count(),0);await click('#graph-remove-vertex');assert.equal(await loc('#graph-svg .graph-vertex').count(),2);}for(const id of ['OP-33','OP-34','OP-35','OP-36'])op(id,{kinds:['directed','undirected']});
    });
    await gate('R05','Sorting final values and searching found/missing plus compare',async()=>{
      for(const name of ['bubble-sort','selection-sort','insertion-sort']){await custom(name);await click('#start-button');const before=await values('#array-bars .bar-value');assert(before.length>1);await finish('sort');assert.deepEqual(await values('#array-bars .bar-value'),[...before].sort((a,b)=>a-b));op(({ 'bubble-sort':'OP-16','selection-sort':'OP-17','insertion-sort':'OP-18'})[name],{before,after:await values('#array-bars .bar-value')});}
      for(const name of ['linear-search','binary-search']){
        if(name==='linear-search')await custom(name);
        else {
          // Search algorithm changes stay in custom mode.
          await select('#search-algorithm','binary');
          assert.equal(new URL(page.url()).hash,'#/algorithms/binary-search');
          await vis('.app-layout');
        }
        await click('#search-new-array');const a=await values('#search-array .search-cell');assert(a.length>1);const target=a.at(-1);await fill('#search-target',target);await click('#search-next');await finish('search');const found=await text('#search-result');assert.match(found,/^Tìm thấy tại vị trí \d+\.$/);const index=Number(found.match(/\d+/)[0])-1;assert.equal(a[index],target);await click('#search-reset');await fill('#search-target',101);await click('#search-next');await finish('search');assert.equal(await text('#search-result'),'Không tìm thấy giá trị.');await fill('#search-target',target);await click('#search-compare');await vis('#search-comparison');assert(Number(await text('#linear-comparisons'))>0);assert(Number(await text('#binary-comparisons'))>0);op(name==='linear-search'?'OP-19':'OP-20',{target,missing:101});}
    });
    await gate('R05','Graph query and traversal results (OP-37–40)',async()=>{
      await custom('graph');
      for(const kind of ['undirected','directed']) {
        await select('#graph-kind',kind);await click('#graph-clear');for(let i=0;i<3;i++)await click('#graph-add-vertex');
        const ids=await loc('#graph-svg .graph-vertex').evaluateAll(nodes=>nodes.map(x=>x.dataset.id));assert.equal(ids.length,3);
        await select('#graph-operation','has-edge');await select('#graph-source',ids[0]);
        for(const id of ids.slice(1)){await select('#graph-target',id);await click('#graph-add-edge');}
        for(const repr of ['list','matrix']) {
          await select('#graph-representation',repr);
          const query=async(operation,source,target)=>{await select('#graph-operation',operation);await select('#graph-source',source);if(target)await select('#graph-target',target);await click('#graph-apply');await finish('graph');return await text('#graph-result');};
          assert.match(await query('has-edge',ids[0],ids[2]),/^Có cạnh/);assert.match(await query('has-edge',ids[1],ids[2]),/^Không có cạnh/);
          assert.equal(await query('neighbors',ids[0]),kind==='directed'?'deg ra(A) = 2: B, C':'deg(A) = 2: B, C');
          assert.equal(await query('bfs',ids[0]),'Tới được 3/3 đỉnh: A, B, C');
          const rows=async selector=>loc(selector).evaluateAll(rs=>rs.map(r=>[...r.cells].map(c=>c.textContent)));
          assert.deepEqual(await rows('#graph-bfs-table tbody tr'),[['A','0','—'],['B','1','A'],['C','1','A']]);
          assert.equal(await query('dfs',ids[0]),'Tới được 3/3 đỉnh: A, B, C');
          assert.deepEqual((await rows('#graph-dfs-table tbody tr')).map(row=>row.slice(0,4)),[['A','1','6','—'],['B','2','3','A'],['C','4','5','A']]);
        }
      }
      for(const id of ['OP-37','OP-38','OP-39','OP-40'])op(id,{kinds:['directed','undirected'],representations:['list','matrix']});
    });
    await gate('R05','Exact 40 OP receipt inventory',async()=>{exact(seenOps,manifest.operationMatrix.map(o=>o.OP));return {count:seenOps.size};});
    nv('R05','Additional boundary, graph drag and all variant acceptance','Core 40 OP receipts are scoped; full matrix of boundary cases and drag remains separate.');
    await gate('R06','Playback, speed, knowledge pause and keyboard focus',async()=>{const t=fixture.topics.find(t=>t.id==='bubble-sort');await open(t);await click('#r2-run-tab');await click('.r2-reset');await click('.r2-topic-picker summary');await select('.r2-speed','0.5');await page.keyboard.press('Escape');await click('.r2-play');await page.waitForFunction(()=>Number(document.querySelector('.r2-slider').value)>0,null,{timeout:3500});await click('#r2-know-tab');const paused=await current();await page.waitForTimeout(1600);assert.equal(await current(),paused);await loc('.r2-example button').click();assert.equal(await current(),paused);assert.equal(await text('.r2-play'),'Phát');await click('.r2-reset');await click('.r2-next');await click('.r2-prev');assert.equal(await current(),'0');await loc('#r2-run-tab').focus();await page.keyboard.press('End');assert.equal(await attr('#r2-know-tab','aria-selected'),'true');await page.keyboard.press('Home');assert.equal(await attr('#r2-run-tab','aria-selected'),'true');});
    nv('R06','Complete timer/listener and hidden document lifecycle','Runtime observed tab pause; scheduler regression covers more; actual hidden-tab timing and listener counts not independently qualified.');
    await gate('R08','Light/dark/system and reduced motion preferences',async()=>{await open(fixture.topics[0]);const bg=()=>page.evaluate(()=>getComputedStyle(document.querySelector('.r2-shell')).backgroundColor);await page.emulateMedia({colorScheme:'light',reducedMotion:'no-preference'});assert.equal(await bg(),'rgb(250, 249, 246)');await pick('Giao diện Sáng / Tối / Hệ thống');await page.waitForFunction(()=>document.documentElement.getAttribute('data-theme')==='light');await pick('Giao diện Sáng / Tối / Hệ thống');await page.waitForFunction(()=>document.documentElement.getAttribute('data-theme')==='dark');assert.equal(await bg(),'rgb(17, 24, 39)');await pick('Giao diện Sáng / Tối / Hệ thống');await page.waitForFunction(()=>!document.documentElement.hasAttribute('data-theme'));await page.emulateMedia({colorScheme:'dark'});await page.waitForFunction(()=>getComputedStyle(document.querySelector('.r2-shell')).backgroundColor==='rgb(17, 24, 39)');await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});await page.waitForFunction(()=>document.querySelector('#motion-toggle')?.getAttribute('aria-pressed')==='true');await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>document.querySelector('#motion-toggle')?.getAttribute('aria-pressed')==='false');});
    await gate('R08','Live custom swap with normal and reduced motion',async()=>{
      await custom('bubble-sort');
      for(const mode of ['no-preference','reduce']){
        await page.emulateMedia({reducedMotion:mode});await page.waitForFunction(m=>matchMedia('(prefers-reduced-motion: reduce)').matches===(m==='reduce'),mode);
        await click('#start-button');for(let n=0;n<3;n++){const a=await values('#array-bars .bar-value');if(a.some((v,i)=>i>0&&a[i-1]>v))break;await click('#start-button');}
        const a=await values('#array-bars .bar-value');assert(a.some((v,i)=>i>0&&a[i-1]>v),'Unsorted sample unavailable');
        let swapped=false;
        for(let n=0;n<100&&await loc('#step-sort').isEnabled();n++){
          const before=await values('#array-bars .bar-value');await click('#step-sort');const after=await values('#array-bars .bar-value');
          if(JSON.stringify(before)===JSON.stringify(after))continue;
          const animated=await loc('#array-bars').evaluate(el=>el.getAnimations({subtree:true}).some(animation=>animation.effect?.getKeyframes().some(k=>typeof k.transform==='string'&&k.transform.includes('translateX'))));
          assert.equal(animated,mode==='no-preference');swapped=true;break;
        }
        assert(swapped,'No real swap frame exercised');
      }
      await page.emulateMedia({reducedMotion:'no-preference'});
    });
    nv('R08','Complete reduced-motion animation inventory','Only a representative custom Bubble Sort swap is targeted.');
    if(wide) {
      const native=await gate('R09','Native Chrome 200% zoom',async()=>{await open(fixture.topics[0]);await zoom(1);const one=await windowTo(1440,844);await zoom(2);await page.waitForFunction(w=>innerWidth<w*.6,one.innerWidth);const two=await metrics();assert.equal(two.outerWidth,one.outerWidth);assert.equal(two.outerHeight,one.outerHeight);assert(Math.abs(two.dpr/one.dpr-2)<.05);assert.equal(two.visualScale,1);assert(two.scroll<=two.client+1);return {one,two};});
      if(native) for(const t of fixture.topics) await gate('R09',t.id+' 200% reflow and interaction',async()=>{await open(t);await zoom(2);await page.waitForFunction(()=>devicePixelRatio>=1.9);await click('#r2-run-tab');await click('.r2-reset');await click('.r2-next');await verifyStep(t,1);assert((await metrics()).scroll<=(await metrics()).client+1);await click('#r2-know-tab');assert((await metrics()).scroll<=(await metrics()).client+1);return await metrics();});
      else nv('R09','All topics zoom checks','Native zoom prerequisite failed.');await zoom(1);
    }
    await gate('R09','Scoped text contrast, focus and control target sizes',async()=>{
      await open(fixture.topics[0]);await click('#r2-run-tab');await loc('#r2-run-tab').focus();await page.keyboard.press('Tab');const active=await page.evaluate(()=>document.activeElement.id||document.activeElement.className);assert(active);
      const samples=await page.evaluate(()=>{
        const toRGB=color=>{const c=document.createElement('canvas');c.width=c.height=1;const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3);};
        const luminance=color=>toRGB(color).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
        const ratio=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);
        const get=s=>getComputedStyle(document.querySelector(s));const shell=get('.r2-shell'),code=get('.r2-code-panel'),msg=get('.r2-narration');
        const focus=shell.getPropertyValue('--r2-focus').trim();
        return {text:ratio(shell.color,shell.backgroundColor),code:ratio(code.color,code.backgroundColor),narration:ratio(msg.color,msg.backgroundColor),focus:ratio(focus,shell.backgroundColor),targets:[...document.querySelectorAll('.r2-buttons button,.r2-tabs button,.r2-topic-picker summary')].map(el=>({label:el.textContent,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height}))};
      });
      for(const key of ['text','code','narration'])assert(samples[key]>=4.5,key);assert(samples.focus>=3);for(const target of samples.targets)assert(target.w>=44&&target.h>=44,target.label);return samples;
    });
    nv('R09','Full contrast, focus and real assistive technology','Scoped text/focus/target measurements and zoom only; no full WCAG claim.');
    nv('R11','Protected exact Preview','No Preview request or bypass in this QA run.');nv('R12','Owner acceptance','Separate explicit owner approval required.');
    await gate('R10','Scoped browser console and network errors',async()=>{assert.deepEqual(errors,[]);return {errors:0};});
  }catch(e){record('ENV','Browser setup or unexpected failure','FAIL',{error:String(e.message).slice(0,1200)});}finally{try{await ctx?.close();}finally{await new Promise(ok=>server.close(ok));await rm(profile,{recursive:true,force:true});}}
  emit('SUMMARY',{results,images:totalImages,imageBytes,verdict:'HOLD MERGE',visualAcceptance:'NOT_VERIFIED'});
  if(results.some(r=>r.status==='FAIL')||totalImages!==34)process.exitCode=1;
}
async function selfTest() {
  let n=0;const check=(name,fn)=>{fn();n++;emit('SELF_TEST',{name,status:'PASS'});};
  check('unpinned manifest rejected',()=>{const bad=structuredClone(manifest);bad.candidate.head=null;assert.throws(()=>requirePin(bad));});
  check('exact 8A accepted',()=>checkDiff(manifest.paths.A.map(p=>['A',p]),manifest.paths,true));
  check('outside path rejected',()=>assert.throws(()=>checkDiff([['M','src/structures/array.js']],manifest.paths,true)));
  check('missing path rejected',()=>assert.throws(()=>checkDiff(manifest.paths.A.slice(1).map(p=>['A',p]),manifest.paths,true)));
  check('delete rejected',()=>assert.throws(()=>checkDiff([['D',manifest.paths.A[0]]],manifest.paths,true)));
  check('budget boundary accepted',()=>budgets({totals:{JS:200000,CSS:82000,WOFF2:175000},counts:{JS:1,CSS:1,WOFF2:1}}));
  check('budget overflow rejected',()=>assert.throws(()=>budgets({totals:{JS:200001,CSS:1,WOFF2:1},counts:{JS:1,CSS:1,WOFF2:1}})));
  check('CSS budget overflow rejected',()=>assert.throws(()=>budgets({totals:{JS:1,CSS:82001,WOFF2:1},counts:{JS:1,CSS:1,WOFF2:1}}),/CSS raw budget exceeded/));
  check('empty asset class rejected',()=>assert.throws(()=>budgets({totals:{JS:1,CSS:1,WOFF2:0},counts:{JS:1,CSS:1,WOFF2:0}})));
  check('git blob oracle abc',()=>assert.equal(blob(Buffer.from('abc')),'f2ba8f84ab5c1bce84a7b441cb1959cfc7093b7f'));
  const m=structuredClone(manifest);m.status='PINNED_OWNER_APPROVED_FOR_SEPARATE_QA_RUN';m.candidate.head='a'.repeat(40);m.candidate.tree=m.candidate.currentLocalTree;m.candidate.prePublishReceiptSHA256='e'.repeat(64);m.approvedQAAllowlistSHA256='f'.repeat(64);m.candidate.inventory=319;for(const f of m.fontProvenance.files)f.sha256='c'.repeat(64);
  check('pinned manifest accepted',()=>requirePin(m));
  check('missing receipt rejected',()=>{const bad=structuredClone(m);bad.candidate.prePublishReceiptSHA256=null;assert.throws(()=>requirePin(bad));});
  check('wrong parent rejected',()=>{const bad=structuredClone(m);bad.candidate.soleParent='a'.repeat(40);assert.throws(()=>requirePin(bad));});
  check('wrong tree rejected',()=>{const bad=structuredClone(m);bad.candidate.tree='b'.repeat(40);assert.throws(()=>requirePin(bad));});
  check('wrong inventory rejected',()=>{const bad=structuredClone(m);bad.candidate.inventory=318;assert.throws(()=>requirePin(bad));});
  check('missing QA digest rejected',()=>{const bad=structuredClone(m);bad.approvedQAAllowlistSHA256=null;assert.throws(()=>requirePin(bad));});
  check('exact production paths',()=>checkDiff(m.productionExactFiles.map(f=>[f.status,f.path]),m.productionExactPaths,true));
  check('missing production path rejected',()=>assert.throws(()=>checkDiff(m.productionExactFiles.slice(1).map(f=>[f.status,f.path]),m.productionExactPaths,true)));
  check('unique 240 frame IDs',()=>{const ids=Object.entries(m.historicalFrameOracle.frames).flatMap(([id,frames])=>frames.map((_,i)=>`${id}:${i}`));assert.equal(ids.length,240);assert.equal(new Set(ids).size,240);});
  check('corrected renderer oracle preserves exact approved delta',()=>{const old=m.historicalFrameOracle.frames,now=m.correctedFrameOracle.frames;exact(Object.keys(now),Object.keys(old));assert.equal(m.correctedFrameOracle.sourceTree,m.candidate.tree);const changed=[];for(const [id,frames] of Object.entries(now)){assert.equal(frames.length,old[id].length);for(const [i,f] of frames.entries()){assert.equal(f.message,old[id][i].message);assert(digestPin(f.hash));if(f.hash!==old[id][i].hash)changed.push(`${id}:${i}`);}}exact(changed,m.correctedFrameOracle.changedIDs);exact(changed,m.sourceDesignOracle.priorLocalComparison.mismatchedIDs);assert.equal(changed.length,21);});
  check('source oracle covers all frame IDs',()=>{exact(Object.keys(m.sourceDesignOracle.frames),Object.entries(m.historicalFrameOracle.frames).flatMap(([id,frames])=>frames.map((_,i)=>`${id}:${i}`)));assert(Object.values(m.sourceDesignOracle.frames).every(x=>/^[a-f0-9]{32}$/.test(x)));});
  check('unique 34 screen IDs and pages',()=>{assert.equal(m.screenMatrix.length,34);assert.equal(new Set(m.screenMatrix.map(x=>x.name)).size,34);exact(m.screenMatrix.map(x=>x.page),Array.from({length:34},(_,i)=>i+1));});
  check('unique 40 operation IDs',()=>exact(m.operationMatrix.map(x=>x.OP),Array.from({length:40},(_,i)=>`OP-${String(i+1).padStart(2,'0')}`)));
  check('pending status rejected even with valid pins',()=>assert.throws(()=>requirePin({...m,status:'LOCAL_PREPARATION_UNPINNED_DO_NOT_PUBLISH'})));
  check('WOFF2 overflow rejected',()=>assert.throws(()=>budgets({totals:{JS:1,CSS:1,WOFF2:175001},counts:{JS:1,CSS:1,WOFF2:1}},m),/WOFF2 raw budget exceeded/));
  check('all budget failures reported together',()=>assert.deepEqual(budgetIssues({totals:{JS:200001,CSS:82001,WOFF2:0},counts:{JS:1,CSS:1,WOFF2:0}},m),['JS raw budget exceeded: 200001','CSS raw budget exceeded: 82001','Missing WOFF2']));
  const env={GITHUB_REPOSITORY:m.repository,GITHUB_RUN_ATTEMPT:'1',GITHUB_EVENT_NAME:'push',GITHUB_REF:'refs/heads/'+m.branch,GITHUB_SHA:'d'.repeat(40)};
  const event={repository:{full_name:m.repository,private:false},created:true,deleted:false,before:'0'.repeat(40),after:env.GITHUB_SHA,ref:env.GITHUB_REF};
  check('authorized event shape',()=>verifyEvent(event,m,env));
  check('private repository rejected',()=>assert.throws(()=>verifyEvent({...event,repository:{...event.repository,private:true}},m,env)));
  check('rerun rejected',()=>assert.throws(()=>verifyEvent(event,m,{...env,GITHUB_RUN_ATTEMPT:'2'})));
  check('branch update rejected',()=>assert.throws(()=>verifyEvent({...event,created:false},m,env)));
  check('wrong branch rejected',()=>assert.throws(()=>verifyEvent(event,m,{...env,GITHUB_REF:'refs/heads/main'})));
  check('missing binary SHA rejected',()=>{const bad=structuredClone(m);bad.fontProvenance.files[0].sha256=null;assert.throws(()=>requirePin(bad));});
  check('duplicate evidence rejected',()=>{const seen=new Set();uniqueAdd(seen,'a');assert.throws(()=>uniqueAdd(seen,'a'));});
  check('exact file bytes and mode rejected on mismatch',()=>{const bytes=Buffer.from('abc'),f={path:'fixture',mode:'100644',blob:blob(bytes),sha256:sha(bytes),bytes:3};verifyEntry('100644 blob '+f.blob,bytes,f);assert.throws(()=>verifyEntry('100755 blob '+f.blob,bytes,f));assert.throws(()=>verifyEntry('100644 blob '+f.blob,Buffer.from('abd'),f));});
  check('PNG header dimensions and invalid header rejected',()=>{const bytes=Buffer.alloc(24);Buffer.from('89504e470d0a1a0a','hex').copy(bytes);bytes.write('IHDR',12);bytes.writeUInt32BE(1440,16);bytes.writeUInt32BE(844,20);verifyPNG(bytes,1440,844);assert.throws(()=>verifyPNG(bytes,1440,845));assert.throws(()=>verifyPNG(Buffer.alloc(24),1440,844));});
  const dir=await mkdtemp(join(tmpdir(),'r2-qa-self-test-'));
  let server;
  try {
    await writeFile(join(dir,'index.html'),'<!doctype html><title>fixture</title>');await writeFile(join(dir,'test.js'),'export const x=1;');await writeFile(join(dir,'test.css'),'body{margin:0}');await writeFile(join(dir,'test.woff2'),'fixture only, not a font');
    const inv=await distInventory(dir);check('dist inventory actual files and hashes',()=>{assert.equal(inv.entries.length,4);assert.equal(inv.entries.find(x=>x.path==='test.js').sha256,sha(Buffer.from('export const x=1;')));budgets(inv);});
    const live=await serve(dir,inv);server=live.server;await parity(live.url,inv);n++;emit('SELF_TEST',{name:'loopback parity actual bytes',status:'PASS'});
    const denied=await fetch(live.url+'/not-in-inventory');check('unknown loopback path rejected',()=>assert.equal(denied.status,404));
    await writeFile(join(dir,'test.js'),'changed');await assert.rejects(()=>parity(live.url,inv));n++;emit('SELF_TEST',{name:'loopback tamper rejected',status:'PASS'});
  }finally{if(server)await new Promise(ok=>server.close(ok));await rm(dir,{recursive:true,force:true});}
  emit('SELF_TEST_SUMMARY',{pass:n,fail:0,scope:'preflight/allowlist/budget and real loopback fixture; no browser runtime'});
}
const [command,arg]=process.argv.slice(2);
if(command==='self-test')await selfTest();
else if(command==='preflight')await preflight();
else if(command==='checkout')await checkout(resolve(arg));
else if(command==='dist-record'||command==='dist-compare')await distCommand(command,resolve(arg));
else if(command==='browser')await browser(resolve(arg));
else throw Error('Unknown QA command');
