import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright-core';

const id = 'C4-P2.0g-R1-WIN-PF';
const ids = Array.from({ length: 8 }, (_, i) => `PF-0${i + 1}`);
const target = new URL(process.env.QA_URL);
const probe = 'https://c4-storage.invalid/';
const foreign = 'https://c4-denied.invalid/';
const sizes = [[360, 800], [1280, 900]];
const expectedTitle = 'AlgoVision - Trực quan hóa thuật toán';
const template = '/templates/app.html';
const root = process.env.C4_ROOT;
const evidence = process.env.C4_EVIDENCE;
const provenance = {
  runId: process.env.GITHUB_RUN_ID, workflow: process.env.WORKFLOW_SHA,
  base: '85d6851b4e8d89d407d703f067bdf020dbe5a8be',
  tree: 'cb68640352f3ade76e0bc032c90b4af1d36bc66b',
  deployment: 'dpl_6mEAtcjTymeAEJGT3LiZTsXiAtiA', qa: target.href,
};
const controls = ['provenance', 'schema', 'missing', 'duplicate', 'premature', 'proxyHost', 'browserHost', 'storage'];
const report = {
  id, provenance, pf: Object.fromEntries(ids.map(key => [key, 'NOT VERIFIED'])),
  controls: Object.fromEntries(controls.map(key => [key, false])),
  sandbox: {}, isolation: {}, page: {}, capability: {}, logs: [],
  failure: null, close: 'NOT VERIFIED', closeFailures: [],
  valueControls: {},
};
const render = value => JSON.stringify(value, null, 2) + '\n';
const exactKeys = (value, expected) => assert.deepEqual(Object.keys(value).sort(), [...expected].sort());
function key(item) {
  return JSON.stringify([item.pid, item.created, item.executable.toLowerCase()]);
}
function verifyProcess(item) {
  assert.ok(Number.isInteger(item.pid) && item.pid > 0);
  assert.ok(Number.isInteger(item.parent) && item.parent > 0);
  assert.ok(typeof item.created === 'string' && Number.isFinite(Date.parse(item.created)));
  assert.equal(item.executable.toLowerCase(), process.env.C4_BROWSER_EXE.toLowerCase());
}
function verifyTokens(snapshot) {
  const { broker, renderers, inventory } = snapshot;
  verifyProcess(broker);
  assert.equal(typeof broker.elevated, 'boolean');
  assert.ok(Number.isInteger(broker.integrity) && broker.integrity >= 8192);
  assert.ok(Array.isArray(renderers) && renderers.length > 0 && renderers.length <= 16);
  const identities = new Map(inventory.map(item => [item.pid, item]));
  assert.equal(key(identities.get(broker.pid)), key(broker));
  assert.equal(new Set([broker.pid, ...renderers.map(item => item.pid)]).size, renderers.length + 1);
  for (const renderer of renderers) {
    verifyProcess(renderer);
    assert.equal(key(identities.get(renderer.pid)), key(renderer));
    assert.equal(identities.get(renderer.pid).parent, renderer.parent);
    assert.equal(renderer.elevated, false);
    assert.ok(Number.isInteger(renderer.integrity) && renderer.integrity >= 0 &&
      renderer.integrity <= 4096 && renderer.integrity < broker.integrity);
    assert.ok([renderer.restricted, renderer.appContainer].every(value => typeof value === 'boolean'));
    assert.ok(renderer.restricted || renderer.appContainer);
    assert.ok(Array.isArray(renderer.ancestry) && renderer.ancestry.length >= 1 && renderer.ancestry.length <= 8);
    let child = renderer;
    for (const ancestor of renderer.ancestry) {
      verifyProcess(ancestor);
      assert.equal(key(identities.get(ancestor.pid)), key(ancestor));
      assert.equal(identities.get(ancestor.pid).parent, ancestor.parent);
      assert.equal(child.parent, ancestor.pid);
      assert.ok(Date.parse(ancestor.created) <= Date.parse(child.created));
      child = ancestor;
    }
    assert.equal(key(child), key(broker));
  }
}
function verifyProvenance(receipt, dispatch) {
  for (const [field, value] of Object.entries(provenance)) assert.equal(receipt[field], value);
  assert.match(receipt.workflow, /^[a-f0-9]{40}$/);
  assert.match(receipt.harnessTree, /^[a-f0-9]{40}$/);
  assert.match(receipt.runId, /^[1-9][0-9]*$/);
  assert.equal(receipt.id, id);
  assert.equal(receipt.status, 'PASS');
  assert.equal(receipt.retained, 264);
  const files = [
    '.github/workflows/c4-browser-qa.yml','qa/c4/package.json','qa/c4/package-lock.json',
    'qa/c4/Run-Preflight.ps1','qa/c4/Test-RendererToken.ps1','qa/c4/preflight.mjs',
  ];
  assert.deepEqual(receipt.added.map(row => {
    const match = /^100644 blob [a-f0-9]{40}\t(.+)$/.exec(row);
    assert.ok(match);
    return match[1];
  }).sort(), files.sort());
  assert.equal(dispatch.id, id);
  assert.equal(dispatch.runId, receipt.runId);
  assert.equal(dispatch.workflow, receipt.workflow);
  assert.equal(dispatch.event, receipt.workflow);
  assert.equal(dispatch.negativeProvenance, true);
  assert.equal(dispatch.pinMatches, true);
  assert.equal(dispatch.digestSupplied, true);
}
function verifyIsolation(value, primary) {
  assert.equal(value.primaryProfile, path.join(root, 'profile-a'));
  assert.equal(value.secondaryProfile, path.join(root, 'profile-b'));
  verifyTokens(primary);
  verifyTokens(value.secondary);
  assert.notEqual(primary.broker.pid, value.secondary.broker.pid);
  assert.deepEqual(value.primaryStorage, ['synthetic', 'synthetic', 'c4=synthetic']);
  assert.deepEqual(value.secondaryStorage, [null, null, '']);
  assert.equal(value.secondaryCookieCount, 0);
}
function verifyTelemetry(page, logs) {
  assert.deepEqual(page.counts, { errors: 0, failedRequests: 0, blocked: 1, redirects: 0 });
  assert.equal(page.dashboard, true);
  assert.deepEqual(page.images, ['360x800.png', '1280x900.png']);
  assert.ok(logs.some(item => item.event === 'response' && item.status === 200));
  assert.ok(logs.every(item => !['redirect','pageerror','requestfailed'].includes(item.event) &&
    !(item.event === 'console' && item.type === 'error')));
}
function verifyCapability(value) {
  assert.equal(value.viewports.length, sizes.length);
  for (const [index, viewport] of value.viewports.entries()) {
    assert.equal(viewport.length, 3);
    assert.deepEqual(viewport.slice(0, 2), sizes[index]);
    assert.ok(Number.isFinite(viewport[2]) && viewport[2] > 0);
  }
  assert.deepEqual(value.reducedMotion, { reduce: true, 'no-preference': false });
  assert.deepEqual(value.focus, { beforeBody: true, afterVisible: true });
}
function rejected(name, verify, good, mutate) {
  verify(good);
  const sample = structuredClone(good);
  mutate(sample);
  assert.throws(() => verify(sample), assert.AssertionError);
  report.valueControls[name] = true;
}
function validate(raw) {
  const value = JSON.parse(raw);
  assert.equal(raw, render(value), 'Noncanonical or duplicate JSON field');
  exactKeys(value, ['id','provenance','pf','controls','sandbox','isolation','page','capability','logs','failure','close','closeFailures','valueControls','receipts'].filter(key =>
    key !== 'receipts' || Object.hasOwn(value, 'receipts')));
  assert.equal(value.id, id);
  assert.deepEqual(value.provenance, provenance);
  exactKeys(value.pf, ids);
  exactKeys(value.controls, controls);
  for (const status of [...Object.values(value.pf), value.close]) {
    assert.ok(['PASS', 'FAIL', 'NOT VERIFIED'].includes(status));
  }
  assert.equal(value.pf['PF-07'], 'NOT VERIFIED');
  assert.notEqual(value.pf['PF-08'], 'PASS');
  assert.ok(Object.values(value.controls).every(item => typeof item === 'boolean'));
  assert.ok(Array.isArray(value.logs) && value.logs.length <= 160);
  for (const field of ['sandbox', 'isolation', 'page', 'capability']) {
    assert.ok(value[field] && typeof value[field] === 'object' && !Array.isArray(value[field]));
  }
  if (value.failure !== null) {
    exactKeys(value.failure, ['gate', 'step', 'type', 'code']);
    assert.ok(ids.includes(value.failure.gate));
    assert.ok(['step', 'type', 'code'].every(key => typeof value.failure[key] === 'string'));
  }
  assert.ok(Array.isArray(value.closeFailures) && value.closeFailures.length <= 4);
  for (const failure of value.closeFailures) {
    exactKeys(failure, ['profile','code']);
    assert.ok(['profile-a','profile-b'].includes(failure.profile));
    assert.equal(failure.code, 'CONTEXT_CLOSE_FAILED');
  }
  if (value.closeFailures.length) {
    assert.equal(value.close, 'FAIL');
    assert.equal(value.pf['PF-08'], 'FAIL');
  }
  const known = ['provenance','token','isolation','redirect','telemetry','viewport'];
  assert.ok(Object.entries(value.valueControls).every(([name, result]) => known.includes(name) && result === true));
  const passed = key => value.pf[key] === 'PASS';
  if (passed('PF-01')) {
    assert.ok(controls.slice(0, 5).every(key => value.controls[key]));
    assert.equal(value.valueControls.provenance, true);
    verifyProvenance(value.receipts.checkout, value.receipts.dispatch);
  }
  if (passed('PF-02')) {
    assert.equal(value.valueControls.token, true);
    verifyTokens(value.sandbox.before);
    verifyTokens(value.sandbox.after);
    assert.equal(key(value.sandbox.before.broker), key(value.sandbox.after.broker));
  }
  if (passed('PF-03')) {
    assert.equal(value.valueControls.isolation, true);
    assert.equal(value.controls.storage, true);
    verifyIsolation(value.isolation, value.sandbox.before);
  }
  if (passed('PF-04')) {
    assert.deepEqual([value.page.http, value.page.finalUrlMatches, value.page.title, value.page.template,
      value.page.dashboard, value.page.redirectedNavigation], [200, true, expectedTitle, 200, true, false]);
    assert.deepEqual(value.page.assetKinds, ['script', 'stylesheet', 'font']);
  }
  if (passed('PF-05')) {
    assert.ok(value.controls.proxyHost && value.controls.browserHost);
    assert.ok(value.valueControls.redirect && value.valueControls.telemetry);
    verifyTelemetry(value.page, value.logs);
  }
  if (passed('PF-06')) {
    assert.equal(value.valueControls.viewport, true);
    verifyCapability(value.capability);
  }
  return value;
}

const sockets = new Set();
const proxy = http.createServer((_, response) => response.writeHead(403).end());
let permitQa = false;
proxy.on('connection', socket => {
  sockets.add(socket);
  socket.on('close', () => sockets.delete(socket));
  socket.on('error', () => socket.destroy());
});
proxy.on('connect', (request, socket, head) => {
  if (!permitQa || request.url !== `${target.hostname}:443`) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  const upstream = net.connect(443, target.hostname);
  sockets.add(upstream);
  upstream.on('close', () => { sockets.delete(upstream); socket.destroy(); });
  upstream.on('error', () => socket.destroy());
  socket.on('close', () => upstream.destroy());
  upstream.once('connect', () => {
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    if (head.length) upstream.write(head);
    socket.pipe(upstream).pipe(socket);
  });
});
function deniedConnect(port) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, '127.0.0.1', () => socket.write(
      'CONNECT c4-denied.invalid:443 HTTP/1.1\r\nHost: c4-denied.invalid:443\r\n\r\n'));
    let response = '';
    socket.setTimeout(3000, () => socket.destroy(new Error('CONNECT control timed out')));
    socket.on('data', data => { response += data.toString('ascii'); });
    socket.on('error', reject);
    socket.on('end', () => /^HTTP\/1\.1 403 /.test(response) ? resolve() : reject(new Error('CONNECT control failed')));
  });
}

const contexts = new Map();
async function start(name, port) {
  const profile = path.join(root, name);
  await assert.rejects(fs.access(profile), { code: 'ENOENT' });
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.C4_BROWSER_EXE, chromiumSandbox: true, headless: true,
    timeout: 20_000, serviceWorkers: 'block',
    proxy: { server: `http://127.0.0.1:${port}` },
    args: ['--proxy-bypass-list=<-loopback>', '--disable-quic', '--disable-background-networking'],
    ignoreDefaultArgs: ['--unsafely-disable-devtools-self-xss-warnings'],
  });
  contexts.set(context, name);
  context.setDefaultTimeout(8000);
  assert.equal(context.browser().version(), process.env.C4_BROWSER_VERSION);
  assert.ok((await fs.stat(profile)).isDirectory());
  assert.equal(context.pages().length, 1);
  return { context, profile, page: context.pages()[0] };
}
async function inspect(session) {
  const cdp = await session.context.browser().newBrowserCDPSession();
  try {
    const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
    const brokers = processInfo.filter(item => item.type === 'browser');
    const renderers = processInfo.filter(item => item.type === 'renderer');
    assert.equal(brokers.length, 1);
    assert.ok(renderers.length > 0 && renderers.length <= 16);
    const result = JSON.parse(execFileSync('pwsh', [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-File', path.join(root, 'Test-RendererToken.ps1'),
      '-BrokerId', String(brokers[0].id), '-RendererIds', renderers.map(item => item.id).join(','),
    ], { encoding: 'utf8', timeout: 15000, stdio: ['ignore','pipe','pipe'], env: { ...process.env, C4_PROFILE: session.profile } }));
    assert.equal(result.broker.pid, brokers[0].id);
    assert.deepEqual(result.renderers.map(item => item.pid), renderers.map(item => item.id));
    verifyTokens(result);
    return result;
  } finally { await cdp.detach(); }
}
async function close(context) {
  const timer = new AbortController();
  try {
    await Promise.race([
      context.close(), delay(10_000, undefined, { signal: timer.signal }).then(() => { throw new Error('Close timeout'); }),
    ]);
    contexts.delete(context);
  } catch (error) {
    report.closeFailures.push({ profile: contexts.get(context), code: 'CONTEXT_CLOSE_FAILED' });
    report.close = 'FAIL';
    report.pf['PF-08'] = 'FAIL';
    throw error;
  } finally { timer.abort(); }
}

const cleanPath = value => {
  const url = new URL(value);
  return url.origin === target.origin && /^\/(?:assets\/[\w.-]+|fonts\/[\w.-]+|templates\/app\.html|favicon\.svg)?$/.test(url.pathname)
    ? url.pathname : '[redacted]';
};
function log(item) { if (report.logs.length < 160) report.logs.push(item); }
let gate = 'PF-01';
let step = 'provenance';
let failedRequests = 0;
let errors = 0;
let blocked = 0;
let redirectCount = 0;
const redirectStatuses = new Set([301, 302, 303, 307, 308]);
function requireDirect(status, redirected) {
  assert.equal(redirectStatuses.has(status) || redirected, false);
}
function syncCounts() {
  report.page.counts = { errors, failedRequests, blocked, redirects: redirectCount };
}
let listening = false;

try {
  const receipt = JSON.parse(await fs.readFile(path.join(evidence, 'provenance.json'), 'utf8'));
  const dispatch = JSON.parse(await fs.readFile(path.join(evidence, 'dispatch.json'), 'utf8'));
  rejected('provenance', value => verifyProvenance(value, dispatch), receipt,
    sample => { sample.workflow = '0'.repeat(40); });
  report.receipts = { checkout: receipt, dispatch };
  report.controls.provenance = true;
  step = 'validator-controls';
  const bad = structuredClone(report);
  bad.pf['PF-04'] = 'ERROR';
  assert.throws(() => validate(render(bad)));
  report.controls.schema = true;
  delete bad.pf['PF-04'];
  assert.throws(() => validate(render(bad)));
  report.controls.missing = true;
  assert.throws(() => validate(render(report).replace('"PF-03":', '"PF-03":"FAIL","PF-03":')));
  report.controls.duplicate = true;
  bad.pf = { ...report.pf, 'PF-07': 'PASS' };
  assert.throws(() => validate(render(bad)));
  report.controls.premature = true;
  report.pf['PF-01'] = 'PASS';

  gate = 'PF-05';
  step = 'proxy-start';
  await new Promise((resolve, reject) => {
    proxy.once('error', reject);
    proxy.listen(0, '127.0.0.1', resolve);
  });
  listening = true;
  const port = proxy.address().port;

  gate = 'PF-02';
  step = 'sandbox-before';
  const a = await start('profile-a', port);
  await a.page.goto('data:text/html,<title>Sandbox probe</title>');
  report.sandbox.before = await inspect(a);
  rejected('token', verifyTokens, report.sandbox.before,
    sample => { sample.renderers[0].integrity = sample.broker.integrity; });

  gate = 'PF-03';
  step = 'storage-isolation';
  const b = await start('profile-b', port);
  for (const { page } of [a, b]) {
    await page.route(probe, route => route.fulfill({
      status: 200, contentType: 'text/html', body: '<title>Isolated storage probe</title>',
    }));
    await page.goto(probe);
  }
  await a.context.addCookies([{ name: 'c4', value: 'synthetic', url: probe }]);
  await a.page.evaluate(() => {
    localStorage.setItem('c4', 'synthetic');
    sessionStorage.setItem('c4', 'synthetic');
  });
  const storage = page => page.evaluate(() => [
    localStorage.getItem('c4'), sessionStorage.getItem('c4'), document.cookie,
  ]);
  report.isolation = {
    primaryProfile: a.profile, secondaryProfile: b.profile, secondary: await inspect(b),
    primaryStorage: await storage(a.page), secondaryStorage: await storage(b.page),
    secondaryCookieCount: (await b.context.cookies(probe)).length,
  };
  rejected('isolation', value => verifyIsolation(value, report.sandbox.before), report.isolation,
    sample => { sample.secondaryStorage[0] = 'synthetic'; });
  report.controls.storage = true;
  report.pf['PF-03'] = 'PASS';
  gate = 'PF-08';
  step = 'close-secondary';
  await close(b.context);

  gate = 'PF-05';
  step = 'browser-host-negative-control';
  const { page } = a;
  await page.unroute(probe);
  await a.context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== target.origin || url.username || url.password ||
        !['GET', 'HEAD'].includes(request.method())) {
      blocked++;
      await route.abort('blockedbyclient');
      return;
    }
    await route.continue();
  });
  await a.context.routeWebSocket(/.*/, socket => {
    blocked++;
    void socket.close({ code: 1008 }).catch(() => { errors++; });
  });
  permitQa = true;
  await deniedConnect(port);
  report.controls.proxyHost = true;
  await assert.rejects(page.goto(foreign), /ERR_BLOCKED_BY_CLIENT/);
  assert.equal(blocked, 1);
  report.controls.browserHost = true;
  rejected('redirect', value => requireDirect(value.status, value.redirected),
    { status: 200, redirected: false }, value => { value.status = 302; });
  assert.throws(() => requireDirect(200, true), assert.AssertionError);
  const assets = new Map();
  let captured = 0;
  page.on('response', response => {
    const type = response.request().resourceType();
    const status = response.status();
    const url = new URL(response.url());
    if (redirectStatuses.has(status)) {
      redirectCount++;
      let scope = 'invalid';
      try {
        const location = response.headers().location;
        if (location) {
          const next = new URL(location, url);
          scope = next.origin === target.origin && !next.username && !next.password ? 'same-origin' : 'outside';
        }
      } catch {}
      log({ event: 'redirect', status, scope, path: cleanPath(response.url()) });
    }
    if (url.origin === target.origin && assets.size < 250) assets.set(url.pathname, { type, status });
    captured++;
    log({ event: 'response', type, status, path: cleanPath(response.url()) });
  });
  page.on('requestfailed', request => {
    failedRequests++;
    log({ event: 'requestfailed', type: request.resourceType(), path: cleanPath(request.url()) });
  });
  page.on('pageerror', () => { errors++; log({ event: 'pageerror' }); });
  page.on('console', message => {
    if (message.type() === 'error') errors++;
    log({ event: 'console', type: message.type(), line: message.location().lineNumber });
  });

  gate = 'PF-04';
  step = 'navigation';
  const nav = await page.goto(target.href, { waitUntil: 'load', timeout: 25000 });
  report.page.http = nav?.status() ?? null;
  report.page.finalUrlMatches = page.url() === target.href;
  report.page.redirectedNavigation = !!nav?.request().redirectedFrom();
  gate = 'PF-02';
  step = 'sandbox-after-navigation';
  report.sandbox.after = await inspect(a);
  for (const key of ['pid','created','executable']) {
    assert.equal(report.sandbox.after.broker[key], report.sandbox.before.broker[key]);
  }
  report.pf['PF-02'] = 'PASS';

  gate = 'PF-04';
  step = 'http-dashboard-template-assets';
  requireDirect(report.page.http, report.page.redirectedNavigation);
  assert.equal(report.page.http, 200);
  assert.equal(report.page.finalUrlMatches, true);
  await page.waitForLoadState('load');
  assert.equal(page.url(), target.href);
  assert.equal(await page.title(), expectedTitle);
  report.page.title = expectedTitle;
  const dashboard = page.locator('#dashboard-section');
  await dashboard.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.fonts.status === 'loaded');
  assert.equal(assets.get(template)?.status, 200);
  report.page.assetKinds = [];
  for (const kind of ['script', 'stylesheet', 'font']) {
    assert.ok([...assets.values()].some(({ type, status }) => type === kind && status >= 200 && status < 300));
    report.page.assetKinds.push(kind);
  }
  assert.equal(await dashboard.count(), 1);
  report.page.dashboard = true;
  report.page.template = assets.get(template).status;
  report.pf['PF-04'] = 'PASS';

  gate = 'PF-05';
  step = 'screenshots-and-telemetry';
  report.page.images = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const png = await page.screenshot({ timeout: 8000 });
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), width);
    assert.equal(png.readUInt32BE(20), height);
    assert.ok(png.length <= 3 * 1024 * 1024);
    const name = `${width}x${height}.png`;
    await fs.writeFile(path.join(evidence, name), png);
    report.page.images.push(name);
  }
  assert.ok(report.page.dashboard && captured > 0);
  syncCounts();
  rejected('telemetry', value => verifyTelemetry(value, report.logs), report.page,
    sample => { sample.counts.failedRequests = 1; });
  report.pf['PF-05'] = 'PASS';

  gate = 'PF-06';
  step = 'viewport-motion-focus';
  report.capability.viewports = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    const viewport = await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]);
    assert.deepEqual(viewport.slice(0, 2), [width, height]);
    report.capability.viewports.push(viewport);
  }
  report.capability.reducedMotion = {};
  for (const mode of ['reduce', 'no-preference']) {
    await page.emulateMedia({ reducedMotion: mode });
    report.capability.reducedMotion[mode] =
      await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  const beforeBody = await page.evaluate(() =>
    document.activeElement === document.body || document.activeElement === document.documentElement);
  await page.keyboard.press('Tab');
  const afterVisible = await page.evaluate(() => {
    const item = document.activeElement;
    return !!item && item !== document.body && item !== document.documentElement && item.getClientRects().length > 0;
  });
  report.capability.focus = { beforeBody, afterVisible };
  rejected('viewport', verifyCapability, report.capability,
    sample => { sample.viewports[0][0]++; });
  report.pf['PF-06'] = 'PASS';
} catch (error) {
  report.pf[gate] = 'FAIL';
  const message = String(error.stderr || error.message || '');
  const diagnostic = message.match(/(?:net::ERR_[A-Z_]+|ERR_ASSERTION|ETIMEDOUT|(?:Broker|Renderer|Process|Browser) [a-z ]+ rejected)/);
  report.failure = { gate, step, type: /^[\w]+$/.test(error.name) ? error.name : 'Error', code: diagnostic?.[0] ?? 'CHECK_FAILED' };
} finally {
  const hadContext = contexts.size > 0;
  for (const context of contexts.keys()) {
    try { await close(context); } catch {}
  }
  if (report.closeFailures.length === 0 && hadContext) report.close = 'PASS';
  for (const socket of sockets) socket.destroy();
  if (listening) await new Promise(resolve => proxy.close(resolve));
  syncCounts();
  if (report.pf['PF-05'] === 'PASS') {
    try { verifyTelemetry(report.page, report.logs); } catch {
      report.pf['PF-05'] = 'FAIL';
      report.failure ??= { gate: 'PF-05', step: 'final-telemetry', type: 'Error', code: 'LATE_TELEMETRY' };
    }
  }
  const raw = render(report);
  validate(raw);
  const file = path.join(evidence, 'browser.json');
  await fs.writeFile(file, raw);
  validate(await fs.readFile(file, 'utf8'));
  if (report.close !== 'PASS' || report.pf['PF-08'] === 'FAIL' || ids.slice(0, 6).some(key => report.pf[key] !== 'PASS')) process.exitCode = 1;
}
