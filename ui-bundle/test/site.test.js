// node --test ui-bundle/test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { el, loadSite } = require('./dom');

const MAP = JSON.stringify({ cassini: ['dev', '0.5.0', '0.4.0'] });

function selector(attrs, options) {
  const sel = el('select', { class: 'component-version-selector', 'data-site-versions': MAP, ...attrs },
    options.map(([value, url]) => el('option', url ? { value, 'data-url': url } : { value })));
  sel.value = '0.5.0';
  Object.defineProperty(sel, 'options', { get: () => sel.children });
  Object.defineProperty(sel, 'selectedIndex', { get: () => sel.children.findIndex((o) => o.attrs.value === sel.value) });
  return sel;
}

function versionless(storage) {
  const sel = selector({ 'data-context-switch': '' }, [['dev'], ['0.5.0'], ['0.4.0']]);
  const link = el('a', { href: '../cassini/0.5.0/index.html' });
  const site = loadSite({ body: el('body', {}, [sel, el('article', { class: 'doc' }, [link])]), storage });
  return { site, sel, link };
}

test('a stored version does not rewrite the links of a versionless page', () => {
  const { site, sel, link } = versionless({ 'vidocq-docs-version': '0.4.0' });
  assert.equal(link.href, '../cassini/0.5.0/index.html');
  assert.equal(sel.value, '0.5.0');
  assert.deepEqual(site.storage, {});
});

test('choosing a version on a versionless page rewrites its links, without storing it', () => {
  const { site, sel, link } = versionless({});
  sel.value = '0.4.0';
  sel.fire('change');
  assert.equal(link.href, '/cassini/0.4.0/index.html');
  assert.deepEqual(site.storage, {});
});

test('a second choice on a versionless page rewrites the links again', () => {
  const { sel, link } = versionless({});
  sel.value = '0.4.0';
  sel.fire('change');
  sel.value = 'dev';
  sel.fire('change');
  assert.equal(link.href, '/cassini/dev/index.html');
});

test('choosing a version on a versioned page goes to the same page in that version', () => {
  const sel = selector({}, [['0.5.0', 'usage.html'], ['0.4.0', '../0.4.0/usage.html']]);
  const site = loadSite({ body: el('body', {}, [sel]), url: 'http://docs.test/cassini/0.5.0/usage.html' });
  sel.value = '0.4.0';
  sel.fire('change');
  assert.equal(site.location.href, '../0.4.0/usage.html');
  assert.deepEqual(site.storage, {});
});

test('the menu button of a narrow screen opens and folds the tree', () => {
  const button = el('button', { class: 'nav-toggle', 'aria-expanded': 'false' });
  const nav = el('aside', { class: 'nav' }, [button]);
  loadSite({ body: el('body', {}, [nav]) });
  button.fire('click');
  assert.equal(nav.className, 'nav is-open');
  button.fire('click');
  assert.equal(nav.className, 'nav');
});

function tocPage(headings) {
  const toc = el('aside', { class: 'toc' });
  toc.hidden = true;
  loadSite({ body: el('body', {}, [el('article', { class: 'doc' }, headings), toc]) });
  return toc;
}

test('"On this page" lists the sections of the page, without their badges', () => {
  const toc = tocPage([
    el('h2', { id: 'with-vidocq' }, ['With Vidocq']),
    el('h3', { id: 'limits' }, ['Limits on numbers ', el('span', { class: 'tag-new' }, ['NEW'])]),
    el('h2', {}, ['No address']),
  ]);
  assert.equal(toc.hidden, false);
  const links = toc.querySelectorAll('a');
  assert.deepEqual(links.map((a) => [a.href, a.textContent]),
    [['#with-vidocq', 'With Vidocq'], ['#limits', 'Limits on numbers']]);
  assert.equal(links[1].className, 'toc__link toc__link--sub');
});

test('only a page with "On this page" keeps a column for it', () => {
  const main = (headings) => {
    const toc = el('aside', { class: 'toc' });
    toc.hidden = true;
    const element = el('main', {}, [el('article', { class: 'doc' }, headings), toc]);
    loadSite({ body: el('body', {}, [element]) });
    return element;
  };
  assert.equal(main([el('h2', { id: 'a' }, ['A']), el('h2', { id: 'b' }, ['B'])]).className, 'has-toc');
  assert.equal(main([el('h2', { id: 'only' }, ['Only'])]).className || '', '');
});

test('a page with fewer than two sections shows no "On this page"', () => {
  assert.equal(tocPage([]).hidden, true);
  assert.equal(tocPage([el('h2', { id: 'only' }, ['Only'])]).hidden, true);
});

function explanations(hash) {
  const target = el('details', { id: 'max-number-length-explained' });
  const other = el('details', { id: 'rest-mode-explained' });
  const inside = el('details', {}, [el('p', { id: 'inside' })]);
  const site = loadSite({ body: el('body', {}, [el('article', { class: 'doc' }, [target, other, inside])]), hash });
  return { site, target, other, inside };
}

test('an explanation opens when the reader arrives by its link', () => {
  const { target, other } = explanations('#max-number-length-explained');
  assert.equal(target.open, true);
  assert.equal(other.open, false);
});

test('following a link on the page opens its explanation, and the block around an address', () => {
  const { site, other, inside } = explanations('');
  site.navigate('#rest-mode-explained');
  assert.equal(other.open, true);
  site.navigate('#inside');
  assert.equal(inside.open, true);
});

test('an unknown or odd address opens nothing and breaks nothing', () => {
  assert.equal(explanations('#nowhere').target.open, false);
  assert.equal(explanations('#%E0%A4%A').target.open, false);
});
