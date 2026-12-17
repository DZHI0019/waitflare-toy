import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { unzipSync } from 'fflate';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { root, read, json } from '../scripts/files.mjs';
import { scenarios } from '../src/errors/catalog.js';

// 直接从待上传 ZIP 提供文件，防止本地旧产物掩盖资源遗漏。
const site = unzipSync(read('dist/waitflare-toy.zip'));
const prefix = '/nested/toy/v1/';
const failures = [];
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  const name = path.slice(prefix.length);
  if (!path.startsWith(prefix) || !Object.hasOwn(site, name)) {
    failures.push(path);
    res.writeHead(404);
    return res.end();
  }
  const mime = name.endsWith('.js')
    ? 'text/javascript'
    : name.endsWith('.webp')
      ? 'image/webp'
      : 'text/html';
  res.writeHead(200, { 'Content-Type': mime });
  res.end(site[name]);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = 'http://127.0.0.1:' + server.address().port;
const url = origin + prefix + 'index.html';
const local = (name) => pathToFileURL(join(root, 'dist', name)).href;
let browser;
async function page(path, width = 1280, height = 790) {
  const p = await browser.newPage({
    viewport: { width, height },
    offline: path.startsWith('file:'),
    hasTouch: width < 800,
    serviceWorkers: 'block',
  });
  p.setDefaultTimeout(5000);
  p.on('pageerror', (err) => failures.push(err.message));
  // 在发出请求前拦截，失败日志不要包含可能带鉴权信息的 URL 或正文。
  await p.context().route(/^https?:\/\//, (route) => {
    const request = route.request();
    if (request.url().startsWith(origin + prefix) && request.method() === 'GET')
      return route.continue();
    failures.push('存在非本地或非 GET 请求');
    return route.abort();
  });
  p.on('websocket', () => failures.push('存在 WebSocket 连接'));
  await p.clock.install();
  await p.goto(path);
  return p;
}
const roll = (p, n) => p.evaluate((v) => (Math.random = () => v), n);
const advance = (p, n) => p.clock.runFor(n);
async function open(p, n) {
  await roll(p, n);
  await p.click('#human');
  await advance(p, 2100);
  await p.locator('#panel').waitFor();
}
async function toAudio(p) {
  await p.click('#info');
  await p.getByText('改用语音验证').click();
  await advance(p, 500);
  await p.locator('#digits').waitFor();
}
async function visible(p, selector) {
  return p.locator(selector).isVisible();
}
async function primary() {
  const p = await page(url);
  assert.ok(await visible(p, '.box'));
  assert.ok(!(await visible(p, '#panel')));
  await p.click('#sources');
  const photos = json('assets/photos/index.json');
  assert.equal(await p.locator('#message img').count(), photos.length);
  assert.ok((await p.locator('#message').innerText()).includes('Audio-CMN'));
  await p.locator('#message img').evaluateAll((imgs) =>
    Promise.all(
      imgs.map((img) => {
        img.loading = 'eager';
        return img.decode();
      }),
    ),
  );
  await p.click('#dismiss');
  await open(p, 0.01);
  assert.ok(!(await visible(p, '#switch')));
  await p.locator('.cell').first().click();
  await p.click('#verify');
  await advance(p, 5400);
  assert.ok(!(await visible(p, '#panel')));
  assert.ok(await visible(p, '#busy'));
  await advance(p, 850);
  assert.ok(await visible(p, '#switch'));
  assert.match(await p.locator('#problem').innerText(), /失败/);
  await p.evaluate(() => {
    const digits = [0.01, 0.71, 0.41, 0.51, 0.21];
    Math.random = () => digits.shift() ?? 0.7;
  });
  await p.click('#switch');
  await advance(p, 510);
  await p.click('#play');
  await p.waitForFunction(
    () =>
      document.querySelector('#verification div').shadowRoot.querySelector('audio')?.currentTime >
      0,
  );
  const src = await p.locator('#recording').getAttribute('src');
  await p.keyboard.press('r');
  assert.equal(await p.locator('#recording').getAttribute('src'), src);
  await p.fill('#digits', '11111');
  await p.press('#digits', 'Enter');
  await advance(p, 6440);
  assert.ok(await visible(p, '#digits'));
  assert.notEqual(await p.locator('#recording').getAttribute('src'), src);
  assert.equal(await p.locator('#digits').inputValue(), '');
  await p.fill('#digits', '７７７７７');
  assert.equal(await p.locator('#digits').inputValue(), '77777');
  await p.click('#verify');
  await advance(p, 7850);
  assert.equal(await p.locator('#headline').innerText(), '验证成功');
  await p.click('#retry');
  await open(p, 0.41);
  assert.ok(!(await visible(p, '#switch')));
  await p.click('#reload');
  await advance(p, 500);
  assert.ok(await visible(p, '#switch'));
  await p.click('#switch');
  await advance(p, 480);
  await p.click('#switch');
  await advance(p, 480);
  assert.match(await p.locator('.prompt').innerText(), /自行车/);
  await p.keyboard.press('Escape');
  await advance(p, 300);
  await open(p, 0.7);
  assert.ok(await visible(p, '.dynamic'));
  const tile = p.locator('.dynamic .cell').first();
  const oldPhoto = await tile.locator('img').getAttribute('src');
  await tile.click();
  assert.equal(await tile.getAttribute('aria-busy'), 'true');
  await advance(p, 2200);
  // 虚拟时钟只推进 JS 计时器。等浏览器真正解码、替换并解锁后再检查内容。
  await p.locator('.dynamic .cell[aria-busy]').waitFor({ state: 'detached' });
  assert.notEqual(await tile.locator('img').getAttribute('src'), oldPhoto);
  assert.equal(await p.locator('.cell:disabled').count(), 0);
  await p.keyboard.press('Escape');
  await advance(p, 300);
  await open(p, 0.87);
  await p.locator('.sl-thumb[aria-disabled="false"]').waitFor();
  await p.keyboard.press('Escape');
  await advance(p, 300);
  await open(p, 0.99);
  assert.ok(await visible(p, '.tt-board'));
  await p.clock.fastForward(121000);
  assert.match(await p.locator('#explain').innerText(), /过期/);
  const usage = await p.evaluate(async () => ({
    local: localStorage.length,
    session: sessionStorage.length,
    databases: (await indexedDB.databases()).length,
    caches: (await caches.keys()).length,
  }));
  assert.deepEqual(usage, { local: 0, session: 0, databases: 0, caches: 0 });
  assert.equal((await p.context().cookies()).length, 0);
  await p.close();
  console.log('PASS 实际压缩包子路径、素材、等待、换题、真人语音、滑块、旋转、超时');
}
async function layout() {
  const p = await page(local('waitflare.html'), 390, 844);
  await open(p, 0.41);
  await p.locator('.cell').nth(5).tap();
  assert.equal(await p.locator('.selected').count(), 1);
  for (const mode of ['visual', 'audio']) {
    if (mode === 'audio') await toAudio(p);
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [844, 390],
      [768, 1024],
      [1280, 720],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width, height });
      await advance(p, 200);
      await p.waitForTimeout(210);
      const b = await p.locator('#panel').boundingBox();
      assert.ok(
        b.x >= 0 && b.y >= 0 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1,
        JSON.stringify({ mode, width, height, b }),
      );
    }
  }
  await p.close();
  console.log('PASS 离线触控、横竖屏布局');
}
async function errors() {
  const p = await page(local('error.html'));
  for (const code of Object.keys(scenarios)) {
    await p.goto(local('error.html') + '?code=' + code);
    assert.equal(await p.locator('.node.failed').count(), 1);
    assert.equal(
      await p.locator('.failed').getAttribute('data-kind'),
      code === '500' ? 'edge' : 'host',
    );
    assert.equal(await p.locator('.code').innerText(), 'Error code ' + code);
    await p.click('#reveal');
    assert.match(await p.locator('footer').innerText(), /192\.0\.2\.42/);
  }
  await p.context().setOffline(false);
  await p.goto(url + '?error=521');
  await p.click('.detail button');
  assert.ok(await visible(p, '.box'));
  await p.close();
  console.log('PASS 八种故障、示例 IP、返回验证');
}
async function integration() {
  const p = await page(local('kit/index.html'));
  await open(p, 0.001);
  for (const i of json('assets/photos/index.json')[0].answer)
    await p.locator('.cell').nth(i).click();
  await roll(p, 0.8);
  await p.click('#verify');
  await advance(p, 7700);
  assert.ok(await visible(p, '#home'));
  assert.equal(await p.locator('#slot > div').count(), 0);
  await p.evaluate(() => {
    const slot = document.querySelector('#slot');
    window.events = [];
    window.testGate = window.Waitflare.mount(slot, {
      delayMs: 6000,
      refusalRate: 1,
      errorPage: 521,
      onResult: (r) => window.events.push(r),
    });
  });
  await open(p, 0.01);
  await toAudio(p);
  await p.fill('#digits', '00000');
  await p.click('#verify');
  await advance(p, 6300);
  assert.ok(await visible(p, '.failed'));
  assert.deepEqual(await p.evaluate(() => window.events), [
    { outcome: 'refused', mode: 'audio', errorCode: 521 },
  ]);
  await p.click('.detail button');
  await open(p, 0.01);
  await toAudio(p);
  await p.fill('#digits', '10000');
  await roll(p, 0.9);
  await p.click('#verify');
  await advance(p, 6100);
  assert.equal((await p.evaluate(() => window.events)).length, 1);
  await advance(p, 1800);
  assert.deepEqual(await p.evaluate(() => window.events[1]), { outcome: 'expired', mode: 'audio' });
  await p.evaluate(() => window.testGate.reset());
  await open(p, 0.3);
  await p.locator('.cell').first().click();
  await p.click('#verify');
  await p.evaluate(() => {
    window.testGate.destroy();
    window.testGate.destroy();
  });
  await advance(p, 10000);
  assert.equal((await p.evaluate(() => window.events)).length, 2);
  assert.equal(await p.locator('#slot > div').count(), 0);
  await p.close();
  console.log('PASS 宿主挂载、绿勾后过期未放行、源站故障、重试、等待中卸载');
}
try {
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_BIN || undefined,
  });
  // 一旦失败，保留每个分支的异常，方便独立定位。
  const outcomes = await Promise.allSettled([primary(), layout(), errors(), integration()]);
  for (const out of outcomes) if (out.status === 'rejected') failures.push(out.reason.stack);
  assert.deepEqual(failures, []);
} finally {
  await browser?.close();
  server.close();
}
