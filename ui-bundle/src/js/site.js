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

  // Every image and diagram of a page has a button that opens it over the page, where it can be enlarged and moved.
  function setupImageZoom() {
    var images = document.querySelectorAll('article.doc .imageblock img');
    Array.prototype.forEach.call(images, function (img) {
      var block = img.closest('.imageblock');
      if (block.classList.contains('module-logo') || block.classList.contains('home-logo')) return;
      var content = img.parentNode;
      content.classList.add('zoomable');
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'image-zoom';
      button.title = 'Enlarge';
      button.setAttribute('aria-label', 'Enlarge the image');
      button.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
      button.addEventListener('click', function () { openZoom(img); });
      img.addEventListener('click', function () { openZoom(img); });
      content.appendChild(button);
    });
  }

  function openZoom(source) {
    var overlay = document.createElement('div');
    overlay.className = 'zoom-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', source.alt || 'Image');
    overlay.innerHTML = '<div class="zoom-toolbar">' +
      '<button type="button" data-zoom="out" title="Zoom out" aria-label="Zoom out">−</button>' +
      '<button type="button" data-zoom="fit" title="Fit to the window" aria-label="Fit to the window">Fit</button>' +
      '<button type="button" data-zoom="in" title="Zoom in" aria-label="Zoom in">+</button>' +
      '<button type="button" data-zoom="close" title="Close (Esc)" aria-label="Close">×</button></div>' +
      '<div class="zoom-viewport"></div>';
    var viewport = overlay.querySelector('.zoom-viewport');
    var img = document.createElement('img');
    img.src = source.currentSrc || source.src;
    img.alt = source.alt || '';
    viewport.appendChild(img);
    var scale = 1;
    var natural = 0;
    function fitWidth() {
      var w = img.naturalWidth || source.width || 800;
      var h = img.naturalHeight || source.height || 600;
      return Math.min((viewport.clientWidth - 32) / w, (viewport.clientHeight - 32) / h) * w;
    }
    function apply() { img.style.width = Math.round(natural * scale) + 'px'; }
    function zoom(factor) { scale = Math.min(8, Math.max(0.25, scale * factor)); apply(); }
    function close() {
      document.removeEventListener('keydown', onKey);
      overlay.remove();
      document.body.classList.remove('zoom-open');
      source.focus && source.closest('.zoomable').querySelector('.image-zoom').focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
      else if (e.key === '+' || e.key === '=') zoom(1.25);
      else if (e.key === '-') zoom(0.8);
    }
    overlay.addEventListener('click', function (e) {
      var action = e.target.closest('[data-zoom]');
      if (action) {
        var what = action.getAttribute('data-zoom');
        if (what === 'close') close();
        else if (what === 'in') zoom(1.25);
        else if (what === 'out') zoom(0.8);
        else { scale = 1; apply(); }
      } else if (e.target === viewport) {
        close();
      }
    });
    viewport.addEventListener('wheel', function (e) {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoom(e.deltaY < 0 ? 1.1 : 0.9);
    }, { passive: false });
    var drag = null;
    img.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
      img.setPointerCapture(e.pointerId);
    });
    img.addEventListener('pointermove', function (e) {
      if (!drag) return;
      viewport.scrollLeft = drag.left - (e.clientX - drag.x);
      viewport.scrollTop = drag.top - (e.clientY - drag.y);
    });
    img.addEventListener('pointerup', function () { drag = null; });
    img.addEventListener('dragstart', function (e) { e.preventDefault(); });
    document.addEventListener('keydown', onKey);
    document.body.appendChild(overlay);
    document.body.classList.add('zoom-open');
    function start() { natural = fitWidth(); apply(); }
    if (img.complete && img.naturalWidth) start(); else img.addEventListener('load', start);
    overlay.querySelector('[data-zoom="close"]').focus();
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
    setupImageZoom();
  });
})();
