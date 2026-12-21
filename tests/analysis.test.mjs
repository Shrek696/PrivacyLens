import assert from 'node:assert/strict';
import test from 'node:test';
import { analyze } from '../src/analysis.ts';

const unavailablePermissions = {
  camera: 'unavailable',
  microphone: 'unavailable',
  location: 'unavailable',
  notifications: 'unavailable',
};

const chromeUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function useWindow(t, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value });
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else delete globalThis.window;
  });
}

test('reports the stated desktop signals and queries only the four requested permissions', async (t) => {
  const calls = [];
  const states = { camera: 'granted', microphone: 'denied', geolocation: 'prompt', notifications: 'granted' };
  const permissions = {
    async query(descriptor) {
      assert.equal(this, permissions);
      calls.push(descriptor);
      return { state: states[descriptor.name] };
    },
  };
  useWindow(t, {
    navigator: {
      userAgent: chromeUa,
      userAgentData: {
        brands: [{ brand: 'Chromium', version: '131' }, { brand: 'Google Chrome', version: '131' }],
        platform: 'Windows',
      },
      language: 'en-US',
      cookieEnabled: true,
      hardwareConcurrency: 12,
      deviceMemory: 8,
      globalPrivacyControl: false,
      permissions,
    },
    screen: { width: 1920, height: 1080, availWidth: 1880, availHeight: 1032, colorDepth: 24 },
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: 'Europe/Stockholm' }) }) },
    localStorage: {},
  });

  assert.deepEqual(await analyze(), {
    browser: 'Chrome 131.0.0.0',
    os: 'Windows',
    screen: '1920 × 1080',
    language: 'en-US',
    timezone: 'Europe/Stockholm',
    cookies: true,
    storage: true,
    threads: 12,
    memory: 8,
    colorDepth: 24,
    gpc: false,
    permissions: { camera: 'allowed', microphone: 'blocked', location: 'ask', notifications: 'allowed' },
  });
  assert.deepEqual(calls, ['camera', 'microphone', 'geolocation', 'notifications'].map((name) => ({ name })));
});

test('recognizes desktop UA variants and keeps compatibility versions out of the result', async (t) => {
  const variants = [
    [chromeUa.replace('Chrome/', 'HeadlessChrome/'), 'Chrome 131.0.0.0', 'Windows'],
    [chromeUa.replace('Chrome/', 'Mystery/'), null, 'Windows'],
    [`${chromeUa} Edg/131.0.2903.51`, 'Edge 131.0.2903.51', 'Windows'],
    [`${chromeUa} OPR/115.0.0.0`, 'Opera 115.0.0.0', 'Windows'],
    [`${chromeUa} Vivaldi/7.0.3495.11`, 'Vivaldi 7.0.3495.11', 'Windows'],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0', 'Firefox 133.0', 'Linux'],
    [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15',
      'Safari 18.1', 'macOS',
    ],
    ['Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 Safari/605.1.15', 'Safari', 'macOS'],
    ['Mozilla/5.0 (X11; CrOS x86_64 16033.0.0) Chromium/131.0.0.0 Safari/537.36', 'Chromium 131.0.0.0', 'Chrome OS'],
    ['Mozilla/5.0 (Windows NT 6.1; Trident/7.0; rv:11.0) like Gecko', 'Internet Explorer 11.0', 'Windows'],
    ['Mozilla/5.0 (X11) AppleWebKit/605.1.15', null, null],
  ];

  for (const [userAgent, browser, os] of variants) {
    await t.test(browser ?? 'unknown product', async (subtest) => {
      useWindow(subtest, { navigator: { userAgent } });
      const result = await analyze();
      assert.equal(result.browser, browser);
      assert.equal(result.os, os);
    });
  }
});

test('a Brave brand overrides the HeadlessChrome compatibility token', async t => {
  useWindow(t, { navigator: {
    userAgent: chromeUa.replace('Chrome/', 'HeadlessChrome/'),
    userAgentData: { brands: [{ brand: 'Chromium', version: '131' }, { brand: 'Brave', version: '131' }] },
  } });
  assert.equal((await analyze()).browser, 'Brave 131');
});

test('uses low-entropy hints when the UA is unavailable or reports a generic browser', async (t) => {
  const navigator = {
    userAgent: chromeUa,
    userAgentData: {
      brands: [
        { brand: 'Not A;Brand', version: '99' },
        { brand: 'Chromium', version: '131' },
        { brand: 'Brave', version: '131' },
      ],
      platform: 'Windows',
    },
  };
  useWindow(t, { navigator });
  assert.equal((await analyze()).browser, 'Brave 131');

  Object.defineProperty(navigator, 'userAgent', { get() { throw new Error('UA hidden'); } });
  navigator.userAgentData.platform = 'Chrome OS';
  let result = await analyze();
  assert.equal(result.browser, 'Brave 131');
  assert.equal(result.os, 'Chrome OS');

  navigator.userAgentData.brands = [{ brand: 'Not A;Brand', version: '99' }];
  navigator.userAgentData.platform = 'Unknown';
  navigator.platform = 'MacIntel';
  result = await analyze();
  assert.equal(result.browser, null);
  assert.equal(result.os, 'macOS');
});

test('preserves reported false values and fractional device memory', async (t) => {
  useWindow(t, {
    navigator: { language: 'ar-SA', cookieEnabled: false, deviceMemory: 0.25, globalPrivacyControl: true },
    screen: { width: 1536, height: 864, colorDepth: 30 },
    Intl,
  });
  const result = await analyze();
  assert.equal(result.language, 'ar-SA');
  assert.equal(result.cookies, false);
  assert.equal(result.memory, 0.25);
  assert.equal(result.gpc, true);
  assert.equal(result.screen, '1536 × 864');
  assert.equal(result.colorDepth, 30);
  assert.equal(result.timezone, Intl.DateTimeFormat().resolvedOptions().timeZone ?? null);
});

test('treats missing, invalid, and throwing signals as unknown independently', async (t) => {
  function restricted() {
    throw new DOMException('Restricted', 'SecurityError');
  }

  const navigator = {
    userAgent: chromeUa,
    get userAgentData() { return restricted(); },
    language: ' ',
    get cookieEnabled() { return restricted(); },
    hardwareConcurrency: 2.5,
    deviceMemory: Infinity,
    globalPrivacyControl: 'true',
    get permissions() { return restricted(); },
  };
  const fakeWindow = {
    navigator,
    screen: { get width() { return restricted(); }, height: 1080, colorDepth: 24 },
    Intl: { DateTimeFormat: restricted },
    get localStorage() { return restricted(); },
  };
  useWindow(t, fakeWindow);

  assert.deepEqual(await analyze(), {
    browser: 'Chrome 131.0.0.0',
    os: 'Windows',
    screen: null,
    language: null,
    timezone: null,
    cookies: null,
    storage: null,
    threads: null,
    memory: null,
    colorDepth: 24,
    gpc: null,
    permissions: unavailablePermissions,
  });

  Object.defineProperty(fakeWindow, 'navigator', { get: restricted });
  fakeWindow.screen = { width: 1920, height: 0, colorDepth: -24 };
  const result = await analyze();
  assert.equal(result.browser, null);
  assert.equal(result.screen, null);
  assert.equal(result.colorDepth, null);
  assert.deepEqual(result.permissions, unavailablePermissions);
});

test('returns unknown signals outside a browser window', async (t) => {
  useWindow(t, undefined);
  assert.deepEqual(await analyze(), {
    browser: null,
    os: null,
    screen: null,
    language: null,
    timezone: null,
    cookies: null,
    storage: null,
    threads: null,
    memory: null,
    colorDepth: null,
    gpc: null,
    permissions: unavailablePermissions,
  });
});

test('isolates unsupported permission names, query errors, and unknown states', async (t) => {
  const navigator = {
    permissions: {
      query({ name }) {
        switch (name) {
          case 'camera': throw new TypeError('Unsupported descriptor');
          case 'microphone': return Promise.reject(new Error('Query failed'));
          case 'geolocation': return Promise.resolve({ state: 'unknown' });
          case 'notifications': return Promise.resolve({ state: 'denied' });
        }
      },
    },
  };
  useWindow(t, { navigator });
  assert.deepEqual((await analyze()).permissions, { ...unavailablePermissions, notifications: 'blocked' });

  Object.defineProperty(navigator.permissions, 'query', { get() { throw new Error('Restricted'); } });
  assert.deepEqual((await analyze()).permissions, unavailablePermissions);
});

test('reads existing notification decisions without invoking requestPermission', async t => {
  const Notification = { requestPermission: t.mock.fn() };
  useWindow(t, { Notification });
  for (const [value, expected] of [['default', 'ask'], ['denied', 'blocked'], ['granted', 'allowed'], ['unknown', 'unavailable']]) {
    Notification.permission = value;
    assert.equal((await analyze()).permissions.notifications, expected);
  }
  assert.equal(Notification.requestPermission.mock.callCount(), 0);
});

test('uses only reported signals, leaves storage entries untouched, and re-queries current state', async (t) => {
  const unexpected = [];
  const queries = [];
  let storageAccesses = 0;
  let state = 'prompt';

  function deny(operation) {
    unexpected.push(operation);
    throw new Error(`Unexpected operation ${operation}`);
  }

  function allowReads(name, fields) {
    return new Proxy(fields, {
      get(target, key, receiver) {
        if (!Object.hasOwn(target, key)) return deny(`${name}.${String(key)}`);
        return Reflect.get(target, key, receiver);
      },
      set(_target, key) { return deny(`${name}.${String(key)} write`); },
      defineProperty(_target, key) { return deny(`${name}.${String(key)} define`); },
      deleteProperty(_target, key) { return deny(`${name}.${String(key)} delete`); },
      ownKeys() { return deny(`${name} enumeration`); },
      has(_target, key) { return deny(`${name}.${String(key)} lookup`); },
    });
  }

  t.mock.method(globalThis, 'fetch', () => deny('global fetch'));
  const privateToken = 'synthetic-identifier';
  const permissions = allowReads('permissions', {
    async query({ name }) {
      queries.push(name);
      // Promise resolution checks for a thenable before yielding the status.
      return allowReads('permission status', { state, then: undefined });
    },
  });
  useWindow(t, allowReads('window', {
    navigator: allowReads('navigator', {
      userAgent: `${chromeUa} ${privateToken}`,
      userAgentData: allowReads('client hints', { brands: [], platform: 'Windows' }),
      language: 'en-GB',
      cookieEnabled: true,
      hardwareConcurrency: 4,
      deviceMemory: undefined,
      globalPrivacyControl: undefined,
      permissions,
    }),
    screen: allowReads('screen', { width: 1920, height: 1080, colorDepth: 24 }),
    Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: 'UTC' }) }) },
    get localStorage() {
      storageAccesses++;
      return allowReads('storage', {});
    },
  }));

  const first = await analyze();
  state = 'granted';
  const second = await analyze();
  assert.equal(first.permissions.camera, 'ask');
  assert.equal(second.permissions.camera, 'allowed');
  assert.equal(first.storage, true);
  assert.equal(second.storage, true);
  assert.equal(storageAccesses, 2);
  assert.deepEqual(queries, Array.from({ length: 2 }, () => [
    'camera', 'microphone', 'geolocation', 'notifications',
  ]).flat());
  assert.equal(JSON.stringify(second).includes(privateToken), false);
  assert.deepEqual(unexpected, []);
});
