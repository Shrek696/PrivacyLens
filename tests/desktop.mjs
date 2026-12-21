// Run against the production files, under a repository-style prefix.
// Each launch gets a temporary profile. The test never grants site access.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';

const win = process.env.ProgramFiles || '';
const win86 = process.env['ProgramFiles(x86)'] || '';
const candidates = [
  ['Chrome', process.env.CHROME_BIN || join(win, 'Google/Chrome/Application/chrome.exe')],
  ['Edge', process.env.EDGE_BIN || join(win86, 'Microsoft/Edge/Application/msedge.exe')],
  ['Brave', process.env.BRAVE_BIN || join(win, 'BraveSoftware/Brave-Browser/Application/brave.exe')],
  ['Firefox', process.env.FIREFOX_BIN || join(win, 'Mozilla Firefox/firefox.exe')],
].filter(([, path]) => existsSync(path));
assert.ok(candidates.length, 'Set CHROME_BIN, EDGE_BIN, BRAVE_BIN or FIREFOX_BIN to a desktop browser executable.');

const mime = { '.js':'text/javascript', '.css':'text/css', '.html':'text/html', '.png':'image/png', '.woff2':'font/woff2' };
const files = new Map([['/PrivacyLens/', 'dist/index.html']]);
for (const file of readdirSync('dist', { recursive: true })) {
  if (mime[extname(file)]) files.set('/PrivacyLens/' + file.replaceAll('\\', '/'), join('dist', file));
}
const unexpectedRequests = [];
const server = createServer((request, response) => {
  const file = files.get(request.url);
  if (!file || request.method !== 'GET' || Number(request.headers['content-length']) || request.headers['transfer-encoding']) {
    unexpectedRequests.push(request.method + ' ' + request.url);
    return response.writeHead(404).end();
  }
  response.setHeader('Content-Type', mime[extname(file)]);
  response.end(readFileSync(file));
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = 'http://127.0.0.1:' + server.address().port + '/PrivacyLens/';

async function exercise(name, executablePath) {
  const browser = await puppeteer.launch({
    executablePath, browser: name === 'Firefox' ? 'firefox' : 'chrome', headless: true,
    defaultViewport: { width: 1440, height: 900 }, timeout: 25000,
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(7500);
    const errors = [];
    const traffic = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', async d => { errors.push(d.type()); await d.dismiss(); });
    page.on('request', req => traffic.push([req.method(), req.url()]));
    await page.evaluateOnNewDocument(() => {
      window.violations = [];
      document.addEventListener('securitypolicyviolation', event => window.violations.push(event.violatedDirective));
      for (const [obj, method] of [[navigator.mediaDevices, 'getUserMedia'], [navigator.geolocation, 'getCurrentPosition'],
        [navigator.geolocation, 'watchPosition'], [window.Notification, 'requestPermission'], [navigator, 'sendBeacon'],
        [Storage.prototype, 'setItem'], [Storage.prototype, 'removeItem'], [Storage.prototype, 'clear']]) {
        if (obj && method in obj) obj[method] = () => { window.violations.push(method); throw Error(method); };
      }
    });
    await page.goto(url, { waitUntil: 'load' });
    await page.waitForSelector('#states .pill');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.$eval('h1', el => el.textContent), 'What can websites see?');
    assert.equal(await page.$eval('html', el => el.lang), 'en');
    const identity = await page.$eval('[data-field=browser] .value', el => el.textContent);
    assert.ok(identity.startsWith(name + ' ') && /\d/.test(identity), 'Reported product and version: ' + identity);
    const before = await page.evaluate(async () => {
      const expected = [];
      for (const name of ['camera','microphone','geolocation','notifications']) {
        try {
          const status = await navigator.permissions.query({name});
          expected.push(({ granted: 'allowed', prompt: 'ask', denied: 'blocked' })[status.state]);
        } catch {
          const decision = name === 'notifications' ? window.Notification?.permission : undefined;
          expected.push(({ granted: 'allowed', denied: 'blocked', default: 'ask' })[decision] ?? 'unavailable');
        }
      }
      const actual = [...document.querySelectorAll('#states .pill')].map(el => el.classList[1]);
      return { expected, actual };
    });
    assert.deepEqual(before.actual, before.expected);
    const loaded = traffic.length;
    await page.click('#refresh');
    await page.waitForSelector('#refresh:enabled');
    assert.deepEqual(traffic.slice(loaded).filter(([, target]) => !target.endsWith('/favicon.png')), []);
    const after = await page.$$eval('#states .pill', nodes => nodes.map(el => el.classList[1]));
    assert.deepEqual(after, before.actual);
    await page.click('#language');
    await page.type('input', 'zzzzzzz');
    assert.equal(await page.$$eval('.option', nodes => nodes.length), 0);
    await page.$eval('input', el => { el.value = ''; el.dispatchEvent(new Event('input')); });
    await page.type('input', 'Svenska');
    await page.keyboard.press('Enter');
    assert.equal(await page.$eval('html', el => el.lang), 'sv');
    assert.equal(await page.$eval('#languages', el => el.open), false);
    await page.click('#theme');
    assert.equal(await page.$eval('html', el => el.dataset.theme), 'light');
    await page.click('#help');
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog[open]', { hidden: true });
    const details = await page.evaluate(async () => {
      const $ = sel => document.querySelector(sel);
      const $$ = sel => Array.from(document.querySelectorAll(sel));
      const problems = [];
      const check = (v, text) => { if (!v) problems.push(document.documentElement.lang + ' ' + text); };
      $('#language').click();
      const codes = $$('.option').map(node => node.dataset.code);
      $('#languages').close();
      for (const code of codes) {
        $('#language').click();
        $('.option[data-code="' + code + '"]').click();
        check(document.documentElement.lang === code, 'language');
        check(document.documentElement.dir === (['ar','fa','ur'].includes(code) ? 'rtl' : 'ltr'), 'direction');
        check($('h1').innerText.length > 3 && $('#fingerprint p').innerText.length > 10, 'copy');
        $('#more').click();
        check($$('#extra .row').length === 6 && !$('#extra').hidden, 'extra');
        await document.fonts.ready;
        for (const el of $$('.row, .card-head, .card-foot, .pill, h1, .option')) {
          check(el.scrollWidth <= el.clientWidth + 2, 'overflow ' + el.className);
        }
        check(document.documentElement.scrollWidth <= innerWidth, 'page width');
        $('#more').click();
        $('#tips').click();
        check($('#detail').open && $$('#detail .pill').length === new Set($$('#states .pill').map(el => el.className)).size, 'advice');
        $('#detail .close').click();
      }
      for (const row of $$('.row')) {
        row.click();
        check($('#detail').open && $('#detail-body p').textContent.length > 0, 'explanation ' + row.dataset.field);
        $('#detail').close();
      }
      return { problems, count: codes.length, violations: window.violations,
        persisted: [localStorage.length, sessionStorage.length, document.cookie] };
    });
    assert.equal(details.count, 20);
    assert.deepEqual(details.problems, []);
    assert.deepEqual(details.violations, []);
    assert.deepEqual(details.persisted, [0,0,'']);
    // Exercise every recommendation at once in the test document only.
    // No browser setting or actual permission is modified.
    if (name === 'Chrome') {
      await page.evaluate(() => {
        document.querySelector('#language').click();
        document.querySelector('[data-code="en"]').click();
        Object.defineProperty(navigator, 'permissions', { configurable: true, value: {
          async query({ name }) {
            if (name === 'microphone') throw new TypeError('unsupported');
            return { state: ({camera: 'granted', geolocation: 'denied', notifications: 'prompt'})[name] };
          },
        } });
        document.querySelector('#refresh').click();
      });
      await page.waitForSelector('#refresh:enabled');
      assert.deepEqual(await page.$$eval('#states .pill', nodes => nodes.map(node => node.textContent)),
        ['Allowed', 'Unavailable', 'Blocked', 'Ask First']);
      await page.click('#tips');
      assert.equal(await page.$$eval('#detail .pill', nodes => nodes.length), 4);
    }
    assert.deepEqual(errors, []);
    assert.ok(traffic.length > 0);
    for (const [method, target] of traffic) {
      const parsed = new URL(target);
      assert.equal(method, 'GET');
      assert.equal(parsed.origin, new URL(url).origin);
      assert.ok(files.has(parsed.pathname), 'Only static build files may be loaded: ' + parsed.pathname);
      assert.equal(parsed.search + parsed.hash, '');
    }
    assert.deepEqual(unexpectedRequests, []);
    console.log(name + ': 20 languages, 4 live permissions, 15 explanations, tips, theme, search, refresh, ' +
      traffic.length + ' static GETs, no external traffic or storage writes');
  } finally { await browser.close(); }
}

try {
  for (const [name, path] of candidates) {
    try { await exercise(name, path); }
    catch (error) { console.error(name, error); process.exitCode = 1; }
  }
} finally { server.close(); }
