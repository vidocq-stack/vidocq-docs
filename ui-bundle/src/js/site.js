/* Vidocq UI — minimal JS (theme toggle + version selector + nav accordion). */
'use strict';

(function () {
  var STORAGE_THEME = 'vidocq-theme';

  function applyStoredTheme() {
    try {
      var saved = localStorage.getItem(STORAGE_THEME);
      if (saved === 'dark' || saved === 'light') {
        document.documentElement.setAttribute('data-theme', saved);
      }
    } catch (e) { /* ignore */ }
  }

  function setupThemeToggle() {
    var btn = document.querySelector('.theme-toggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var html = document.documentElement;
      var current = html.getAttribute('data-theme') ||
        (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      var next = current === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      try { localStorage.setItem(STORAGE_THEME, next); } catch (e) { /* ignore */ }
    });
  }

  // Global version selector.
  // - On a versioned page: navigate to the same page in the chosen version (each option carries its data-url).
  // - On a versionless page (home): no navigation; every link of the page that targets a versioned component is
  //   rewritten to the chosen version (when the component publishes it; e.g. a dev-only component keeps its link).
  // No choice is remembered: a versionless page always links to the latest release.
  var FORMER_STORAGE_VERSION = 'vidocq-docs-version';

  function rewriteVersionedLinks(map, pref) {
    var links = document.querySelectorAll('.nav a, article.doc a');
    Array.prototype.forEach.call(links, function (a) {
      try {
        var href = a.getAttribute('href');
        if (!href || href.charAt(0) === '#') return;
        var u = new URL(href, window.location.href);
        if (u.origin !== window.location.origin) return;
        var m = u.pathname.match(/^\/([\w-]+)\/([^/]+)(\/.*)?$/);
        if (!m) return;
        var versions = map[m[1]];
        if (!versions || versions.indexOf(m[2]) < 0) return;   // not a versioned URL
        if (versions.indexOf(pref) < 0 || m[2] === pref) return;
        a.setAttribute('href', '/' + m[1] + '/' + pref + (m[3] || '/') + u.search + u.hash);
      } catch (e) { /* ignore malformed hrefs */ }
    });
  }

  function setupVersionSelector() {
    // An earlier version of this script stored the last version read, and sent the reader back to it.
    try { localStorage.removeItem(FORMER_STORAGE_VERSION); } catch (e) { /* ignore */ }
    var sel = document.querySelector('.component-version-selector');
    if (!sel) return;
    var map = {};
    try { map = JSON.parse(sel.getAttribute('data-site-versions') || '{}'); } catch (e) { /* ignore */ }
    var contextSwitch = sel.hasAttribute('data-context-switch');
    sel.addEventListener('change', function () {
      if (contextSwitch) {
        rewriteVersionedLinks(map, this.value);
        return;
      }
      var opt = this.options[this.selectedIndex];
      var url = opt && opt.getAttribute('data-url');
      if (url) window.location.href = url;
    });
  }

  // Opens the sidebar branch containing the current page. Each section is
  // rendered as a closed <details> by default; without this pass the visitor
  // would land on a page whose parent group is folded.
  function setupNavAccordion() {
    var current = document.querySelector('.nav .is-current-page');
    if (!current) return;
    var d = current.closest('details.nav-group-details');
    while (d) {
      d.setAttribute('open', '');
      d = d.parentNode && d.parentNode.closest('details.nav-group-details');
    }
    // Bring the current page into view inside the scrollable sidebar.
    if (typeof current.scrollIntoView === 'function') {
      current.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }
  }

  // Inline code in a table cell wraps (code.css). Without help the browser cuts a key such as
  // spring.profiles.active anywhere; a <wbr> after each '.', '-' and '/' lets it cut between the
  // parts instead. A <wbr> adds no character, so a copied key stays exact.
  function addCodeBreakPoints() {
    var codes = document.querySelectorAll('article.doc td code');
    Array.prototype.forEach.call(codes, function (code) {
      var walker = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
      var texts = [];
      while (walker.nextNode()) texts.push(walker.currentNode);
      texts.forEach(function (text) {
        var parts = text.nodeValue.split(/(?<=.[./-])(?=.)/);
        if (parts.length < 2) return;
        var frag = document.createDocumentFragment();
        parts.forEach(function (part, i) {
          if (i > 0) frag.appendChild(document.createElement('wbr'));
          frag.appendChild(document.createTextNode(part));
        });
        text.parentNode.replaceChild(frag, text);
      });
    });
  }

  // Narrow screens: the tree is folded behind a button.
  function setupNavToggle() {
    var button = document.querySelector('.nav-toggle');
    var nav = document.querySelector('.nav');
    if (!button || !nav) return;
    button.addEventListener('click', function () {
      var open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', open);
      nav.className = open ? 'nav is-open' : 'nav';
    });
  }

  // "On this page": the sections of the article that have an address.
  function setupToc() {
    var toc = document.querySelector('.toc');
    if (!toc) return;
    var headings = Array.prototype.filter.call(
      document.querySelectorAll('article.doc h2, article.doc h3'), function (h) { return h.id; });
    if (headings.length < 2) return;
    var title = document.createElement('p');
    title.className = 'toc__title';
    title.textContent = 'On this page';
    toc.appendChild(title);
    headings.forEach(function (heading) {
      var copy = heading.cloneNode(true);
      Array.prototype.forEach.call(copy.querySelectorAll('.tag-new'), function (badge) { badge.remove(); });
      var link = document.createElement('a');
      link.setAttribute('href', '#' + heading.id);
      link.className = heading.tagName === 'H3' ? 'toc__link toc__link--sub' : 'toc__link';
      link.textContent = copy.textContent.trim();
      toc.appendChild(link);
    });
    toc.hidden = false;
    if (toc.parentNode) toc.parentNode.classList.add('has-toc');
  }

  // A folded explanation opens when the address of the page points at it, or at something inside it.
  function openTargetDetails() {
    var id;
    try { id = decodeURIComponent((window.location.hash || '').slice(1)); } catch (e) { return; }
    var target = id && document.getElementById(id);
    if (!target) return;
    var block = target.closest('details');
    if (!block) return;
    while (block) {
      block.setAttribute('open', '');
      block = block.parentNode && block.parentNode.closest ? block.parentNode.closest('details') : null;
    }
    if (typeof target.scrollIntoView === 'function') target.scrollIntoView();
  }

  applyStoredTheme();
  window.addEventListener('hashchange', openTargetDetails);
  document.addEventListener('DOMContentLoaded', function () {
    setupThemeToggle();
    setupVersionSelector();
    setupNavAccordion();
    setupNavToggle();
    setupToc();
    openTargetDetails();
    addCodeBreakPoints();
  });
})();
