import assert from 'node:assert/strict';
import test from 'node:test';
import { getCopy, languages } from '../src/i18n.ts';

test('20 distinct languages in selector order, English by default', () => {
  const codes = 'en es fr de ar hi pt zh ja ko ru tr it id nl pl vi fa ur sv'.split(' ');
  assert.deepEqual(languages.map(item => item.code), codes);
  assert.equal(getCopy('unknown'), getCopy('en'));
  assert.equal(getCopy('en').badge, '100% Free • No sign-up');
  assert.equal(getCopy('sv').headlineAccent, 'webbplatser se?');
  assert.equal(new Set(codes.map(code => getCopy(code).headlineAccent)).size, 20);
});

for (const {code, name} of languages) {
  test(code + ' has complete labels, explanations and recommendations', () => {
    const copy = getCopy(code);
    assert.doesNotMatch(name, /[?�]/);
    assert.deepEqual(Object.keys(copy).sort(), Object.keys(getCopy('en')).sort());
    for (const [key, value] of Object.entries(copy)) {
      assert.equal(typeof value, 'string', key);
      if (key !== 'headlineEnd') assert.ok(value.trim().length, key);
      assert.doesNotMatch(value, /�|\?\?|[\p{L}]\?[\p{L}]|Ã[\x80-\xbf]/u, key);
    }
    if (code !== 'en') {
      for (const key of ['badge', 'about', 'permissionsBody', 'local', 'blockedTip', 'trackingTip', 'fingerprintBody']) {
        assert.notEqual(copy[key], getCopy('en')[key], key);
      }
    }
  });
}
