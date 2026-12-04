// node --test ui-bundle/test/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const pageComponent = require('../src/helpers/page-component');

const of = (title, component) => pageComponent({ data: { root: { page: { title, component: component && { title: component } } } } });

test('the heading of a page names its component', () => {
  assert.equal(of('Configuration', 'Cassini'), 'Cassini');
});

test('a title that names its component already does not repeat it', () => {
  assert.equal(of('Cassini', 'Cassini'), '');
  assert.equal(of('Getting started with Cassini', 'Cassini'), '');
});

test('a page without a component has no component name', () => {
  assert.equal(of('Page not found', undefined), '');
});
