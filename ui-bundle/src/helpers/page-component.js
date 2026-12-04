'use strict';

// The component a page belongs to, for its heading; empty when the title of the page names it already.
module.exports = function pageComponent({ data: { root: { page } } }) {
  const component = (page.component && page.component.title) || '';
  return String(page.title || '').includes(component) ? '' : component;
};
