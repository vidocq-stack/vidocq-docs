'use strict';

/**
 * The one tree of the left side: the home, tutorials and runtime entries, then the components by domain. The current
 * component carries its pages; the others are links (Antora gives a page the navigation of its own component only).
 *
 * The tree is version-aware: when the current page belongs to a versioned component (0.5.0, dev…), every link targets
 * the SAME version of the other components, and components that do not exist in that version (e.g. erasmus, dev-only)
 * are hidden. Versionless components are always shown. On versionless pages, links target each component's latest
 * version. Components discovered in the playbook but absent from the curated lists go under "Other".
 */
const TOP = ['home', 'tutorials', 'vidocq'];

const DOMAINS = [
  { label: 'Transport',                names: ['chappe'] },
  { label: 'Jakarta EE Core',          names: ['vauban', 'champollion', 'cassini'] },
  { label: 'Jakarta EE Web Profile',   names: ['foy', 'peano', 'ibarra', 'bodoni', 'mansart', 'noether', 'erasmus', 'kerckhoffs'] },
  { label: 'Jakarta EE Platform',      names: ['tassis'] },
  { label: 'MicroProfile',             names: ['ravel', 'knock', 'dirac', 'heisenberg', 'humboldt', 'cervantes', 'cyrano', 'grimm'] },
];

// Usable and released, not complete or not certified.
const PREVIEW = ['noether', 'kerckhoffs'];

// Short name of the spec each component implements, shown after its name
// ("Foy (Servlet)") so a reader finds a spec without knowing the code names.
const SPECS = {
  chappe: 'HTTP',
  vauban: 'CDI',
  champollion: 'JSON',
  cassini: 'REST',
  foy: 'Servlet',
  peano: 'EL',
  ibarra: 'JSP',
  bodoni: 'JSTL',
  mansart: 'Data',
  noether: 'JPA',
  erasmus: 'Validation',
  kerckhoffs: 'Security',
  tassis: 'JMS',
  ravel: 'Config',
  knock: 'Health',
  dirac: 'Metrics',
  heisenberg: 'Fault Tolerance',
  humboldt: 'Telemetry',
  cervantes: 'JWT',
  cyrano: 'Rest Client',
  grimm: 'OpenAPI',
};

// The pages of the current component. A nav.adoc usually has one root, the component itself: it becomes "Overview".
function pagesOf(page) {
  const items = (page.navigation || []).flatMap((menu) => menu.items || []);
  const home = page.componentVersion && page.componentVersion.url;
  if (items.length === 1 && items[0].url && items[0].url === home && items[0].items) {
    return [{ content: 'Overview', url: items[0].url }, ...items[0].items];
  }
  return items;
}

module.exports = function siteTree (options) {
  const ctx = (options && options.data && options.data.root) || {};
  const site = ctx.site;
  if (!site || !site.components) return null;
  const page = ctx.page || {};

  const currentName = (page.componentVersion && page.componentVersion.name) ||
    (page.component && page.component.name) || '';
  const currentVersion = (page.componentVersion && page.componentVersion.version) || '';

  // null -> component hidden in the current version context
  const entry = (c) => {
    const versions = c.versions || [];
    const versionless = versions.length === 1 && versions[0].version === '';
    let v = null;
    if (!currentVersion || versionless) {
      v = c.latest || versions[0] || null;
    } else {
      v = versions.find((x) => x.version === currentVersion) || null;
      if (!v) return null;
    }
    const isCurrent = c.name === currentName;
    return {
      name: c.name,
      title: c.name === 'home' ? 'Home' : c.title || c.name,
      spec: SPECS[c.name] || null,
      url: v && v.url ? v.url : null,
      isCurrent,
      preview: PREVIEW.includes(c.name),
      pages: isCurrent ? pagesOf(page) : null,
    };
  };

  const used = new Set();
  const entries = (names) => names
    .map((n) => site.components[n])
    .filter(Boolean)
    .map((c) => { used.add(c.name); return entry(c); })
    .filter(Boolean);

  const top = entries(TOP);
  const domains = DOMAINS.map((d) => ({ label: d.label, items: entries(d.names) }));
  const other = Object.values(site.components)
    .filter((c) => !used.has(c.name))
    .sort((a, b) => (a.title || a.name).localeCompare(b.title || b.name))
    .map(entry)
    .filter(Boolean);
  domains.push({ label: 'Other', items: other });

  return { top, domains: domains.filter((d) => d.items.length) };
};
