// node --test ui-bundle/test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const siteTree = require('../src/helpers/site-tree');

const component = (name, versions) => {
  const list = versions.map((v) => ({ version: v, url: `/${name}/${v}/index.html` }));
  return { name, title: name[0].toUpperCase() + name.slice(1), versions: list, latest: list.find((v) => v.version !== 'dev') || list[0] };
};

const components = Object.fromEntries([
  component('home', ['']), component('vidocq', ['dev', '0.5.0']), component('cassini', ['dev', '0.5.0']),
  component('kerckhoffs', ['dev', '0.5.0']), component('erasmus', ['dev']), component('zeta', ['dev', '0.5.0']),
].map((c) => [c.name, c]));

function tree(componentName, version, navigation) {
  return siteTree({ data: { root: { site: { components }, page: {
    componentVersion: { name: componentName, version, url: `/${componentName}/${version}/index.html` }, navigation,
  } } } });
}

const all = (t) => [...t.top, ...t.domains.flatMap((d) => d.items)];
const entry = (t, name) => all(t).find((e) => e.name === name);

const root = [{ items: [{ content: 'Cassini', url: '/cassini/dev/index.html',
  items: [{ content: 'Usage', url: '/cassini/dev/usage.html' }] }] }];

test('only the current component carries its pages', () => {
  const t = tree('cassini', 'dev', root);
  assert.deepEqual(all(t).filter((e) => e.pages).map((e) => e.name), ['cassini']);
});

test('the single root of a navigation becomes an Overview page before its children', () => {
  assert.deepEqual(entry(tree('cassini', 'dev', root), 'cassini').pages, [
    { content: 'Overview', url: '/cassini/dev/index.html' }, { content: 'Usage', url: '/cassini/dev/usage.html' }]);
});

test('a navigation with several roots, or a root without address, is kept whole', () => {
  const several = [{ items: [{ content: 'A', url: '/cassini/dev/index.html' }] }, { items: [{ content: 'B' }] }];
  assert.deepEqual(entry(tree('cassini', 'dev', several), 'cassini').pages.map((p) => p.content), ['A', 'B']);
  const unlinked = [{ items: [{ content: 'Guides', items: [{ content: 'One', url: '/cassini/dev/one.html' }] }] }];
  assert.deepEqual(entry(tree('cassini', 'dev', unlinked), 'cassini').pages.map((p) => p.content), ['Guides']);
});

test('preview components are marked', () => {
  const t = tree('cassini', 'dev', root);
  assert.equal(entry(t, 'kerckhoffs').preview, true);
  assert.equal(entry(t, 'cassini').preview, false);
});

test('the links keep the version being read, and a component without it is absent', () => {
  const t = tree('cassini', '0.5.0', root);
  assert.equal(entry(t, 'kerckhoffs').url, '/kerckhoffs/0.5.0/index.html');
  assert.equal(entry(t, 'erasmus'), undefined);
});

test('the runtime is at the top and an unlisted component is not lost', () => {
  const t = tree('cassini', 'dev', root);
  assert.deepEqual(t.top.map((e) => e.name), ['home', 'vidocq']);
  assert.deepEqual(t.domains.find((d) => d.label === 'Other').items.map((e) => e.name), ['zeta']);
});

test('the home component reads Home, not the name of the site', () => {
  assert.equal(entry(tree('cassini', 'dev', root), 'home').title, 'Home');
});
