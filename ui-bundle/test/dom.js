// A fake page, just large enough for ui-bundle/src/js/site.js, run through node:vm. No dependency.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SCRIPT = fs.readFileSync(path.join(__dirname, '..', 'src', 'js', 'site.js'), 'utf8');

class El {
  constructor(tag, attrs = {}, children = []) {
    this.tagName = tag.toUpperCase();
    this.attrs = { ...attrs };
    this.children = [];
    this.listeners = {};
    this.parentNode = null;
    this.own = '';
    this.hidden = false;
    this.open = false;
    children.forEach((c) => (typeof c === 'string' ? (this.own += c) : this.appendChild(c)));
  }
  get id() { return this.attrs.id || ''; }
  get className() { return this.attrs.class || ''; }
  set className(v) { this.attrs.class = v; }
  get classList() {
    const element = this;
    return { add(name) { if (!element.className.split(' ').includes(name)) element.className = `${element.className} ${name}`.trim(); } };
  }
  get href() { return this.attrs.href; }
  set href(v) { this.attrs.href = v; }
  get textContent() { return this.own + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.own = v; this.children = []; }
  getAttribute(n) { return n in this.attrs ? this.attrs[n] : null; }
  setAttribute(n, v) { this.attrs[n] = String(v); if (n === 'open') this.open = true; }
  hasAttribute(n) { return n in this.attrs; }
  removeAttribute(n) { delete this.attrs[n]; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  fire(type) { (this.listeners[type] || []).forEach((fn) => fn.call(this, { target: this })); }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  cloneNode() {
    const copy = new El(this.tagName, this.attrs);
    copy.own = this.own;
    this.children.forEach((c) => copy.appendChild(c.cloneNode()));
    return copy;
  }
  remove() { this.parentNode.children = this.parentNode.children.filter((c) => c !== this); }
  querySelectorAll(selector) {
    return this.all().filter((e) => selector.split(',').some((s) => matches(e, s.trim())));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  closest(selector) {
    for (let e = this; e; e = e.parentNode) if (matches(e, selector)) return e;
    return null;
  }
}

// Descendant selectors of `tag`, `.class` and `tag.class` steps.
function matches(el, selector) {
  const steps = selector.split(/\s+/);
  const one = (e, step) => {
    const [tag, ...classes] = step.split('.');
    if (tag && e.tagName !== tag.toUpperCase()) return false;
    return classes.every((c) => e.className.split(/\s+/).includes(c));
  };
  if (!one(el, steps.pop())) return false;
  let e = el.parentNode;
  while (steps.length) {
    if (!e) return false;
    if (one(e, steps[steps.length - 1])) steps.pop();
    e = e.parentNode;
  }
  return true;
}

const el = (tag, attrs, children) => new El(tag, attrs, children);

function loadSite({ body, storage = {}, hash = '', url = 'http://docs.test/home/index.html' }) {
  const root = el('html', {}, [body]);
  const listeners = {};
  const store = { ...storage };
  const location = { href: url, hash, origin: new URL(url).origin };
  const windowListeners = {};
  const window = {
    location,
    matchMedia: () => ({ matches: false }),
    addEventListener: (type, fn) => (windowListeners[type] = windowListeners[type] || []).push(fn),
  };
  const document = {
    documentElement: root,
    querySelector: (s) => root.querySelector(s),
    querySelectorAll: (s) => root.querySelectorAll(s),
    getElementById: (id) => root.all().find((e) => e.id === id) || null,
    createElement: (tag) => el(tag),
    addEventListener: (type, fn) => (listeners[type] = listeners[type] || []).push(fn),
  };
  const localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
    removeItem: (k) => { delete store[k]; },
  };
  vm.runInNewContext(SCRIPT, { document, window, localStorage, URL, NodeFilter: {}, decodeURIComponent });
  (listeners.DOMContentLoaded || []).forEach((fn) => fn());
  return {
    document,
    window,
    location,
    storage: store,
    navigate(newHash) { location.hash = newHash; (windowListeners.hashchange || []).forEach((fn) => fn()); },
  };
}

module.exports = { el, loadSite };
