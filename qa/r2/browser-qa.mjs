// QA-only entry; no app changes, no credentials, no remote Preview bypass.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, fork, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, readdir, lstat, mkdtemp, rm, appendFile } from 'node:fs/promises';
import { join, resolve, relative, sep, extname, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire, registerHooks } from 'node:module';
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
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
  assert.equal(m.status, 'PINNED_FOR_SEPARATE_OWNER_ACTIVATION');
  assert(pin(m.candidate.head), 'Unpinned candidate HEAD');
  assert(pin(m.candidate.tree), 'Unpinned candidate tree');
  assert.equal(m.candidate.inventory,319);
  assert.equal(m.candidate.tree,m.candidate.currentLocalTree);
  assert.equal(m.candidate.head,'d235256425426ae4426c75910c9ebc87df099e48');
  assert.equal(m.candidate.tree,'8e5541356107b077e20ea7409505dcb52fdab18a');
  assert.equal(m.fe05.previousProduction.head,'b1701f00d13b24af7625020261e8db7044b6cd3d');
  assert.equal(m.fe05.previousProduction.tree,'3f34d041fa8a4869dcaaa815b87377355fead29d');
  assert.equal(m.baseLAB2.head,'2293238cb16a23d7a051d565cba4a29867faf350');
  assert.equal(m.baseLAB2.tree,'abcced8689894d590db25aee5141e3067adaadaf');
  assert.equal(m.candidate.soleParent,m.fe05.previousProduction.head);
  assert.equal(m.fe05.previousProduction.soleParent,m.baseLAB2.head);
  assert(pin(m.fe05.previousProduction.head)&&pin(m.fe05.previousProduction.tree)&&pin(m.baseLAB2.head)&&pin(m.baseLAB2.tree));
  assert.notEqual(m.candidate.head,m.candidate.soleParent);
  assert.notEqual(m.candidate.soleParent,m.baseLAB2.head);
  assert.equal(m.candidate.prePublishReceiptSHA256,m.fe05.publicationReceiptSHA256);
  assert.deepEqual(m.fe05.productionCorrectionPaths,{M:m.fe05.productionCorrectionFiles.map(f=>f.path),A:[],D:[]});
  assert.equal(m.fe05.productionCorrectionFiles.length,6);
  assert.equal(new Set(m.fe05.productionCorrectionFiles.map(f=>f.path)).size,6);
  assert.equal(m.fe05.fa17.comparisonRows.length,233);
  assert.equal(m.fe05.fa17.symbolProbes.length,12);
  assert(digestPin(m.candidate.prePublishReceiptSHA256),'Missing approved receipt SHA256');
  assert(digestPin(m.approvedQAAllowlistSHA256),'Missing approved QA allowlist SHA256');
  assert.deepEqual(m.candidate.actualCounts,{M:13,A:35,D:0});
  for (const f of [...m.fontProvenance.files,...m.fontProvenance.licenses]) assert(digestPin(f.sha256), 'Missing exact font/license SHA256');
}
function verifyEvent(event, m, env) {
  requirePin(m);
  assert.equal(m.branch,'qa/r2-fe08-fa17-qualification');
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
    assert.equal(sha(bytes),f.sha256,f.destination);
    if (f.destination.endsWith('.woff2')) assert.equal(bytes.subarray(0,4).toString(),'wOF2');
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
  assert.equal(git(root,'rev-parse',m.candidate.soleParent+'^{tree}'),m.fe05.previousProduction.tree);
  assert.equal(git(root,'rev-list','--parents','-n','1',m.candidate.soleParent),m.candidate.soleParent+' '+m.baseLAB2.head);
  const candidate=treeEntries(root,m.candidate.head), base=treeEntries(root,m.baseLAB2.head), qa=treeEntries(root,head), previous=treeEntries(root,m.candidate.soleParent);
  assert.equal(previous.size,319);
  checkDiff(diffEntries(root,m.candidate.soleParent,m.candidate.head),m.fe05.productionCorrectionPaths,true);
  for(const f of m.fe05.productionCorrectionFiles){
    verifyEntry(candidate.get(f.path),execFileSync('git',['-C',root,'show',`${m.candidate.head}:${f.path}`],{maxBuffer:8*1024*1024}),f);
    assert.equal(previous.get(f.path).split(' ')[0],f.mode);
  }
  for(const [path,meta] of previous)if(!m.fe05.productionCorrectionPaths.M.includes(path))assert.equal(candidate.get(path),meta,`Previous production protected ${path}`);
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
  assert.deepEqual(JSON.parse(await readFile(join(root,'vercel.json'),'utf8')),{git:{deploymentEnabled:{'qa/r2-r09-visibility-recovery':false,'qa/r2-fe01-native-visibility':false,'qa/r2-fe05-full-qualification':false,[m.branch]:false}}});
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

// VIS-4D: scoped Windows identity, executable provenance, deny proxy and cleanup.
function winPS(script, env, timeout=25000) {
  const command = "$ProgressPreference='SilentlyContinue'; $ErrorActionPreference='Stop';\n" + script;
  const result = spawnSync('pwsh', [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand',
    Buffer.from(command, 'utf16le').toString('base64'),
  ], {
    encoding: 'utf8', timeout, env: {...process.env, ...env},
    stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 4*1024*1024,
  });
  if (result.error) {
    const code = result.error.code ?? 'UNKNOWN';
    throw new Error('PowerShell process failed (' + code + ')', {cause: result.error});
  }
  if (result.status !== 0 || result.signal) {
    const outcome = result.signal ? 'signal ' + result.signal : 'exit ' + result.status;
    const diagnostic = result.stderr?.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, '').trim().slice(-1200);
    throw new Error('PowerShell process failed (' + outcome + ')' + (diagnostic ? ': ' + diagnostic : ''));
  }
  try {
    return JSON.parse(result.stdout);
  } catch (error) {
    throw new Error('PowerShell did not return a single JSON value', {cause: error});
  }
}
function processSnapshot(exe) {
  return winPS(`$ErrorActionPreference='Stop'; $items=@(Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -and $_.ExecutablePath -ieq $env:VIS4_EXE } | ForEach-Object { @{pid=[int]$_.ProcessId;parent=[int]$_.ParentProcessId;created=$_.CreationDate.ToUniversalTime().ToString('o');executable=$_.ExecutablePath;cmd=$_.CommandLine} }); ConvertTo-Json -InputObject $items -Depth 4 -Compress`,{VIS4_EXE:exe});
}
const identityKey=x=>JSON.stringify([x.pid,x.created,x.executable.toLowerCase()]);
function ownedBrowser(snapshot, profile) {
  const escaped=profile.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const profilePattern=new RegExp('(?:^|\\s)(?:"--user-data-dir='+escaped+'"|--user-data-dir="'+escaped+'"|--user-data-dir='+escaped+')(?=\\s|$)','i');
  const brokers=snapshot.filter(x=>typeof x.cmd==='string'&&!/(?:^|\s)--type=/.test(x.cmd)&&profilePattern.test(x.cmd));
  assert.equal(brokers.length,1,'Exact profile broker not unique');
  const broker=brokers[0], by=new Map(snapshot.map(x=>[x.pid,x]));
  function descendant(x){const seen=new Set();while(x&&x.pid!==broker.pid){if(seen.has(x.pid))return false;seen.add(x.pid);const parent=by.get(x.parent);if(!parent||Date.parse(parent.created)>Date.parse(x.created))return false;x=parent;}return x?.pid===broker.pid;}
  const members=snapshot.filter(descendant), renderers=members.filter(x=>/(?:^|\s)--type=renderer(?:\s|$)/.test(x.cmd??''));
  assert(renderers.length>0,'No renderer for exact profile');
  for(const x of members){assert(x.cmd,'Missing process command line');assert(!/(?:^|\s)--(?:no-sandbox|disable-sandbox|disable-seccomp-filter-sandbox|disable-namespace-sandbox|disable-setuid-sandbox)(?:[=\s]|$)/i.test(x.cmd),'Sandbox disabling flag');}
  return {broker,renderers,members};
}
function checkWinTokens(s,owned,exe){
  const ids=owned.renderers.map(x=>x.pid);assert.equal(s.broker.pid,owned.broker.pid);assert.equal(identityKey(s.broker),identityKey(owned.broker));assert(s.broker.integrity>=8192);assert.equal(s.broker.executable.toLowerCase(),exe.toLowerCase());
  assert.deepEqual(s.renderers.map(x=>x.pid).sort((a,b)=>a-b),ids.sort((a,b)=>a-b));const by=new Map(s.inventory.map(x=>[x.pid,x]));
  for(const r of s.renderers){assert.equal(identityKey(r),identityKey(owned.renderers.find(x=>x.pid===r.pid)));assert.equal(r.executable.toLowerCase(),exe.toLowerCase());assert.equal(r.elevated,false);assert(Number.isInteger(r.integrity)&&r.integrity>=0&&r.integrity<=4096&&r.integrity<s.broker.integrity);assert(typeof r.restricted==='boolean'&&typeof r.appContainer==='boolean'&&(r.restricted||r.appContainer));assert(r.ancestry.length>0&&r.ancestry.length<=8);let child=r;for(const a of r.ancestry){assert.equal(identityKey(a),identityKey(by.get(a.pid)));assert.equal(child.parent,a.pid);assert(Date.parse(a.created)<=Date.parse(child.created));child=a;}assert.equal(identityKey(child),identityKey(s.broker));}
}
async function denyProxy(){
  const denied=[], sockets=new Set();const server=createServer((req,res)=>{denied.push({method:req.method});res.writeHead(403);res.end();});
  server.on('connect',(req,socket)=>{denied.push({method:'CONNECT'});socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');});
  server.on('connection',socket=>{sockets.add(socket);socket.on('close',()=>sockets.delete(socket));});
  await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok);});
  return {server,url:`http://127.0.0.1:${server.address().port}`,denied,close:async()=>{for(const s of sockets)s.destroy();await new Promise(ok=>server.close(ok));}};
}
function verifyExecutable(bytes,pin){assert(digestPin(pin),'Independent browser executable pin missing');assert.equal(sha(bytes),pin,'Browser executable bytes mismatch');}
function timerLedgerInit(){
  const active=new Map(), timers={setTimeout:window.setTimeout,setInterval:window.setInterval,clearTimeout:window.clearTimeout,clearInterval:window.clearInterval};
  for(const name of ['setTimeout','setInterval'])window[name]=function(callback,delay,...args){const stack=new Error().stack??'';if(typeof callback!=='function'||!stack.includes('/assets/index-'))return timers[name].call(this,callback,delay,...args);let id;const wrapped=function(...cbArgs){if(name==='setTimeout')active.delete(id);return callback.apply(this,cbArgs);};id=timers[name].call(this,wrapped,delay,...args);active.set(id,{kind:name,delay:Number(delay)||0});return id;};
  for(const name of ['clearTimeout','clearInterval'])window[name]=function(id){active.delete(id);return timers[name].call(this,id);};
  Object.defineProperty(window,'__vis4TimerInventory',{value:()=>[...active.values()].map(x=>({...x})),configurable:false});
}

// Final activation: approved Google distribution, no CDN substitution.
function browserRoot(){assert(process.env.RUNNER_TEMP,'Missing RUNNER_TEMP');return join(resolve(process.env.RUNNER_TEMP),'algovision-r2-cft-159');}
function approvedBrowserPin(m){const b=m.activation.browser;assert.equal(b.version,'159.0.8154.6');assert.equal(b.generation,'1794440813766545');assert.equal(b.url,'https://storage.googleapis.com/chrome-for-testing-public/159.0.8154.6/win64/chrome-win64.zip?generation='+b.generation);assert.equal(b.archiveBytes,217364368);assert.equal(b.archiveSHA256,'3e2514fddb71f6727e2079369e03a6a4e105adcb28f05a6bfd875b782bddc431');assert.equal(b.exeSHA256,'9b5b0b9d91b08bc432f53ddf9946aaec7ab100b3f887819656c2ee63cde1757e');assert.equal(b.exeBytes,4261888);assert.equal(b.path,'chrome-win64/chrome.exe');return b;}
function validateArchive(bytes,b){assert.equal(bytes.length,b.archiveBytes);assert.equal(sha(bytes),b.archiveSHA256,'Archive SHA-256 mismatch');}
function validatePE(bytes,b){verifyExecutable(bytes,b.exeSHA256);assert.equal(bytes.length,b.exeBytes);assert.equal(bytes.subarray(0,2).toString(),'MZ');const offset=bytes.readUInt32LE(60);assert.equal(bytes.subarray(offset,offset+4).toString('hex'),'50450000');assert.equal(bytes.readUInt16LE(offset+4),0x8664);assert.equal(bytes.readUInt16LE(offset+24),0x20b);}
async function acquireBrowser(){requirePin(manifest);assert.equal(process.platform,'win32');const b=approvedBrowserPin(manifest),root=browserRoot();
  const pkg=JSON.parse(await readFile(join(here,'node_modules/playwright-core/package.json'),'utf8'));assert.equal(pkg.version,manifest.pins.playwrightCore);const browserList=JSON.parse(await readFile(join(here,'node_modules/playwright-core/browsers.json'),'utf8'));const installed=browserList.browsers.find(x=>x.name==='chromium');assert(installed);assert.equal(installed.revision,'1255');assert.equal(installed.browserVersion,b.version);
  const receipt=await acquirePinnedBrowser(root,b);
  emit('CFT_ACQUISITION',{...receipt,exeSHA256:b.exeSHA256,source:b.url,authenticode:'NOT_VERIFIED'});
}
function verifyAcquisitionReceipt(receipt,b) {
  assert.equal(receipt.generation,b.generation);
  assert.equal(receipt.archiveBytes,b.archiveBytes);
  assert.equal(receipt.archiveSHA256,b.archiveSHA256);
  assert.equal(receipt.fileVersion,b.version);
  assert.equal(receipt.productVersion,b.version);
}
async function acquirePinnedBrowser(root,b) {
  // No replacement of an existing directory; no execution of an unverified archive member.
  const receipt=winPS(String.raw`$ErrorActionPreference='Stop'; if(Test-Path -LiteralPath $env:AV_CFT_ROOT){throw 'Browser directory already exists'}; New-Item -ItemType Directory -Path $env:AV_CFT_ROOT | Out-Null; $archive=Join-Path $env:AV_CFT_ROOT 'chrome.zip'; $r=Invoke-WebRequest -Uri $env:AV_CFT_URL -MaximumRedirection 0 -TimeoutSec 240 -OutFile $archive -PassThru; if([int]$r.StatusCode -ne 200){throw 'Download status mismatch'}; $generation=[string]($r.Headers['x-goog-generation'] | Select-Object -First 1); if($generation -ne $env:AV_CFT_GENERATION){throw 'Object generation mismatch'}; if((Get-Item -LiteralPath $archive).Length -ne [long]$env:AV_CFT_BYTES){throw 'Archive bytes mismatch'}; if((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $env:AV_CFT_SHA){throw 'Archive digest mismatch'}; Add-Type -AssemblyName System.IO.Compression.FileSystem; $z=[IO.Compression.ZipFile]::OpenRead($archive); try{ $seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase); foreach($entry in $z.Entries){$n=$entry.FullName; if($n -notmatch '^chrome-win64/' -or $n -match '(^|/)\.\.(/|$)|[\\:]' -or -not $seen.Add($n)){throw 'Unsafe or duplicate archive path'}; if((($entry.ExternalAttributes -shr 16) -band 61440) -eq 40960){throw 'Symlink entry'}} }finally{$z.Dispose()}; Expand-Archive -LiteralPath $archive -DestinationPath $env:AV_CFT_ROOT; $exe=Join-Path $env:AV_CFT_ROOT 'chrome-win64/chrome.exe'; $v=(Get-Item -LiteralPath $exe).VersionInfo; if($v.FileVersion -ne $env:AV_CFT_VERSION -or $v.ProductVersion -ne $env:AV_CFT_VERSION){throw 'Embedded version mismatch'}; @{generation=$generation;archiveBytes=(Get-Item -LiteralPath $archive).Length;archiveSHA256=(Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant();fileVersion=$v.FileVersion;productVersion=$v.ProductVersion} | ConvertTo-Json -Compress`,{AV_CFT_ROOT:root,AV_CFT_URL:b.url,AV_CFT_GENERATION:b.generation,AV_CFT_BYTES:String(b.archiveBytes),AV_CFT_SHA:b.archiveSHA256,AV_CFT_VERSION:b.version}, 300000);
  verifyAcquisitionReceipt(receipt,b);
  validateArchive(await readFile(join(root,'chrome.zip')),b);validatePE(await readFile(join(root,b.path)),b);
  await writeFile(join(root,'acquisition.json'),JSON.stringify(receipt),{flag:'wx'});
  return receipt;
}
async function acquiredExecutable(){const b=approvedBrowserPin(manifest),root=browserRoot(),r=JSON.parse(await readFile(join(root,'acquisition.json'),'utf8'));verifyAcquisitionReceipt(r,b);const exe=join(root,b.path);validatePE(await readFile(exe),b);return exe;}
// Standalone evidence comparator, not an activated QA overlay or replacement for qualificationExit.
const key = (...parts) => JSON.stringify(parts);
const primary = family => typeof family === 'string' ? family.split(',')[0].trim().replace(/^(["'])(.*)\1$/, '$2') : null;
function checkFonts(fonts, expected) {
  const valid = Array.isArray(fonts) && fonts.length > 0 && fonts.every(f => f && typeof f.familyName === 'string' && typeof f.postScriptName === 'string' && f.postScriptName.length > 0 && typeof f.isCustomFont === 'boolean' && Number.isSafeInteger(f.glyphCount) && f.glyphCount > 0);
  if (!valid) return { valid: false, glyphs: null, fallbackGlyphs: null };
  return { valid, glyphs: fonts.reduce((n,f) => n+f.glyphCount,0), fallbackGlyphs: fonts.filter(f => f.isCustomFont !== true || f.familyName !== expected).reduce((n,f) => n+f.glyphCount,0) };
}
function compareHistoricalNodes(plan, actual) {
  const expected = plan.comparisonRows;
  if (!Array.isArray(expected) || expected.length !== 233 || !Array.isArray(actual)) throw Error('Exact 233-row historical plan and actual node observations required');
  const expectedByKey = new Map(expected.map(r => [key(r.topic,r.tab,r.selector,r.ordinal),r]));
  if (expectedByKey.size !== 233) throw Error('Duplicate historical identity');
  const groupCounts = new Map(), seen = new Set(), findings = [];
  let flaggedNodes=0, flaggedGlyphs=0, newFallbackNodes=0, observedGlyphs=0;
  const fail=(id,reason,detail={})=>findings.push({id,reason,...detail});
  for (const a of actual) {
    if (!a || !['id','tab','selector'].every(p=>typeof a[p]==='string'&&a[p].length>0)) { fail(null,'invalid_identity'); continue; }
    const group=key(a.id,a.tab,a.selector), ordinal=(groupCounts.get(group)??0)+1;groupCounts.set(group,ordinal);
    const id=key(a.id,a.tab,a.selector,ordinal), r=expectedByKey.get(id);
    if (!r || seen.has(id)) { fail(id,'unexpected_or_duplicate_node'); continue; }
    seen.add(id);
    if (a.style?.text!==r.text) fail(id,'text_changed');
    if (a.style?.family!==r.computedFamily || primary(a.style?.family)!==r.expectedFamily) fail(id,'computed_family_changed');
    if (![r.weight,String(r.weight)].includes(a.style?.weight)) fail(id,'weight_changed');
    const f=checkFonts(a.fonts,r.expectedFamily);
    if (!f.valid) { fail(id,'invalid_platform_font_records'); continue; }
    observedGlyphs+=f.glyphs;
    if (f.fallbackGlyphs) { flaggedNodes++;flaggedGlyphs+=f.fallbackGlyphs;if (!r.historicalFallbackGlyphs) newFallbackNodes++;fail(id,'unexpected_platform_font',{glyphs:f.fallbackGlyphs,previousFallbackGlyphs:r.historicalFallbackGlyphs}); }
    if (f.glyphs!==r.historicalGlyphCount) fail(id,'glyph_count_changed_requires_disposition',{expected:r.historicalGlyphCount,actual:f.glyphs});
  }
  for (const id of expectedByKey.keys()) if (!seen.has(id)) fail(id,'missing_node');
  if (actual.length!==233 || seen.size!==233) fail(null,'inventory_mismatch',{actual:actual.length,matched:seen.size});
  return {status:findings.length?'FAIL':'PASS_SCOPED',scope:'Historical node-level inventory only; not full glyph attribution or full weight matrix',expectedNodes:233,matchedNodes:seen.size,observedGlyphs,flaggedNodes,flaggedGlyphs,newFallbackNodes,findings};
}
function compareIsolatedProbes(plan, actual) {
  const targets=plan.symbolProbes;
  if(!Array.isArray(targets)||targets.length!==12||!Array.isArray(actual))throw Error('Exact 12-probe plan required');
  const map=new Map(targets.map(r=>[key(r.family,r.codePoint,r.weight),r]));if(map.size!==12)throw Error('Duplicate probe targets');
  const seen=new Set(),findings=[];
  for(const a of actual){const id=key(a?.family,a?.codePoint,a?.weight),r=map.get(id);if(!r||seen.has(id)){findings.push({id,reason:'unexpected_or_duplicate_probe'});continue;}seen.add(id);
    const f=checkFonts(a.fonts,r.family);
    if(a.text!==r.text||primary(a.computedFamily)!==r.family||![r.weight,String(r.weight)].includes(a.computedWeight)||!f.valid||f.fallbackGlyphs!==0||f.glyphs!==1)findings.push({id,reason:'probe_mismatch'});
  }
  for(const id of map.keys())if(!seen.has(id))findings.push({id,reason:'missing_probe'});
  if(actual.length!==12||seen.size!==12)findings.push({reason:'probe_inventory_mismatch'});
  return {status:findings.length?'FAIL':'PASS_SCOPED',scope:'Isolated glyph probes only; contextual glyph attribution remains open',expectedProbes:12,matchedProbes:seen.size,findings};
}


// Isolated rendered probes use the same document, CDP session and local font faces.
async function collectFA17Probes(page,cdp,targets){
  const selector='#fe05-fa17-probe';
  assert.equal(await page.locator(selector).count(),0,'Unexpected existing FA-17 probe');
  const observations=[];
  try{
    for(const target of targets){
      const style=await page.evaluate(async t=>{
        const node=document.createElement('span');node.id='fe05-fa17-probe';
        Object.assign(node.style,{position:'fixed',top:'0px',left:'0px',zIndex:'2147483647',display:'inline-block',fontFamily:`"${t.family}"`,fontWeight:String(t.weight),fontStyle:'normal',fontSize:'24px',lineHeight:'normal',visibility:'visible',opacity:'1'});
        node.textContent=t.text;document.body.append(node);
        await document.fonts.load(`${t.weight} 24px "${t.family}"`,t.text);await document.fonts.ready;
        const c=getComputedStyle(node);if(!node.getClientRects().length)throw Error('FA-17 probe not rendered');
        return {text:node.textContent,computedFamily:c.fontFamily,computedWeight:c.fontWeight};
      },target);
      const doc=(await cdp.send('DOM.getDocument')).root.nodeId;
      const nodes=(await cdp.send('DOM.querySelectorAll',{nodeId:doc,selector})).nodeIds;assert.equal(nodes.length,1);
      const fonts=(await cdp.send('CSS.getPlatformFontsForNode',{nodeId:nodes[0]})).fonts;
      observations.push({...target,...style,fonts});
      await page.evaluate(()=>document.getElementById('fe05-fa17-probe')?.remove());
    }
    return observations;
  }finally{await page.evaluate(()=>document.getElementById('fe05-fa17-probe')?.remove());}
}

function qualificationExit(receipts,expected,exceptions){
  if(receipts.some(r=>r.status==='FAIL'))return 1;
  if(new Set(receipts.map(r=>r.id)).size!==receipts.length||JSON.stringify(receipts.map(r=>r.id).sort())!==JSON.stringify([...expected].sort()))return 2;
  for(const r of receipts){if(r.status==='PASS_SCOPED')continue;if(r.status!=='PARTIAL'||!Object.hasOwn(exceptions,r.id)||JSON.stringify(r.missing)!==JSON.stringify(exceptions[r.id]))return 2;}
  return 0;
}

// Use real Chrome tab selection and read the renderer's native Page Visibility state.
async function withNativeVisibilityProbe(page,worker,cdpWindowId,scope,run,diagnostic=false) {
  const timeout=3500, interval=100, marker='about:blank#r2-visibility-probe';
  let main, peer, phase='identify-primary', last, failure;
  const bounded=async(task,ms=timeout)=>{
    let timer;
    try {
      return await Promise.race([task(),new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(new Error('Native visibility '+phase+' timed out after '+ms+'ms')),ms);
      })]);
    }finally{clearTimeout(timer);}
  };
  const snapshot=async()=>{
    const [chromeState,documentState]=await Promise.allSettled([
      bounded(()=>worker.evaluate(async({main,peer})=>{
        const read=async id=>{
          if(!Number.isInteger(id))return null;
          const t=await chrome.tabs.get(id);
          return {id:t.id,windowId:t.windowId,active:t.active,status:t.status};
        };
        const [primary,probe,window]=await Promise.all([read(main?.id),read(peer?.id),
          main?chrome.windows.get(main.windowId):null]);
        return {primary,probe,window:window?{id:window.id,focused:window.focused,state:window.state}:null};
      },{main,peer}),400),
      bounded(()=>page.evaluate(()=>({visibilityState:document.visibilityState,hidden:document.hidden,
        documentHasFocus:document.hasFocus(),innerWidth,innerHeight,outerWidth,outerHeight,
        dpr:devicePixelRatio,visualScale:visualViewport?.scale??null,
        screenWidth:screen.width,screenHeight:screen.height})),400),
    ]);
    const result=value=>value.status==='fulfilled'?value.value:{error:String(value.reason).slice(0,220)};
    return {cdpWindowId,expectedPrimary:main??null,expectedProbe:peer??null,
      chrome:result(chromeState),document:result(documentState)};
  };
  const activate=async target=>bounded(()=>worker.evaluate(async target=>{
    const w=await chrome.windows.update(target.windowId,{focused:true});
    if(w.id!==target.windowId)throw new Error('Unexpected Chrome window');
    const tab=await chrome.tabs.update(target.id,{active:true});
    if(tab.id!==target.id||tab.windowId!==target.windowId||!tab.active)throw new Error('Chrome did not activate the exact tab');
  },target));
  const expectState=async(expectedHidden,rendererHidden=expectedHidden)=>{
    const deadline=performance.now()+timeout;
    do{
      last=await bounded(snapshot,Math.max(1,deadline-performance.now()));
      const {primary,probe,window}=last.chrome;
      if(window?.id===main.windowId&&window.focused===true&&(!diagnostic||window.state==='normal')&&primary?.id===main.id&&
        primary.windowId===main.windowId&&primary.active===!expectedHidden&&
        (!peer||(probe?.id===peer.id&&probe.windowId===main.windowId&&probe.active===expectedHidden))&&
        last.document.hidden===rendererHidden&&last.document.visibilityState===(rendererHidden?'hidden':'visible'))return last;
      const remaining=deadline-performance.now();
      if(remaining>0)await new Promise(resolve=>setTimeout(resolve,Math.min(interval,remaining)));
    }while(performance.now()<deadline);
    throw new Error('Native visibility '+phase+' did not reach the expected state within '+timeout+'ms');
  };
  const transition=async(target,hidden,name)=>{
    phase=name+'-activate';await activate(target);
    phase=name+'-verify';return expectState(hidden);
  };
  try{
    main=await bounded(()=>worker.evaluate(async exactURL=>{
      const tabs=(await chrome.tabs.query({})).filter(tab=>tab.url===exactURL);
      if(tabs.length!==1||!Number.isInteger(tabs[0].id)||!Number.isInteger(tabs[0].windowId))
        throw new Error('Exact primary Chrome tab not unique');
      return {id:tabs[0].id,windowId:tabs[0].windowId};
    },page.url()));
    await transition(main,false,'initial-foreground');
    phase='create-same-window-probe';
    peer=await bounded(()=>worker.evaluate(async({windowId,marker})=>{
      const tab=await chrome.tabs.create({windowId,url:marker,active:false});
      return {id:tab.id,windowId:tab.windowId};
    },{windowId:main.windowId,marker}));
    assert(Number.isInteger(peer.id)&&peer.id!==main.id&&peer.windowId===main.windowId,'Unexpected visibility probe identity');
    return await run({
      background:()=>transition(peer,true,'background'),
      foreground:()=>transition(main,false,'foreground'),
      ...(diagnostic?{observeBackground:(rendererHidden)=>{
        phase='diagnostic-background-observe';
        return expectState(true,rendererHidden);
      }}:{})
    });
  }catch(error){
    failure=error;
    emit('VISIBILITY_DIAGNOSTIC',{scope,phase,error:String(error).slice(0,300),last,snapshot:await snapshot()});
    throw error;
  }finally{
    if(main){
      let cleanupError;
      const cleanup=async(task)=>{
        try{await task();}
        catch(error){
          cleanupError??=error;
          emit('VISIBILITY_DIAGNOSTIC',{scope,phase,error:String(error).slice(0,300),last,snapshot:await snapshot()});
        }
      };
      await cleanup(()=>transition(main,false,'cleanup-foreground'));
      if(peer&&peer.id!==main.id&&peer.windowId===main.windowId){
        phase='cleanup-close-probe';
        await cleanup(()=>bounded(()=>worker.evaluate(async({peer,marker})=>{
          const tab=await chrome.tabs.get(peer.id);
          if(tab.windowId!==peer.windowId||![tab.url,tab.pendingUrl].includes(marker))
            throw new Error('Visibility probe identity changed before close');
          await chrome.tabs.remove(peer.id);
        },{peer,marker})));
      }
      if(cleanupError&&!failure)throw cleanupError;
    }
  }
}

const focusBundlePin=Object.freeze({
  before:'874451b4e7acf90cda4330be42db2259c9e5036c22150f18016f04768434234c',
  after:'3671e3882fbd928616540ce4e422fb5ff645bf039cf82880f64b996b82afd707',
});
const focusAnchor=
  '          if (this._isMainFrame() && !skipDefaultOverrides)\n'+
  '            promises2.push(this._client.send("Emulation.setFocusEmulationEnabled", { enabled: true }));\n';

function transformFocusBundle(bytes,pins=focusBundlePin) {
  assert.equal(sha(bytes),pins.before,'Playwright bundle input drift');
  const source=bytes.toString('utf8');
  assert.equal(source.split(focusAnchor).length,2,'Unexpected focus anchor count');
  const rewritten=source.replace(focusAnchor,'');
  assert.equal(sha(rewritten),pins.after,'Playwright bundle output drift');
  return rewritten;
}

function focusLoader(bundle,original) {
  const url=pathToFileURL(bundle).href;
  const rewritten=transformFocusBundle(original);
  let hits=0;
  return {
    hits:()=>hits,
    load(specifier,context,nextLoad) {
      const loaded=nextLoad(specifier,context);
      if(specifier!==url)return loaded;
      assert.equal(++hits,1,'Repeated Playwright bundle load');
      assert([undefined,'commonjs'].includes(loaded.format)&&[undefined,'commonjs'].includes(context.format),'Unexpected Playwright module format');
      assert(loaded.source!=null,'Missing source from preceding loader');
      assert.equal(sha(Buffer.from(loaded.source)),focusBundlePin.before,'Unexpected source from preceding loader');
      return {...loaded,source:rewritten};
    },
  };
}

function usingFocusLoader(loader,load,register=registerHooks) {
  const hook=register({load:loader.load});
  try {
    const module=load();
    assert.equal(loader.hits(),1,'Pinned Playwright bundle did not pass through the hook');
    return module;
  }finally{hook.deregister();}
}

function playwrightBundlePath() {
  const packageDir=realpathSync(join(here,'node_modules','playwright-core'));
  const entry=realpathSync(createRequire(import.meta.url).resolve('playwright-core'));
  const bundle=realpathSync(join(packageDir,'lib','coreBundle.js'));
  assert.equal(entry,join(packageDir,'index.js'),'Unexpected Playwright resolution');
  assert.equal(bundle,join(packageDir,'lib','coreBundle.js'),'Unexpected bundle path');
  const pkg=JSON.parse(readFileSync(join(packageDir,'package.json'),'utf8'));
  assert.equal(pkg.version,'1.65.1');
  assert([undefined,'commonjs'].includes(pkg.type),'Playwright package is no longer CommonJS');
  return bundle;
}

async function importNativeVisibilityPlaywright(register=registerHooks) {
  assert.equal(process.versions.node,manifest.pins.node,'Unexpected loader Node version');
  assert.deepEqual(manifest.fe01.bundle,focusBundlePin);
  const bundle=playwrightBundlePath();
  const requirePinned=createRequire(import.meta.url);
  assert(!Object.hasOwn(requirePinned.cache,bundle),'Playwright bundle already cached');
  const loader=focusLoader(bundle,readFileSync(bundle));
  try {
    // Use the CommonJS entry directly so ESM export discovery cannot load the bundle first.
    const pw=usingFocusLoader(loader,()=>requirePinned('playwright-core'),register);
    assert.equal(typeof pw.chromium?.launchPersistentContext,'function');
    emit('NATIVE_VISIBILITY_LOADER',{...focusBundlePin,hits:loader.hits()});
    return pw;
  }finally{assert.equal(sha(readFileSync(bundle)),focusBundlePin.before,'Installed bundle bytes changed');}
}

async function loaderSelfTest() {
  const bundle=playwrightBundlePath();
  const bytes=readFileSync(bundle);
  const url=pathToFileURL(bundle).href;
  let passed=0;
  const check=async(name,fn)=>{await fn();passed++;emit('FE01_LOADER_TEST',{name,status:'PASS'});};
  await check('pinned transform digest',()=>assert.equal(sha(transformFocusBundle(bytes)),focusBundlePin.after));
  const wrong='0'.repeat(64);
  await check('wrong original digest',()=>assert.throws(()=>transformFocusBundle(bytes,{...focusBundlePin,before:wrong}),/input drift/));
  await check('wrong transformed digest',()=>assert.throws(()=>transformFocusBundle(bytes,{...focusBundlePin,after:wrong}),/output drift/));
  for(const [name,synthetic] of [['missing anchor',Buffer.from('const x = 1;')],['duplicate anchor',Buffer.from(focusAnchor.repeat(2))]]) {
    await check(name,()=>assert.throws(()=>transformFocusBundle(synthetic,{...focusBundlePin,before:sha(synthetic)}),/anchor count/));
  }
  const checkLoad=()=>focusLoader(bundle,bytes);
  await check('unrelated module passes through unmodified',()=>{
    const loader=checkLoad(), other={format:'commonjs',source:'foreign'};
    assert.equal(loader.load(url+'.other',{},()=>other),other);assert.equal(loader.hits(),0);
  });
  await check('Windows paths preserve drive, UNC and reserved delimiters',()=>{
    for(const path of [String.raw`C:\QA Báo cáo #1\playwright-core\lib\coreBundle.js`,String.raw`\\QA-host\FE-01 # 100%\coreBundle.js`]){
      const mapped=pathToFileURL(path,{windows:true});
      const normalized=path.replace(/^\\\\[^\\]+/,host=>host.toLowerCase());
      assert.equal(fileURLToPath(mapped,{windows:true}),normalized);
      assert.equal(mapped.hash,'');
      assert(mapped.href.includes('%23'));
    }
    assert.equal(fileURLToPath(pathToFileURL(bundle)),bundle);
  });
  await check('wrong format rejected',()=>assert.throws(()=>checkLoad().load(url,{},()=>({format:'module'})),/module format/));
  await check('missing upstream source rejected',()=>assert.throws(()=>checkLoad().load(url,{},()=>({format:'commonjs'})),/Missing source/));
  await check('upstream hook source rejected',()=>assert.throws(()=>checkLoad().load(url,{},()=>({format:'commonjs',source:'foreign'})),/preceding loader/));
  await check('duplicate hit rejected',()=>{
    const loader=checkLoad(), next=()=>({format:'commonjs',source:bytes});
    loader.load(url,{},next);assert.throws(()=>loader.load(url,{},next),/Repeated/);
  });
  await check('zero hits and import failure both deregister',()=>{
    let removed=0;
    const register=handlers=>{const hook=registerHooks(handlers);return {deregister(){removed++;hook.deregister();}};};
    assert.throws(()=>usingFocusLoader(checkLoad(),()=>({}),register),/did not pass/);
    assert.throws(()=>usingFocusLoader(checkLoad(),()=>{throw Error('fixture import failed');},register),/fixture import failed/);
    assert.equal(removed,2);
  });
  await check('actual pinned import and scope cleanup',async()=>{
    let removed=0;
    const register=handlers=>{const hook=registerHooks(handlers);return {deregister(){removed++;hook.deregister();}};};
    const mod=await importNativeVisibilityPlaywright(register);
    assert.equal(typeof mod.chromium?.launchPersistentContext,'function');
    assert.equal(removed,1);
    assert.deepEqual(readFileSync(bundle),bytes);
  });
  await check('cached actual bundle rejected',()=>assert.rejects(importNativeVisibilityPlaywright(),/already cached/));
  emit('FE01_LOADER_SUMMARY',{passed,scope:'Pinned package import and loader checks; no browser runtime'});
}

function chromiumOptions(executablePath,proxyUrl) {
  return {headless:false,channel:'chromium',executablePath,chromiumSandbox:true,proxy:{server:proxyUrl,bypass:'127.0.0.1'},viewport:null,colorScheme:'light',reducedMotion:'no-preference',args:['--disable-quic','--disable-background-networking','--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--window-size=1460,940','--disable-extensions-except='+join(here,'zoom-extension'),'--load-extension='+join(here,'zoom-extension')]};
}
function securityForFixture(exe,profile,root) {
  const current=ownedBrowser(processSnapshot(exe),profile);
  const report=JSON.parse(execFileSync('pwsh',['-NoLogo','-NoProfile','-NonInteractive','-File',join(root,'qa/c4/Test-RendererToken.ps1'),'-BrokerId',String(current.broker.pid),'-RendererIds',current.renderers.map(x=>x.pid).join(',')],{encoding:'utf8',timeout:25000,env:{...process.env,C4_BROWSER_EXE:exe,C4_PROFILE:profile}}));
  checkWinTokens(report,current,exe);
}
async function requireNoNewBrowserProcesses(exe,before) {
  const baseline=new Set(before.map(identityKey));
  let remaining=[];
  for(let i=0;i<20;i++){
    remaining=processSnapshot(exe).filter(x=>!baseline.has(identityKey(x)));
    if(!remaining.length)break;
    await new Promise(resolve=>setTimeout(resolve,500));
  }
  assert.equal(remaining.length,0,'New browser process identities remain');
}

const visibilityFixture='<!doctype html><html lang="en"><title>FE-01 visibility control</title><body>FE-01 visibility control</body></html>';
const loopbackOrigin=value=>{
  assert.match(value,/^http:\/\/127\.0\.0\.1:\d{1,5}$/);
  const port=Number(new URL(value).port);
  assert(Number.isInteger(port)&&port>0&&port<=65535);
  return value;
};
const causalReceiptPath=()=>join(process.env.RUNNER_TEMP,'algovision-fe01-causal.json');
const causalReceipt=()=>({head:process.env.GITHUB_SHA,run:process.env.GITHUB_RUN_ID,attempt:1,controls:['A','A2','B','B2'],bundle:focusBundlePin});
async function checkCausalReceipt() {
  assert(process.env.GITHUB_RUN_ID&&process.env.RUNNER_TEMP,'Missing exact FE-01 run identity');
  assert.deepEqual(JSON.parse(await readFile(causalReceiptPath(),'utf8')),causalReceipt(),'Missing current-run FE-01 qualification');
}

async function runVisibilityArm(arm,url,proxyUrl,root) {
  assert.equal(process.platform,'win32');
  assert(['stock','native'].includes(arm)&&typeof process.send==='function','Qualification subprocess required');
  loopbackOrigin(url);loopbackOrigin(proxyUrl);
  assert.notEqual(url,proxyUrl);
  const exe=await acquiredExecutable();
  if(arm==='stock')assert.equal(sha(readFileSync(playwrightBundlePath())),focusBundlePin.before,'Stock bundle input drift');
  const {chromium}=arm==='stock'?await import('playwright-core'):await importNativeVisibilityPlaywright();
  const before=processSnapshot(exe);
  const profile=await mkdtemp(join(tmpdir(),'r2-fe01-'));
  let ctx;
  const controls=[];
  const targetIds=[];
  try {
    ctx=await chromium.launchPersistentContext(profile,chromiumOptions(exe,proxyUrl));
    await ctx.route('**/*',route=>{
      const request=new URL(route.request().url());
      return ['http:','https:'].includes(request.protocol)&&request.origin!==url?route.abort():route.continue();
    });
    const worker=ctx.serviceWorkers()[0]??await ctx.waitForEvent('serviceworker',{timeout:10000});
    const verifyPage=async(page,check)=>{
      const cdp=await ctx.newCDPSession(page);
      try {
        const {windowId}=await cdp.send('Browser.getWindowForTarget');
        const {targetInfo}=await cdp.send('Target.getTargetInfo');
        assert.equal(targetInfo.type,'page');
        assert.equal(targetInfo.url,page.url());
        assert.match(targetInfo.targetId,/^[a-fA-F0-9]{32}$/);
        targetIds.push(targetInfo.targetId);
        await cdp.send('Browser.setWindowBounds',{windowId,bounds:{windowState:'normal'}});
        assert.equal((await cdp.send('Browser.getVersion')).product.split('/').at(-1),manifest.vis4D.browserVersion);
        securityForFixture(exe,profile,root);
        await page.evaluate(()=>{
          globalThis.fe01Events=[];
          document.addEventListener('visibilitychange',event=>{
            if(fe01Events.length<16)fe01Events.push({hidden:document.hidden,state:document.visibilityState,trusted:event.isTrusted});
          });
        });
        const events=()=>page.evaluate(()=>globalThis.fe01Events);
        const assertEvents=async expected=>assert.deepEqual((await events()).map(x=>[x.hidden,x.state,x.trusted]),expected);
        const hidden=[true,'hidden',true],visible=[false,'visible',true];
        await withNativeVisibilityProbe(page,worker,windowId,'FE-01 fixture '+arm,async({background,foreground,observeBackground})=>{
          assert((await foreground()).document.hidden===false);
          await page.evaluate(()=>{globalThis.fe01Events.length=0;});
          if(check==='stock'){
            await assert.rejects(background,/Native visibility background-verify (?:did not reach the expected state within 3500ms|timed out after \d+(?:\.\d+)?ms)/);
            const a=await observeBackground(false);
            assert.equal(a.document.documentHasFocus,true);
            await assertEvents([]);
            controls.push({id:'A',sample:a});
            await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
            const a2=await observeBackground(false);
            await assertEvents([]);
            controls.push({id:'A2',sample:a2});
          }else{
            if(check==='native'){
              await assert.rejects(()=>observeBackground(true),/Native visibility diagnostic-background-observe (?:did not reach the expected state within 3500ms|timed out after \d+(?:\.\d+)?ms)/);
              await assertEvents([]);
            }
            const b=await background();
            await assertEvents([hidden]);
            if(check==='native'){
              await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:true});
              let shown;
              try {
                shown=await observeBackground(false);
                await assertEvents([hidden,visible]);
              }finally{await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});}
              const restored=await observeBackground(true);
              await assertEvents([hidden,visible,hidden]);
              controls.push({id:'B2',visible:shown,restored});
            }
            await foreground();
            await assertEvents(check==='native'?[hidden,visible,hidden,visible]:[hidden,visible]);
            controls.push({id:'B',check,sample:b,events:await events()});
          }
          await foreground();
        },true);
      }finally{await cdp.detach();}
    };
    const page=ctx.pages()[0]??await ctx.newPage();
    await page.goto('about:blank');
    securityForFixture(exe,profile,root);
    await page.goto(url+'/index.html');
    assert.equal(await page.title(),'FE-01 visibility control');
    await verifyPage(page,arm);
    if(arm==='native'){
      await page.reload();
      await verifyPage(page,'reload');
      const next=await ctx.newPage();
      try {
        await next.goto(url+'/index.html?new-target=1');
        await verifyPage(next,'new-target');
      }finally{await next.close();}
    }
    securityForFixture(exe,profile,root);
  }finally{
    try{await ctx?.close();}
    finally{
      try{await requireNoNewBrowserProcesses(exe,before);}
      finally{await rm(profile,{recursive:true,force:true});}
    }
  }
  process.send({arm,controls,targetIds});
}

// Only the fixture subprocess enables protocol diagnostics. The parent retains
// targeted method, session and target identifiers and discards other traffic.
function visibilityArmEvidence(arm,url,proxyUrl,root) {
  return new Promise((resolve,reject)=>{
    const child=fork(fileURLToPath(import.meta.url),['visibility-arm',arm,url,proxyUrl,root],{
      env:{...process.env,DEBUG:'pw:protocol',DEBUG_COLORS:'0',DEBUG_FILE:''},
      stdio:['ignore','inherit','pipe','ipc'],
    });
    let report,partial='',diagnosticError;
    const sessions=new Map(),focus=[];
    const parse=line=>{
      const at=line.indexOf('{');
      if(at===-1||!/(?:SEND|RECV)/.test(line))return;
      if(!line.includes('"Target.attachedToTarget"')&&!line.includes('"Emulation.setFocusEmulationEnabled"'))return;
      const m=JSON.parse(line.slice(at));
      if(m.method==='Target.attachedToTarget'&&m.params?.targetInfo?.targetId)
        sessions.set(m.params.sessionId,m.params.targetInfo.targetId);
      if(m.method==='Emulation.setFocusEmulationEnabled'&&line.includes('SEND'))
        focus.push({sessionId:m.sessionId,enabled:m.params.enabled});
      assert(sessions.size<=128&&focus.length<=24,'FE-01 diagnostic bounds exceeded');
    };
    child.stderr.setEncoding('utf8');
    child.stderr.on('data',chunk=>{
      if(diagnosticError)return;
      try {
        partial+=chunk;
        const lines=partial.split('\n');partial=lines.pop();
        assert(partial.length<65536,'Unbounded protocol fragment');
        for(const line of lines)parse(line.trim());
      }catch(error){diagnosticError=error;}
    });
    child.on('message',m=>{if(report)diagnosticError=Error('Duplicate FE-01 arm receipt');report=m;});
    child.once('error',reject);
    child.once('close',(code,signal)=>{
      try {
        if(diagnosticError)throw diagnosticError;
        assert.equal(signal,null);assert.equal(code,0,'FE-01 '+arm+' subprocess failed');
        assert.equal(report?.arm,arm,'Missing exact FE-01 arm receipt');
        assert(focus.every(c=>sessions.has(c.sessionId)),'Unattributed focus session');
        const trace=focus.map(c=>({...c,targetId:sessions.get(c.sessionId)}));
        const primary=trace.filter(c=>c.targetId===report.targetIds[0]);
        if(arm==='stock'){
          assert.deepEqual(report.controls.map(c=>c.id),['A','A2']);
          assert.deepEqual(primary.map(c=>c.enabled),[true,false]);
          assert.notEqual(primary[0].sessionId,primary[1].sessionId,'A2 must use a separate session');
        }else{
          assert.deepEqual(report.controls.map(c=>c.id),['B2','B','B','B']);
          assert.deepEqual(report.controls.filter(c=>c.id==='B').map(c=>c.check),['native','reload','new-target']);
          assert.deepEqual(trace.map(c=>[c.targetId,c.enabled]),[[report.targetIds[0],true],[report.targetIds[0],false]]);
          assert.equal(primary[0].sessionId,primary[1].sessionId,'B2 must release its own session handle');
          assert.equal(report.targetIds[0],report.targetIds[1]);assert.notEqual(report.targetIds[0],report.targetIds[2]);
        }
        resolve({...report,trace});
      }catch(error){reject(error);}
    });
  });
}
async function qualifyVisibility(root) {
  assert.equal(process.platform,'win32');await checkout(root);
  assert(process.env.GITHUB_RUN_ID&&process.env.RUNNER_TEMP,'Missing exact FE-01 run identity');
  const directory=await mkdtemp(join(tmpdir(),'r2-fe01-http-'));
  let fixture,proxy;
  try {
    await writeFile(join(directory,'index.html'),visibilityFixture,{flag:'wx'});
    const inventory=await distInventory(directory);
    fixture=await serve(directory,inventory);
    await parity(fixture.url,inventory);
    proxy=await denyProxy();
    assert.equal((await fetch(proxy.url+'/probe',{redirect:'error'})).status,403);
    assert.equal(proxy.denied.length,1);
    for(const arm of ['stock','native']){
      const evidence=await visibilityArmEvidence(arm,fixture.url,proxy.url,root);
      emit('FE01_CAUSAL_ARM',{...evidence,scope:'Disposable fixture; never acceptance evidence'});
    }
  }finally{
    const responses=await Promise.allSettled([
      fixture?new Promise((resolve,reject)=>fixture.server.close(error=>error?reject(error):resolve())):null,
      proxy?.close(),
    ]);
    await rm(directory,{recursive:true,force:true});
    assert(responses.every(r=>r.status==='fulfilled'),'Fixture or proxy cleanup failed');
  }
  await writeFile(causalReceiptPath(),JSON.stringify(causalReceipt()),{flag:'wx'});
  emit('FE01_CAUSAL_SUMMARY',{...causalReceipt(),scope:'A/A2/B/B2; R09 and FA-15 still require qualification'});
}

async function browser(root) {
  requirePin(manifest); await checkout(root);
  const inv=await distInventory(join(root,'dist'));budgets(inv);
  assert.deepEqual(inv,JSON.parse(await readFile(join(process.env.RUNNER_TEMP,'algovision-r2-dist-first.json'),'utf8')));
  const fixtureBytes=await readFile(join(root,'tests/fixtures/r2-reference.json'));assert.equal(sha(fixtureBytes),manifest.referenceFixtureSHA256);
  const fixture=JSON.parse(fixtureBytes);
  assert.equal(fixture.sourceSha256,'31589eb6799ebb798bb9b823d23c8892a2536f7aeac05ef53ba7a6f0b26d8a8c');
  assert.equal(fixture.topics.length,17);assert.equal(fixture.topics.reduce((n,t)=>n+t.stepCount,0),240);
  await checkCausalReceipt();
  const {chromium}=await importNativeVisibilityPlaywright();
  const {server,url}=await serve(join(root,'dist'),inv);const profile=await mkdtemp(join(tmpdir(),'r2-desktop-'));
  const results=[],errors=[];let ctx, proxy, browserExe, beforeProcesses;let totalImages=0, imageBytes=0;const seenFrames=new Set(),seenImages=new Set(),seenOps=new Set(),sourceResults=new Map();
  const op=(id,detail)=>{assert(manifest.operationMatrix.some(o=>o.OP===id));uniqueAdd(seenOps,id);emit('OP_RECEIPT',{id,status:'PASS',scope:'specific runtime assertion',detail});};
  const record=(id,name,status,detail={})=>{const item={id,name,status,...detail};results.push(item);emit('CASE',item);};
  const gate=async(id,name,fn)=>{try{const detail=await fn();record(id,name,'PASS',{scope:detail??null});return true;}catch(e){record(id,name,'FAIL',{error:String(e.message).slice(0,1200),stack:String(e.stack).split('\n').slice(0,6).join('\n').slice(0,1800)});return false;}};
  const nv=(id,name,reason)=>record(id,name,'NOT_VERIFIED',{reason});
  try {
    assert.deepEqual(Object.fromEntries(inv.entries.map(e=>[e.path,{bytes:e.bytes,sha256:e.sha256}])),manifest.vis4C.supplement.dist,'Exact candidate dist mismatch before application');
    await parity(url,inv); record('R10','All dist files vs loopback','PASS',{files:inv.entries.length,totals:inv.totals});
    assert.equal(process.platform,'win32','Windows runtime required');
    browserExe=await acquiredExecutable();
    verifyExecutable(await readFile(browserExe),manifest.vis4C.browserExecutableSHA256);
    assert.deepEqual(manifest.vis4D.approvedTimingTolerance,{minimumFactor:0.75,maximumFactor:1.5,extraMs:80},'Timing tolerance requires explicit approval');
    assert(typeof manifest.vis4D.browserVersion==='string'&&/^\d+\.\d+\.\d+\.\d+$/.test(manifest.vis4D.browserVersion),'Independent browser version pin missing');
    beforeProcesses=processSnapshot(browserExe);
    proxy=await denyProxy();assert.equal((await fetch(proxy.url+'/probe')).status,403);assert.equal(proxy.denied.length,1);
    ctx=await chromium.launchPersistentContext(profile,chromiumOptions(browserExe,proxy.url));
    const page=ctx.pages()[0]??await ctx.newPage();page.setDefaultTimeout(3500);page.setDefaultNavigationTimeout(10000);
    const watchedPages=new WeakSet();
    const watchPage=target=>{if(watchedPages.has(target))return;watchedPages.add(target);
      target.on('pageerror',e=>errors.push({type:'pageerror',message:e.message}));
      target.on('console',e=>{if(['error','warning'].includes(e.type()))errors.push({type:e.type(),message:e.text(),url:e.location().url});});
    };
    ctx.on('page',watchPage);for(const target of ctx.pages())watchPage(target);
    await ctx.route('**/*',async route=>{const target=new URL(route.request().url());if(['http:','https:'].includes(target.protocol)&&target.origin!==url){errors.push({type:'unexpected-external-request',url:target.origin});await route.abort();}else await route.continue();});
    ctx.on('requestfailed',r=>errors.push({type:'requestfailed',url:r.url(),message:r.failure()?.errorText}));
    ctx.on('response',r=>{if(r.status()>=400)errors.push({type:'http',url:r.url(),status:r.status()});});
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
    async function securitySnapshot(){
      const current=ownedBrowser(processSnapshot(browserExe),profile);
      const report=JSON.parse(execFileSync('pwsh',['-NoLogo','-NoProfile','-NonInteractive','-File',join(root,'qa/c4/Test-RendererToken.ps1'),'-BrokerId',String(current.broker.pid),'-RendererIds',current.renderers.map(x=>x.pid).join(',')],{encoding:'utf8',timeout:25000,env:{...process.env,C4_BROWSER_EXE:browserExe,C4_PROFILE:profile}}));
      checkWinTokens(report,current,browserExe);
      const version=(await cdp.send('Browser.getVersion')).product.split('/').at(-1);
      assert.equal(version,manifest.vis4D.browserVersion);verifyExecutable(await readFile(browserExe),manifest.vis4C.browserExecutableSHA256);
      return {version,exeSHA256:manifest.vis4C.browserExecutableSHA256,broker:report.broker,renderers:report.renderers,memberCount:current.members.length};
    }
    // Qualify an empty document before loading any application or running any operation.
    await page.goto('about:blank');
    const preSecurity=await securitySnapshot();emit('VIS4_SECURITY_BEFORE',preSecurity);
    await open(fixture.topics[0]);
    const applicationSecurity=await securitySnapshot();emit('VIS4_SECURITY_APPLICATION',applicationSecurity);
    emit('ENV' ,{browser:await page.evaluate(()=>navigator.userAgent),metrics:await metrics(),headless:false,sandboxConfigured:true});
    record('R01','VIS-4D pre-operation Windows process token','PASS',{scope:'Exact profile, executable, version and sampled renderer identities before operations; not continuous inspection',preSecurity,applicationSecurity});
    const wide=await gate('R09','Real 1440x844 viewport at native 100%',async()=>{await zoom(1);const m=await windowTo(1440,844);assert.equal(m.dpr,1);assert.equal(m.visualScale,1);return m;});
    assert(wide,'Mandatory real desktop viewport unavailable');
    const readiness=await gate('R09','Final pre-operation native zoom and real tab visibility',async()=>{
      const one=await metrics();assert.equal(await zoom(2),2);
      try{await page.waitForFunction(w=>innerWidth<w*.6,one.innerWidth);const two=await metrics();assert.equal(two.outerWidth,one.outerWidth);assert.equal(two.outerHeight,one.outerHeight);assert(Math.abs(two.dpr/one.dpr-2)<.05);assert.equal(two.visualScale,1);}
      finally{await zoom(1);await page.waitForFunction(()=>devicePixelRatio===1&&innerWidth===1440);}
      await withNativeVisibilityProbe(page,worker,windowId,'R09 readiness',async({background,foreground})=>{
        await background();await foreground();
      });
      return {nativeZoom:true,realVisibility:true};
    });assert(readiness,'Mandatory Windows readiness failed');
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
    // VIS-4C supplemental review block; original R01-R10 assertions are preserved.
    {
    const M=manifest.vis4C.supplement, candidate=root, exe=browserExe;
    const topicMap=new Map(M.topics.map(t=>[t.id,t]));
    const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const result=(status,observed,missing=[])=>({status,observed,missing});
    const receipts=[]; // Browser proxy evidence is scoped; OS-wide egress remains unverified.
    async function verifyHTTP(address){
      const actual=Object.fromEntries(inv.entries.map(e=>[e.path,{bytes:e.bytes,sha256:e.sha256}]));
      assert.deepEqual(actual,M.dist,'Exact target dist mismatch');await parity(address,inv);
      assert.equal((await fetch(address+'/unknown-vis4')).status,404);
    }
function luminance(c){return c.map(x=>{const v=x/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);}
function contrast(a,b){const l=[luminance(a),luminance(b)].sort((x,y)=>x-y);return(l[1]+.05)/(l[0]+.05);}
function speedBounds(ms,speed){return ms>=650/speed*.75&&ms<=650/speed*1.5+80;}
    // Observe actual index transitions, including a regression back to the initial index.
    function observePlaybackTransitions(){
      window.__vis4Observer?.disconnect();
      const count=document.querySelector('.r2-step-count');
      const slider=document.querySelector('.r2-slider');
      let previous=Number(slider.value);
      window.__vis4Times=[];
      window.__vis4Observer=new MutationObserver(()=>{
        const next=Number(slider.value);
        if(next===previous)return;
        previous=next;
        window.__vis4Times.push({t:performance.now(),v:next});
      });
      window.__vis4Observer.observe(count,{subtree:true,childList:true,characterData:true});
      return previous;
    }
const p=page, l=s=>p.locator(s), click=s=>l(s).click(), txt=s=>l(s).innerText(), step=()=>l('.r2-slider').inputValue().then(Number), waitTitle=async t=>{await l('.r2-title').filter({hasText:t.name}).waitFor({state:'visible'});assert.equal(await txt('.r2-title'),t.name);assert.equal(new URL(p.url()).hash,'#'+t.route);};
async function fresh(id){const t=topicMap.get(id);await open(t);await waitTitle(t);await click('#r2-run-tab');}
async function menu(name){await click('.r2-topic-picker summary');await l('.r2-topic-menu').getByRole('button',{name,exact:true}).click();}
async function go(id){await menu(topicMap.get(id).name);await waitTitle(topicMap.get(id));await click('#r2-run-tab');}
async function security(){return securitySnapshot();}
    async function run(id,fn){
      emit('VIS4_PROGRESS',{id,state:'RUN'});const started=Date.now();let r;
      try{r=await fn();assert(['PASS_SCOPED','PARTIAL','NOT_VERIFIED','FAIL'].includes(r.status));}
      catch(e){r=result('FAIL',{error:String(e),stack:String(e.stack).slice(0,1800)});}
      const receipt={id,...r,elapsedMs:Date.now()-started,tree:manifest.vis4C.targetTree,qaSHA:process.env.GITHUB_SHA};
      const bytes=Buffer.from(JSON.stringify(receipt));const chunks=bytes.toString('base64').match(/.{1,48000}/g);
      emit('VIS4_FA_RECEIPT',{id,status:r.status,bytes:bytes.length,sha256:sha(bytes),chunks:chunks.length});
      for(let i=0;i<chunks.length;i++)emit('VIS4_FA_CHUNK',{id,index:i,data:chunks[i]});
      receipts.push({id,status:r.status,missing:r.missing??[]});record(id,'VIS-4C supplemental',r.status,{receiptSHA256:sha(bytes)});
    }
await run('FA-02',async()=>{
  const obs=[];
  for(const t of M.topics){
    await fresh('array');
    if(t.id==='graph'){
      // The plain Graph card preserves the active traversal within a document.
      // Use a fresh document to test the default Graph destination.
      await p.reload();
      await waitTitle(topicMap.get('array'));
      assert.equal(await l('#graph-operation').inputValue(),'has-edge','Default Graph operation');
    }
    await menu(t.category==='structures'?'Thư viện cấu trúc':'Thư viện giải thuật');
    const id=t.id;
    const selector=t.category==='structures'?`[data-structure-target="${id}"]`
      :['bfs','dfs'].includes(id)?`[data-dashboard-open="structure:graph:${id}"]`
      :id.endsWith('-sort')?`[data-algorithm="${id.replace('-sort','')}"]`:`[data-search-algorithm="${id.replace('-search','')}"]`;
    const card=l(`${t.category==='structures'?'#structure-panel':'#algorithm-panel'} ${selector}`);
    await card.click();
    await waitTitle(t);
    await fresh(t.id==='array'?'stack':'array');
    await menu('Tìm chủ đề');
    await l('#global-search-query').fill(t.name==='Array (Legacy)'?'Array':t.name);
    const label=['bfs','dfs'].includes(t.id)?'Duyệt đồ thị '+t.name:t.name;
    await l('#global-search-results').getByRole('button',{name:label,exact:true}).click();
    await waitTitle(t);
    obs.push({id,route:t.route});
  }
  await fresh('array');
  await go('stack');
  await p.goBack();
  await waitTitle(topicMap.get('array'));
  await p.goForward();
  await waitTitle(topicMap.get('stack'));
  return result('PASS_SCOPED',obs,['Dashboard complete matrix and invalid routes remain historical scope']);
});
await run('FA-09',async()=>{const boundary=[],groups=[];const sub=async(id,fn)=>{try{const detail=await fn();groups.push({id,status:'PASS_SCOPED',detail});}catch(e){groups.push({id,status:'FAIL',error:String(e),stack:String(e.stack).slice(0,1800)});}emit('VIS4_BOUNDARY',groups.at(-1));};
await sub('legacy-array',async()=>{await fresh('array');await menu('Thao tác tùy chỉnh');await click('#array-reset');const cells=()=>l('#array-visualizer .array-cell-value').allTextContents();const before=await cells();for(const i of [-1,999]){await l('#array-index').fill(String(i));await l('#array-value').fill('97');await click('#array-insert');assert.deepEqual(await cells(),before);assert.equal(await l('#array-status').getAttribute('data-state'),'error');}await l('#array-value').fill('');await click('#array-append');assert.deepEqual(await cells(),before);assert.equal(await l('#array-status').getAttribute('data-state'),'error');
return {before,invalidIndices:[-1,999],emptyRejected:true};});
await sub('dynamic-array',async()=>{await fresh('dynamic-array');await menu('Thao tác tùy chỉnh');await click('#array-dynamic-reset');for(let i=0;i<64;i++){await l('#array-dynamic-value').fill(String(i));await click('#array-dynamic-form button[type=submit]');}assert.equal(await txt('#array-dynamic-size'),'64');assert.equal(await txt('#array-dynamic-capacity'),'64');assert.equal(await txt('#array-dynamic-copies'),'62');const slots=await l('#array-dynamic-slots .array-cell-value').allTextContents();assert.deepEqual(slots,Array.from({length:64},(_,i)=>String(i)));await l('#array-dynamic-value').fill('999');await click('#array-dynamic-form button[type=submit]');assert.deepEqual(await l('#array-dynamic-slots .array-cell-value').allTextContents(),slots);assert.match(await txt('#array-dynamic-status'),/64/);

return {size:64,capacity:64,copies:62};});
for(const cfg of [{id:'stack',action:'pop',query:'peek',cell:'stack-cell-value',error:'is-error'},{id:'queue',action:'dequeue',query:'front',cell:'queue-cell-value',error:'is-error'}]){await sub(cfg.id+'-underflow',async()=>{
  await fresh(cfg.id);await menu('Thao tác tùy chỉnh');await click(`#${cfg.id}-reset`);const nodes=l(`#${cfg.id}-visualizer .${cfg.cell}`);assert.equal(await nodes.count(),3);for(let i=0;i<3;i++)await click(`#${cfg.id}-${cfg.action}`);assert.equal(await nodes.count(),0);for(const action of [cfg.action,cfg.query]){await click(`#${cfg.id}-${action}`);assert.equal(await nodes.count(),0);assert(await l(`#${cfg.id}-status`).evaluate(e=>e.classList.contains('is-error')));}boundary.push({id:cfg.id,empty:true});
});}
await sub('linked-list-underflow',async()=>{await fresh('linked-list');await menu('Thao tác tùy chỉnh');await click('#linked-list-reset');const list=l('#linked-list-visualizer .linked-list-node-value');for(let i=0;i<3;i++){await l('#linked-list-index').fill('0');await click('#linked-list-remove');}assert.equal(await list.count(),0);await click('#linked-list-remove');assert.equal(await list.count(),0);assert.equal(await l('#linked-list-status').getAttribute('data-type'),'error');boundary.push({id:'linked-list',empty:true});
});
for(const cfg of [{id:'static-array',mode:'static',input:'index',invalid:['-1','5']},{id:'matrix',mode:'matrix',input:'row',invalid:['-1','2']}]){await sub(cfg.id+'-invalid-index',async()=>{
  await fresh(cfg.id);await menu('Thao tác tùy chỉnh');await click(`#array-${cfg.mode}-form [type=reset]`);const nodes=l(`#array-${cfg.mode} .array-cell-value`),saved=await nodes.allTextContents();assert(saved.length);if(cfg.mode==='matrix')await l('#array-matrix-column').fill('0');for(const v of cfg.invalid){await l(`#array-${cfg.mode}-${cfg.input}`).fill(v);await click(`#array-${cfg.mode}-form [value=access]`);assert.equal(await l(`#array-${cfg.mode}-status`).getAttribute('data-state'),'error');assert.deepEqual(await nodes.allTextContents(),saved);}boundary.push({id:cfg.id,invalid:cfg.invalid});
});}
for(const cfg of [{id:'bst',input:'value',count:'node-count',invalid:['','0','100','1.5']},{id:'hash-table',input:'key',count:'entry-count',invalid:['','-1','100','1.5']}]){await sub(cfg.id+'-invalid-input',async()=>{
  await fresh(cfg.id);await menu('Thao tác tùy chỉnh');await click(`#${cfg.id}-clear`);await l(`#${cfg.id}-operation`).selectOption('insert');assert.equal(await txt(`#${cfg.id}-${cfg.count}`),'0');for(const v of cfg.invalid){await l(`#${cfg.id}-${cfg.input}`).fill(v);await click(`#${cfg.id}-apply`);assert(await l(`#${cfg.id}-input-error`).isVisible());assert.equal(await txt(`#${cfg.id}-${cfg.count}`),'0');}boundary.push({id:cfg.id,invalid:cfg.invalid});
});}
await sub('bst-capacity',async()=>{await fresh('bst');await menu('Thao tác tùy chỉnh');await click('#bst-clear');await l('#bst-operation').selectOption('insert');for(let n=1;n<=15;n++){await l('#bst-value').fill(String(n));await click('#bst-apply');await finish('bst');assert.equal(await txt('#bst-node-count'),String(n));}await l('#bst-value').fill('15');await click('#bst-apply');await finish('bst');assert.equal(await txt('#bst-result'),'15 đã tồn tại');assert.equal(await txt('#bst-node-count'),'15');await l('#bst-value').fill('16');await click('#bst-apply');assert(await l('#bst-input-error').isVisible());assert.equal(await txt('#bst-node-count'),'15');boundary.push({id:'bst',max:15,duplicate:15,overflow:16});
});
await sub('hash-table-capacity',async()=>{await fresh('hash-table');await menu('Thao tác tùy chỉnh');await l('#hash-table-strategy').selectOption('probing');await l('#hash-table-capacity').selectOption('5');await click('#hash-table-clear');await l('#hash-table-operation').selectOption('insert');for(let n=0;n<5;n++){await l('#hash-table-key').fill(String(n));await click('#hash-table-apply');await finish('hash-table');assert.equal(await txt('#hash-table-entry-count'),String(n+1));}await l('#hash-table-key').fill('4');await click('#hash-table-apply');await finish('hash-table');assert.equal(await txt('#hash-table-result'),'4 đã tồn tại');assert.equal(await txt('#hash-table-entry-count'),'5');await l('#hash-table-key').fill('5');await click('#hash-table-apply');await finish('hash-table');assert.equal(await txt('#hash-table-result'),'Bảng đầy');assert.equal(await txt('#hash-table-entry-count'),'5');boundary.push({id:'hash-table',strategy:'probing',max:5,duplicate:4,overflow:5});
});
await sub('graph-drag',async()=>{await fresh('graph');await menu('Thao tác tùy chỉnh');await l('#graph-kind').selectOption('undirected');await l('#graph-operation').selectOption('has-edge');await click('#graph-clear');for(let i=0;i<3;i++)await click('#graph-add-vertex');const svg=l('#graph-svg');const snapshot=()=>svg.evaluate(s=>({vertices:[...s.querySelectorAll('.graph-vertex')].map(v=>{const t=v.querySelector('.graph-vertex-label');return {id:v.dataset.id,label:v.dataset.label,x:Number(t.getAttribute('x')),y:Number(t.getAttribute('y'))};}),edges:[...s.querySelectorAll('.graph-edge')].map(e=>({from:e.dataset.from,to:e.dataset.to,d:e.getAttribute('d')}))}));const init=await snapshot();assert.deepEqual(init.vertices.map(v=>v.label),['A','B','C']);const [a,b,c]=init.vertices.map(v=>v.id);const pair=async(x,y)=>{await l('#graph-source').selectOption(x);await l('#graph-target').selectOption(y);};await pair(a,b);await click('#graph-add-edge');await pair(b,c);await click('#graph-add-edge');await pair(a,a);await click('#graph-add-edge');const base=await snapshot();assert.equal(base.edges.length,2);const drag=async(id,x,y,steps=12)=>{await svg.locator(`.graph-vertex[data-id="${id}"] .graph-vertex-box`).scrollIntoViewIfNeeded();const g=await svg.evaluate((s,{id,x,y})=>{const label=s.querySelector(`.graph-vertex[data-id="${id}"] .graph-vertex-label`),m=s.getScreenCTM();const pt=(x,y)=>new DOMPoint(x,y).matrixTransform(m);const start=pt(Number(label.getAttribute('x')),Number(label.getAttribute('y'))),end=pt(x,y);return {start:{x:start.x,y:start.y},end:{x:end.x,y:end.y},hit:document.elementFromPoint(start.x,start.y)?.closest('.graph-vertex')?.dataset.id,visible:end.x>=0&&end.x<innerWidth&&end.y>=0&&end.y<innerHeight};},{id,x,y});assert.equal(g.hit,id);assert(g.visible,'Target outside viewport');await svg.evaluate(s=>{window.__vis4PointerController?.abort();window.__vis4PointerController=new AbortController();window.__vis4Pointer=[];for(const t of ['pointerdown','pointermove','pointerup','pointercancel'])s.addEventListener(t,e=>window.__vis4Pointer.push({type:t,trusted:e.isTrusted,buttons:e.buttons}),{capture:true,passive:true,signal:window.__vis4PointerController.signal});});await p.mouse.move(g.start.x,g.start.y);await p.mouse.down();try{await p.mouse.move(g.end.x,g.end.y,{steps});}finally{await p.mouse.up();}const events=await p.evaluate(()=>{window.__vis4PointerController.abort();return window.__vis4Pointer;});assert(events.length>=3&&events.every(e=>e.trusted));assert(events.some(e=>e.type==='pointerdown')&&events.some(e=>e.type==='pointerup')&&!events.some(e=>e.type==='pointercancel'));return {geometry:g,events};};
const target=base.vertices.find(v=>v.id===b);// Single trusted pointer move: intermediate legal positions must not be mistaken for collision acceptance.
const collision=await drag(a,target.x,target.y,1);const collided=await snapshot();assert.deepEqual(collided,base,'Collision must leave graph unchanged');const start=base.vertices.find(v=>v.id===a);const clamp=await drag(a,20,start.y,1);const clamped=await snapshot();const moved=clamped.vertices.find(v=>v.id===a);assert(Math.abs(moved.x-35)<=2&&Math.abs(moved.y-start.y)<=2,'Graph clamp did not hold');assert.deepEqual(clamped.vertices.filter(v=>v.id!==a),base.vertices.filter(v=>v.id!==a));assert.deepEqual(clamped.edges.map(e=>[e.from,e.to]),base.edges.map(e=>[e.from,e.to]));assert(clamped.edges.some((e,i)=>[e.from,e.to].includes(a)&&e.d!==base.edges[i].d));return {base,collision,collided,clamp,clamped};});
exact(groups.map(g=>g.id),["legacy-array", "dynamic-array", "stack-underflow", "queue-underflow", "linked-list-underflow", "static-array-invalid-index", "matrix-invalid-index", "bst-invalid-input", "hash-table-invalid-input", "bst-capacity", "hash-table-capacity", "graph-drag"]);return result(groups.some(g=>g.status==='FAIL')?'FAIL':'PARTIAL',{boundary,groups},['Remaining exhaustive custom-input, duplicate and capacity combinations need independent review']);});
await run('FA-11',async()=>{
  await fresh('bubble-sort');
  const data=[];
  for(const speed of [.5,1,2,4]){
    await click('.r2-reset');
    await click('.r2-topic-picker summary');
    await l('.r2-speed').selectOption(String(speed));
    await click('.r2-topic-picker summary');
    try{
      assert.equal(await p.evaluate(observePlaybackTransitions),0,'Playback must start at the reset index');
      await click('.r2-play');
      await p.waitForFunction(()=>window.__vis4Times.length>=4,{},{timeout:15000});
      await click('.r2-play');
      const times=await p.evaluate(()=>{window.__vis4Observer.disconnect();return window.__vis4Times;});
      assert(times.length>=4);
      assert.deepEqual(times.slice(0,4).map(x=>x.v),[1,2,3,4]);
      const diffs=times.slice(1,4).map((x,i)=>x.t-times[i].t);
      assert(diffs.every(x=>speedBounds(x,speed)),JSON.stringify({speed,diffs}));
      const n=await step();
      await delay(1400);
      assert.equal(await step(),n);
      data.push({speed,expectedMs:650/speed,diffs,times});
    }finally{
      await p.evaluate(()=>window.__vis4Observer?.disconnect());
      if(await txt('.r2-play')==='Tạm dừng')await click('.r2-play');
    }
  }
  return result('PARTIAL',data,['Three consecutive intervals per speed and pause sampled; full scheduler jitter distribution not measured']);
});
await run('FA-15',async()=>{
  await fresh('bubble-sort');await click('.r2-reset');await click('.r2-topic-picker summary');await l('.r2-speed').selectOption('0.5');await p.keyboard.press('Escape');
  try{
    return await withNativeVisibilityProbe(p,worker,windowId,'FA-15 lifecycle',async({background,foreground})=>{
      await p.evaluate(()=>{window.__vis4VisibilityController?.abort();window.__vis4VisibilityController=new AbortController();window.__vis4Visibility=[];document.addEventListener('visibilitychange',()=>window.__vis4Visibility.push({hidden:document.hidden,index:Number(document.querySelector('.r2-slider').value),t:performance.now()}),{signal:window.__vis4VisibilityController.signal});});
      await click('.r2-play');await p.waitForFunction(()=>Number(document.querySelector('.r2-slider').value)===1);
      await background();
      const event=await p.evaluate(()=>window.__vis4Visibility.find(x=>x.hidden));assert(event&&event.index<4,'Missing timely real visibility transition');
      const n=await step();assert.equal(n,event.index);await delay(2800);assert.equal(await step(),n);
      await foreground();assert.equal(await txt('.r2-play'),'Phát');assert.equal(await step(),n);
      return result('PASS_SCOPED',{hidden:true,index:n,event,events:await p.evaluate(()=>window.__vis4Visibility)});
    });
  }finally{
    await p.evaluate(()=>window.__vis4VisibilityController?.abort());
    if(await txt('.r2-play')!=='Phát')await click('.r2-play');
    await click('.r2-topic-picker summary');await l('.r2-speed').selectOption('1');await p.keyboard.press('Escape');
  }
});
await run('FA-16',async()=>{const q=await ctx.newPage();const observations=[];try{
  await q.addInitScript(timerLedgerInit);await q.goto(url+'/#/algorithms/bubble-sort');await q.locator('.r2-title').waitFor({state:'visible'});
  const inventory=()=>q.evaluate(()=>window.__vis4TimerInventory());const c=await ctx.newCDPSession(q);try{
  const listeners=async()=>{const counts={};for(const [key,expression] of Object.entries({document:'document',window:'window',fonts:'document.fonts'})){const o=await c.send('Runtime.evaluate',{expression,objectGroup:'vis4-lifecycle'});assert(o.result.objectId);const data=await c.send('DOMDebugger.getEventListeners',{objectId:o.result.objectId});counts[key]=data.listeners.map(x=>`${x.type}:${x.scriptId}:${x.lineNumber}:${x.columnNumber}:${x.useCapture}`).sort();}await c.send('Runtime.releaseObjectGroup',{objectGroup:'vis4-lifecycle'});return counts;};
  await q.locator('.r2-reset').click();const initial=await inventory(), initialListeners=await listeners();
  for(let i=0;i<5;i++){
    await q.locator('.r2-reset').click();await q.locator('.r2-play').click();assert((await inventory()).some(t=>t.kind==='setTimeout'&&t.delay===650),'Application scheduler not observed');
    await q.locator('#r2-know-tab').click();assert.deepEqual(await inventory(),initial,'Timer leak on knowledge switch');
    await q.locator('#r2-run-tab').click();await q.locator('.r2-reset').click();await q.locator('.r2-play').click();
    await q.locator('.r2-topic-picker summary').click();await q.locator('.r2-topic-menu').getByRole('button',{name:'Stack',exact:true}).click();assert.deepEqual(await inventory(),initial,'Timer leak on topic switch');
    await q.locator('.r2-topic-picker summary').click();await q.locator('.r2-topic-menu').getByRole('button',{name:'Bubble Sort',exact:true}).click();assert.deepEqual(await listeners(),initialListeners,'Global listener accumulation');
    const n=await q.locator('.r2-slider').inputValue();await delay(750);assert.equal(await q.locator('.r2-slider').inputValue(),n);observations.push({index:n,timers:await inventory(),listeners:await listeners()});
  }return result('PARTIAL',{initial,initialListeners,observations},['Instrumented page only; route switch is not a true application unmount, non-timer resources and detached node listeners not fully accounted']);
  }finally{await c.detach();}}finally{await q.close();}});
await run('FA-17',async()=>{const c=await ctx.newCDPSession(p);const obs=[];try{await c.send('DOM.enable');await c.send('CSS.enable');for(const t of M.topics){await fresh(t.id);for(const tab of ['run','know']){await click('#r2-'+tab+'-tab');if(tab==='run'){await goStep(1);await verifyStep(fixture.topics.find(x=>x.id===t.id),1);assert.equal(await txt('.r2-play'),'Phát');}await p.evaluate(()=>document.fonts.ready.then(()=>true));const doc=(await c.send('DOM.getDocument')).root.nodeId;const selectors=tab==='run'?['.r2-title','.r2-subtitle','.r2-narration','.r2-code-text']:['.r2-definition p','.r2-example p','.r2-complexity dd'];for(const selector of selectors){const nodes=(await c.send('DOM.querySelectorAll',{nodeId:doc,selector})).nodeIds;assert(nodes.length);for(const nodeId of nodes){const fonts=(await c.send('CSS.getPlatformFontsForNode',{nodeId})).fonts;assert(fonts.length,selector);const resolved=await c.send('DOM.resolveNode',{nodeId});const style=await c.send('Runtime.callFunctionOn',{objectId:resolved.object.objectId,functionDeclaration:'function(){const c=getComputedStyle(this);return {weight:c.fontWeight,family:c.fontFamily,text:this.textContent};}',returnByValue:true});obs.push({id:t.id,tab,selector,fonts,style:style.result.value});}}} }const fallback=obs.flatMap(x=>x.fonts.filter(f=>!f.isCustomFont||!/(Inter|Noto Sans Mono)/i.test(f.familyName)).map(f=>({id:x.id,tab:x.tab,selector:x.selector,font:f.familyName,glyphCount:f.glyphCount})));assert(obs.every(x=>Number.isFinite(Number(x.style.weight))&&x.style.text.trim().length));const plan=manifest.fe05.fa17;const nodeComparison=compareHistoricalNodes(plan,obs);const probes=await collectFA17Probes(p,c,plan.symbolProbes);const probeComparison=compareIsolatedProbes(plan,probes);const missing=['Per-node platform font inventory flags non-custom or unexpected family; exact glyph-to-font mapping and approved weight matrix remain open',...(fallback.length?['Observed unexpected or non-custom font usage requires independent disposition']:[])];return result(nodeComparison.status==='PASS_SCOPED'&&probeComparison.status==='PASS_SCOPED'&&!fallback.length?'PARTIAL':'FAIL',{obs,fallback,nodeComparison,probes,probeComparison},missing);}finally{await c.detach();}});
await run('FA-18',async()=>{const obs=[];await fresh('array');for(const mode of ['light','dark']){await p.emulateMedia({colorScheme:mode});for(const t of M.topics){await fresh(t.id);for(const tab of ['run','know']){await click('#r2-'+tab+'-tab');const items=await p.evaluate(()=>[...document.querySelectorAll('.r2-shell h1,.r2-shell h2,.r2-shell p,.r2-code-text,.r2-complexity dt,.r2-complexity dd')].filter(e=>e.getClientRects().length&&e.textContent.trim()).map(e=>{const c=getComputedStyle(e);let bg=e;while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;return {tag:e.tagName,text:e.textContent.slice(0,100),fg:c.color,bg:bg?getComputedStyle(bg).backgroundColor:'unknown',size:parseFloat(c.fontSize),weight:parseInt(c.fontWeight)};}));assert(items.length);for(const x of items){const rgb=s=>/^rgb\((\d+), (\d+), (\d+)\)$/.exec(s)?.slice(1).map(Number);const a=rgb(x.fg),b=rgb(x.bg);if(a&&b){x.ratio=contrast(a,b);x.required=x.size>=24||x.size>=18.667&&x.weight>=700?3:4.5;assert(x.ratio>=x.required,JSON.stringify(x));}else x.notVerified=true;}obs.push({id:t.id,mode,tab,items});}}}const tokens=[];for(const mode of ['light','dark']){await p.emulateMedia({colorScheme:mode});await fresh('array');await goStep(fixture.topics.find(t=>t.id==='array').referenceStep);await p.evaluate(()=>document.fonts.ready);const data=await p.evaluate(()=>{const shell=document.querySelector('.r2-shell'),c=getComputedStyle(shell),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});canvas.width=canvas.height=1;const rgba=v=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=v;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data];};const keys=['bg','surface','text','muted','primary','border','code','code-text','code-muted','active','active-edge','narration','example','focus'];return {values:Object.fromEntries(keys.map(k=>[k,c.getPropertyValue('--r2-'+k).trim()])),focus:rgba(c.getPropertyValue('--r2-focus').trim()),bg:rgba(c.backgroundColor),chips:[...document.querySelectorAll('.r2-scene [data-status-chip]')].map(e=>{const r=e.getBBox();const bg=e.previousElementSibling;const b=bg.getBBox();return {x:r.x,y:r.y,w:r.width,h:r.height,label:e.textContent,background:{x:b.x,y:b.y,w:b.width,h:b.height},tag:bg.localName};})};});assert(Object.values(data.values).every(Boolean));assert.equal(data.focus[3],255);assert.equal(data.bg[3],255);data.focusRatio=contrast(data.focus.slice(0,3),data.bg.slice(0,3));assert(data.focusRatio>=3);assert.equal(data.chips.length,1,'Expected Array reference chip');assert.equal(data.chips[0].label,'Đã chèn');assert(data.chips.every(c=>c.w>0&&c.h>0&&c.tag==='rect'&&c.background.w>0&&c.background.h>0&&c.x>=c.background.x&&c.x+c.w<=c.background.x+c.background.w+1&&c.y>=c.background.y-1&&c.y+c.h<=c.background.y+c.background.h+1));tokens.push({mode,...data});}return result('PARTIAL',{obs,tokens},['Focus token against shell background checked; all non-text controls, alpha/gradient compositing and exhaustive chip geometry remain open']);});
await run('FA-20',async()=>{const obs=[];for(const mode of ['no-preference','reduce']){await p.emulateMedia({reducedMotion:mode});await fresh('bubble-sort');await click('.r2-reset');await click('.r2-play');await p.waitForFunction(()=>Number(document.querySelector('.r2-slider').value)>0);const a=await p.evaluate(()=>({reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,animations:document.getAnimations().map(a=>({state:a.playState,duration:a.effect?.getTiming().duration,tag:a.effect?.target?.tagName}))}));assert.equal(a.reduced,mode==='reduce');await click('.r2-play');obs.push({mode,...a});}return result('PARTIAL',obs,['Full custom swap and transition sampling over time not implemented']);});
await run('FA-21',async()=>{await fresh('array');const obs=[];await p.keyboard.press('Tab');for(let i=0;i<20;i++){const e=await p.evaluate(()=>{const x=document.activeElement;const c=getComputedStyle(x);return {tag:x.tagName,id:x.id,cls:String(x.className),text:x.textContent.trim().slice(0,80),label:x.getAttribute('aria-label'),outline:c.outlineStyle,outlineWidth:c.outlineWidth,boxShadow:c.boxShadow,visible:!!x.getClientRects().length};});assert(e.visible);obs.push(e);await p.keyboard.press('Tab');}const c=await ctx.newCDPSession(p);try{const ax=await c.send('Accessibility.getFullAXTree');const named=ax.nodes.filter(n=>!n.ignored&&['button','slider','tab','link'].includes(n.role?.value));assert(named.length);assert(named.every(n=>n.name?.value?.trim()));await l('.r2-reset').click();await l('#r2-run-tab').focus();await p.keyboard.press('End');assert.equal(await l('#r2-know-tab').getAttribute('aria-selected'),'true');await p.keyboard.press('Home');assert.equal(await l('#r2-run-tab').getAttribute('aria-selected'),'true');await l('.r2-slider').focus();await p.keyboard.press('End');assert.equal(await l('.r2-slider').inputValue(),await l('.r2-slider').getAttribute('max'));await p.keyboard.press('Home');assert.equal(await step(),0);assert.equal(await l('.r2-narration').getAttribute('role'),'status');assert.equal(await l('.r2-narration').getAttribute('aria-live'),'polite');assert.equal(await l('.r2-narration').getAttribute('aria-atomic'),'true');return result('PARTIAL',{focus:obs,ax:named.map(n=>({role:n.role.value,name:n.name.value})),keyboard:'tabs and range endpoints verified',liveRegion:'status/polite/atomic'},['Actual screen reader, full focus traversal across 34 views and actual indicator contrast remain open']);}finally{await c.detach();}});
await run('FA-23',async()=>{const sw=ctx.serviceWorkers().find(w=>w.url().startsWith('chrome-extension://'))||await ctx.waitForEvent('serviceworker',{timeout:10000}).catch(()=>null);if(!sw)return result('NOT_VERIFIED',{},['Native zoom extension not available']);await fresh('array');const zoom=async factor=>sw.evaluate(async({url,factor})=>{const ts=await chrome.tabs.query({});const t=ts.find(t=>t.url?.startsWith(url+'/'));if(!t)throw Error('Loopback tab missing');await chrome.tabs.setZoom(t.id,factor);return await chrome.tabs.getZoom(t.id);},{url,factor});const before=await p.evaluate(()=>({w:innerWidth,dpr:devicePixelRatio,scale:visualViewport.scale,outerW:outerWidth,outerH:outerHeight}));assert.equal(before.scale,1);assert.equal(await zoom(2),2);const data=[];try{await p.waitForFunction(b=>Math.abs(devicePixelRatio/b.dpr-2)<.1,before);for(const t of M.topics){await fresh(t.id);for(const tab of ['run','know']){await click('#r2-'+tab+'-tab');assert.equal(await zoom(2),2);const m=await p.evaluate(()=>({w:innerWidth,dpr:devicePixelRatio,scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,scale:visualViewport.scale,outerW:outerWidth,outerH:outerHeight}));assert.equal(m.outerW,before.outerW);assert.equal(m.outerH,before.outerH);assert.equal(m.scale,1);assert(m.scroll<=m.client+1);assert(Math.abs(m.dpr/before.dpr-2)<.1);const control=tab==='run'?'.r2-next':'.r2-example button';if(tab==='run')await click('.r2-reset');await click(control);const targets=l(`#r2-${tab}-panel button:visible, #r2-${tab}-panel input:visible, .r2-tabs button:visible, .r2-topic-picker summary:visible`);const controls=[];for(const el of await targets.all()){await el.scrollIntoViewIfNeeded();const box=await el.boundingBox();assert(box&&box.width>0&&box.height>0);const visibility=await el.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);return {text:(e.getAttribute('aria-label')||e.textContent||'').trim(),disabled:e.disabled===true,hit:hit===e||e.contains(hit),x,y};});if(!visibility.disabled)assert(visibility.hit,JSON.stringify(visibility));controls.push(visibility);}assert(controls.length);data.push({id:t.id,tab,...m,controls});}}assert.equal(data.length,34);return result('PARTIAL',{before,data},['Native 200% scoped no horizontal overflow and control action; manual content clipping, complete control access and zoom chrome evidence remain open']);}finally{assert.equal(await zoom(1),1);}});
await run('FA-25',async()=>{const s=await security();await verifyHTTP(url);assert.equal(errors.length,0,JSON.stringify(errors));return result('PARTIAL',{tokens:s,errors,proxyDenied:proxy.denied,preOperation:preSecurity,applicationSecurity},['OS-wide egress and continuous renderer token verification are not proven; cleanup is recorded after context close']);});
    exact(receipts.map(r=>r.id),manifest.vis4C.remaining);
    emit('VIS4_SUPPLEMENT_SUMMARY',{receipts,verdict:'HOLD MERGE'});
    const code=qualificationExit(receipts,manifest.vis4C.remaining,manifest.activation.approvedPartialScopes);if(code)process.exitCode=code;emit('VIS4_EXIT_POLICY',{code,scope:'technical execution only; HOLD MERGE'});
    }
    nv('R11','Protected exact Preview','No Preview request or bypass in this QA run.');nv('R12','Owner acceptance','Separate explicit owner approval required.');
    await gate('R10','Scoped browser console and network errors',async()=>{assert.deepEqual(errors,[]);return {errors:0};});
  }catch(e){record('ENV','Browser setup or unexpected failure','FAIL',{error:String(e.message).slice(0,1200)}); }finally{
    const cleanup=[];
    try{await ctx?.close();}catch(e){cleanup.push('Context close: '+String(e));}
    try{if(browserExe&&beforeProcesses){const baseline=new Set(beforeProcesses.map(identityKey));let remaining=[];for(let i=0;i<20;i++){remaining=processSnapshot(browserExe).filter(x=>!baseline.has(identityKey(x)));if(!remaining.length)break;await new Promise(ok=>setTimeout(ok,500));}assert.equal(remaining.length,0,'New browser process identities remain');emit('VIS4_PROCESS_CLEANUP',{status:'PASS_SCOPED',scope:'Exact executable process inventory',remaining:remaining.length});}else cleanup.push('Process inventory not qualified');}catch(e){cleanup.push(String(e));}
    try{await proxy?.close();}catch(e){cleanup.push('Proxy close: '+String(e));}
    try{await new Promise(ok=>server.close(ok));}catch(e){cleanup.push('Server close: '+String(e));}
    try{await rm(profile,{recursive:true,force:true});}catch(e){cleanup.push('Profile removal: '+String(e));}
    record('FA-25','VIS-4D cleanup',cleanup.length?'FAIL':'PASS_SCOPED',{scope:'Context, proxy, server, profile and sampled executable process identities',issues:cleanup});
  }
  emit('SUMMARY',{results,images:totalImages,imageBytes,verdict:'HOLD MERGE',visualAcceptance:'NOT_VERIFIED'});
  if(results.some(r=>r.status==='FAIL'))process.exitCode=1;else if(totalImages!==34||seenImages.size!==34||seenFrames.size!==240||seenOps.size!==40||sourceResults.size!==240||results.filter(r=>r.name==='VIS-4C supplemental').length!==11)process.exitCode=2;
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
  const m=structuredClone(manifest);
  check('pinned manifest accepted',()=>requirePin(m));
  check('missing receipt rejected',()=>{const bad=structuredClone(m);bad.candidate.prePublishReceiptSHA256=null;assert.throws(()=>requirePin(bad));});
  check('wrong parent rejected',()=>{const bad=structuredClone(m);bad.candidate.soleParent='a'.repeat(40);assert.throws(()=>requirePin(bad));});
  check('wrong LAB-2 ancestry rejected',()=>{const bad=structuredClone(m);bad.fe05.previousProduction.soleParent='a'.repeat(40);assert.throws(()=>requirePin(bad));});
  check('wrong correction scope rejected',()=>{const bad=structuredClone(m);bad.fe05.productionCorrectionPaths.M.pop();assert.throws(()=>requirePin(bad));});
  check('wrong historical observation count rejected',()=>{const bad=structuredClone(m);bad.fe05.fa17.comparisonRows.pop();assert.throws(()=>requirePin(bad));});
  check('wrong publication receipt rejected',()=>{const bad=structuredClone(m);bad.candidate.prePublishReceiptSHA256='a'.repeat(64);assert.throws(()=>requirePin(bad));});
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
  {const plan=m.fe05.fa17;
const hist=()=>plan.comparisonRows.map(r=>({id:r.topic,tab:r.tab,selector:r.selector,style:{text:r.text,family:r.computedFamily,weight:String(r.weight)},fonts:structuredClone(r.historicalFonts)}));
// Synthetic inputs exercise comparator policy only; never report them as browser evidence.
const font=(family,glyphCount)=>({familyName:family,postScriptName:family.replaceAll(' ','-')+'-Synthetic',isCustomFont:true,glyphCount});
const clean=()=>plan.comparisonRows.map(r=>({id:r.topic,tab:r.tab,selector:r.selector,style:{text:r.text,family:r.computedFamily,weight:String(r.weight)},fonts:[font(r.expectedFamily,r.historicalGlyphCount)]}));
const probes=()=>plan.symbolProbes.map(r=>({...r,computedFamily:r.family,computedWeight:String(r.weight),fonts:[font(r.family,1)]}));
check('actual historical receipt is rejected: exact 31 flagged nodes and 39 glyphs',()=>{const r=compareHistoricalNodes(plan,hist());assert.equal(r.status,'FAIL');assert.equal(r.matchedNodes,233);assert.equal(r.flaggedNodes,31);assert.equal(r.flaggedGlyphs,39);assert.equal(r.newFallbackNodes,0);assert.equal(r.observedGlyphs,7143)});
check('synthetic clean control passes only scoped node comparison',()=>{const r=compareHistoricalNodes(plan,clean());assert.equal(r.status,'PASS_SCOPED');assert.equal(r.matchedNodes,233);assert.equal(r.flaggedGlyphs,0)});
check('new fallback on historically clean node fails',()=>{const a=clean();a[0].fonts[0].isCustomFont=false;const r=compareHistoricalNodes(plan,a);assert.equal(r.status,'FAIL');assert.equal(r.newFallbackNodes,1)});
check('wrong custom family fails even when custom flag is true',()=>{const a=clean();a[0].fonts[0].familyName='Noto Sans Mono';assert.equal(compareHistoricalNodes(plan,a).status,'FAIL')});
check('missing or extra node cannot pass',()=>{const a=clean();a.pop();assert.equal(compareHistoricalNodes(plan,a).status,'FAIL');const b=clean();b.push(b[0]);assert.equal(compareHistoricalNodes(plan,b).status,'FAIL')});
check('changed text fails',()=>{const a=clean();a[0].style.text+=' ';assert.equal(compareHistoricalNodes(plan,a).status,'FAIL')});
check('changed computed weight fails',()=>{const a=clean();a[0].style.weight='600';assert.equal(compareHistoricalNodes(plan,a).status,'FAIL')});
check('changed computed fallback stack fails',()=>{const a=clean();a[0].style.family='Inter, serif';assert.equal(compareHistoricalNodes(plan,a).status,'FAIL')});
check('glyph count drift needs disposition',()=>{const a=clean();a[0].fonts[0].glyphCount++;assert(compareHistoricalNodes(plan,a).findings.some(x=>x.reason==='glyph_count_changed_requires_disposition'))});
check('empty, invalid or zero glyph records fail',()=>{for(const fonts of [[],null,[font('Inter',0)],[font('Inter',1.2)],[{...font('Inter',14),postScriptName:''}]]){const a=clean();a[0].fonts=fonts;assert.equal(compareHistoricalNodes(plan,a).status,'FAIL')}});
check('synthetic 12 isolated probes pass scoped comparison',()=>{const r=compareIsolatedProbes(plan,probes());assert.equal(r.status,'PASS_SCOPED');assert.equal(r.matchedProbes,12)});
check('isolated probe non-custom font, wrong family or wrong weight fails',()=>{for(const mutate of [a=>a[0].fonts[0].isCustomFont=false,a=>a[0].fonts[0].familyName='Consolas',a=>a[0].computedWeight='300']){const a=probes();mutate(a);assert.equal(compareIsolatedProbes(plan,a).status,'FAIL')}});
check('isolated probe count and identity fail closed',()=>{const a=probes();a.pop();assert.equal(compareIsolatedProbes(plan,a).status,'FAIL');const b=probes();b[0].text='X';assert.equal(compareIsolatedProbes(plan,b).status,'FAIL');const c=probes();c[0].fonts[0].glyphCount=2;assert.equal(compareIsolatedProbes(plan,c).status,'FAIL')});

  }
  emit('SELF_TEST_SUMMARY',{pass:n,fail:0,scope:'preflight/allowlist/budget, FA-17 comparator controls and real loopback fixture; no browser runtime'});
}

async function hardeningSelfTest(){
 let n=0;const check=(name,fn)=>{fn();n++;emit('VIS4D_SELF_TEST',{name,status:'PASS'});};
 const exe='C:\\QA\\chrome.exe',profile='C:\\QA\\profile';const mk=(pid,parent,cmd)=>({pid,parent,created:'2026-12-12T00:00:00.000Z',executable:exe,cmd});
 const broker=mk(1,0,`chrome --user-data-dir=${profile}`),renderer=mk(2,1,'chrome --type=renderer'),other=mk(3,0,'chrome --user-data-dir=other');
 const owned=ownedBrowser([broker,renderer,other],profile);check('profile selects only own browser',()=>assert.deepEqual(owned.members.map(x=>x.pid),[1,2]));
 check('missing renderer rejected',()=>assert.throws(()=>ownedBrowser([broker,other],profile)));
 check('different profile suffix rejected',()=>assert.throws(()=>ownedBrowser([{...broker,cmd:broker.cmd+'2'},renderer],profile)));
 check('ambiguous profile rejected',()=>assert.throws(()=>ownedBrowser([broker,{...broker,pid:4},renderer],profile)));
 check('no sandbox flag rejected',()=>assert.throws(()=>ownedBrowser([broker,{...renderer,cmd:renderer.cmd+' --no-sandbox'}],profile)));
 const token={broker:{...broker,integrity:8192},renderers:[{...renderer,integrity:4096,elevated:false,restricted:true,appContainer:false,ancestry:[broker]}],inventory:[broker,renderer]};
 check('restricted renderer accepted',()=>checkWinTokens(token,owned,exe));
 for(const [name,patch] of [['elevated',{elevated:true}],['high integrity',{integrity:8192}],['unrestricted',{restricted:false}],['changed identity',{created:'2026-12-13T00:00:00.000Z'}],['wrong ancestry',{ancestry:[other]}]])check(name+' rejected',()=>assert.throws(()=>checkWinTokens({...token,renderers:[{...token.renderers[0],...patch}]},owned,exe)));
 const data=Buffer.from('browser fixture');check('exact executable hash',()=>verifyExecutable(data,sha(data)));check('missing executable pin rejected',()=>assert.throws(()=>verifyExecutable(data,null)));check('tampered executable rejected',()=>assert.throws(()=>verifyExecutable(Buffer.from('changed'),sha(data))));
 const proxy=await denyProxy();try{assert.equal((await fetch(proxy.url+'/test')).status,403);assert.equal(proxy.denied.length,1);n++;emit('VIS4D_SELF_TEST',{name:'deny HTTP proxy actual response',status:'PASS'});}finally{await proxy.close();}
 emit('VIS4D_SELF_TEST_SUMMARY',{pass:n,fail:0,scope:'Synthetic Windows identity predicates, executable hash and real local deny proxy; no Windows/browser execution'});
}

async function activationSelfTest(){let n=0;const check=(name,fn)=>{fn();n++;emit('ACTIVATION_SELF_TEST',{name,status:'PASS'});};const b=approvedBrowserPin(manifest);const x=Buffer.from('archive fixture');check('archive fixture exact',()=>validateArchive(x,{archiveBytes:x.length,archiveSHA256:sha(x)}));check('archive wrong size rejected',()=>assert.throws(()=>validateArchive(x,{archiveBytes:1,archiveSHA256:sha(x)})));check('archive wrong digest rejected',()=>assert.throws(()=>validateArchive(x,{archiveBytes:x.length,archiveSHA256:'0'.repeat(64)})));check('source URL tamper rejected',()=>assert.throws(()=>approvedBrowserPin({...manifest,activation:{browser:{...b,url:'https://example.org'}}})));const pe=Buffer.alloc(128);pe.write('MZ');pe.writeUInt32LE(64,60);pe.write('PE\0\0',64);pe.writeUInt16LE(0x8664,68);pe.writeUInt16LE(0x20b,88);check('AMD64 PE fixture accepted',()=>validatePE(pe,{exeBytes:pe.length,exeSHA256:sha(pe)}));check('wrong machine rejected',()=>{const p=Buffer.from(pe);p.writeUInt16LE(0x14c,68);assert.throws(()=>validatePE(p,{exeBytes:p.length,exeSHA256:sha(p)}));});const pass={id:'a',status:'PASS_SCOPED',missing:[]},partial={id:'b',status:'PARTIAL',missing:['known']};check('approved exact partial',()=>assert.equal(qualificationExit([pass,partial],['a','b'],{b:['known']}),0));check('unapproved partial blocked',()=>assert.equal(qualificationExit([pass,partial],['a','b'],{}),2));check('changed scope blocked',()=>assert.equal(qualificationExit([pass,partial],['a','b'],{b:['other']}),2));check('missing receipt blocked',()=>assert.equal(qualificationExit([pass],['a','b'],{}),2));check('duplicate receipt blocked',()=>assert.equal(qualificationExit([pass,pass],['a'],{}),2));check('not verified blocked',()=>assert.equal(qualificationExit([pass,{...partial,status:'NOT_VERIFIED'}],['a','b'],{b:['known']}),2));check('failure dominates',()=>assert.equal(qualificationExit([pass,{...partial,status:'FAIL'}],['a','b'],{b:['known']}),1));emit('ACTIVATION_SELF_TEST_SUMMARY',{pass:n,fail:0,scope:'Synthetic provenance, PE and evidence policy only; no browser'});}

const [command,arg]=process.argv.slice(2);
// Hard-disabled integration draft: separate review and exact activation patch required.
if(!['self-test','hardening-self-test','activation-self-test','loader-self-test'].includes(command)){requirePin(manifest);assert.equal(manifest.activation.status,'CONDITIONAL_ACTIVATION_BYTES');assert.equal(process.env.GITHUB_ACTIONS,'true');verifyEvent(JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH,'utf8')),manifest,process.env);}

if(command==='loader-self-test')await loaderSelfTest();
else if(command==='visibility-ab')await qualifyVisibility(resolve(arg));
else if(command==='visibility-arm'){
  try{await runVisibilityArm(arg,process.argv[4],process.argv[5],resolve(process.argv[6]));}
  catch(error){emit('FE01_FIXTURE_ERROR',{arm:arg,error:String(error).slice(0,300)});throw error;}
}
else if(command==='activation-self-test')await activationSelfTest();
else if(command==='browser-acquire')await acquireBrowser();
else if(command==='hardening-self-test')await hardeningSelfTest();
else if(command==='self-test')await selfTest();
else if(command==='preflight')await preflight();
else if(command==='checkout')await checkout(resolve(arg));
else if(command==='dist-record'||command==='dist-compare')await distCommand(command,resolve(arg));
else if(command==='browser')await browser(resolve(arg));
else throw Error('Unknown QA command');
