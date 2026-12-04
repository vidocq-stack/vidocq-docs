// node --test scripts/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { redirectRules, checkLimits } = require('./gen-redirects');

function site() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'redirects-'));
  for (const page of ['cassini/0.5.0/index.html', 'cassini/0.5.0/usage.html', 'cassini/dev/index.html',
    'erasmus/dev/index.html', 'home/index.html']) {
    fs.mkdirSync(path.join(root, path.dirname(page)), { recursive: true });
    fs.writeFileSync(path.join(root, page), '');
  }
  return root;
}

const rules = redirectRules(site(), { retired: {}, dropped: ['0.3.0'] });

test('a page of the latest release keeps its address without a version', () => {
  assert.ok(rules.includes('/cassini/usage /cassini/0.5.0/usage 301'));
});

test('a page of a dropped release redirects to the same page of the latest one', () => {
  assert.ok(rules.includes('/cassini/0.3.0/usage /cassini/0.5.0/usage 301'));
  assert.ok(rules.includes('/cassini/0.3.0/usage.html /cassini/0.5.0/usage.html 301'));
  assert.ok(rules.includes('/cassini/0.3.0/ /cassini/0.5.0/ 301'));
});

test('any other address of a dropped release reaches the component home, after the exact rules', () => {
  const splat = rules.indexOf('/cassini/0.3.0/* /cassini/0.5.0/ 301');
  assert.ok(splat > rules.indexOf('/cassini/0.3.0/usage /cassini/0.5.0/usage 301'));
});

test('a component without a release has no dropped release', () => {
  assert.ok(!rules.some((r) => r.startsWith('/erasmus/0.3.0')));
});

test('rules past the limits of Cloudflare Pages are refused', () => {
  const statics = Array.from({ length: 2001 }, (_, i) => `/a${i} /b 301`);
  assert.throws(() => checkLimits(statics), /2001 static/);
  const dynamics = Array.from({ length: 101 }, (_, i) => `/a${i}/* /b 301`);
  assert.throws(() => checkLimits(dynamics), /101 dynamic/);
  assert.doesNotThrow(() => checkLimits(rules));
});
