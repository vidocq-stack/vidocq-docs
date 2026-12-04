#!/usr/bin/env node
// Rewrite build/site/_redirects for Cloudflare Pages.
//
// Antora publishes every component page under its version segment
// (/vauban/0.2.0/..., /vauban/dev/...) but cannot emit redirects from the
// legacy segment-less URLs when latest_version_segment is ''. This script
// enumerates them page by page (wildcards like /vauban/* would swallow the
// /dev/ and /0.2.0/ subtrees, since Pages evaluates redirects before assets).
// Cloudflare's format has no Netlify-style '!' force marker, so the file is
// rewritten from scratch: home rules + one exact rule per released page.
'use strict';
const fs = require('fs');
const path = require('path');

const listHtml = (dir, base = '') => {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...listHtml(path.join(dir, e.name), base + e.name + '/'));
    else if (e.name.endsWith('.html')) out.push(base + e.name);
  }
  return out;
};

// Highest x.y.z wins; named versions (dev) rank below any release.
const semverKey = (v) => {
  const m = v.match(/^(\d+)\.(\d+)\.(\d+)$/);
  return m ? (+m[1] * 1e6 + +m[2] * 1e3 + +m[3]) : -1;
};

// The exact rules that send the addresses of `from` (a prefix such as /vauban or /vauban/0.3.0) to the same pages
// under `to`. Cloudflare Pages serves pretty URLs (page.html -> /page, index.html -> directory), and that is what
// visitors copy: both forms are covered.
function pageRules(pages, from, to) {
  const rules = [`${from}/ ${to}/ 301`];
  for (const page of pages) {
    rules.push(`${from}/${page} ${to}/${page} 301`);
    if (page.endsWith('index.html')) {
      const dir = page.slice(0, -'index.html'.length);
      if (dir) rules.push(`${from}/${dir} ${to}/${dir} 301`);
    } else {
      const pretty = page.slice(0, -'.html'.length);
      rules.push(`${from}/${pretty} ${to}/${pretty} 301`);
    }
  }
  return rules;
}

const componentDirs = (site) => fs.readdirSync(site, { withFileTypes: true })
  .filter((e) => e.isDirectory() && !e.name.startsWith('_'));

function redirectRules(site, { retired, dropped }) {
  const rules = ['/ /home/ 301', '/index.html /home/index.html 301'];
  const splats = [];
  for (const comp of componentDirs(site)) {
    if (comp.name === 'home') continue;
    const root = path.join(site, comp.name);
    const versions = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
    // target: the latest released version if any, else the only (dev) version
    const released = versions.filter((v) => semverKey(v) >= 0).sort((a, b) => semverKey(b) - semverKey(a));
    const target = released[0] || (versions.length === 1 ? versions[0] : null);
    if (!target) continue;
    const pages = listHtml(path.join(root, target));
    const to = `/${comp.name}/${target}`;
    rules.push(...pageRules(pages, `/${comp.name}`, to));
    // A release that left the site: the same page of the latest one, else the component's home.
    if (!released.length) continue;
    for (const old of dropped.filter((v) => !versions.includes(v))) {
      rules.push(...pageRules(pages, `/${comp.name}/${old}`, to));
      splats.push(`/${comp.name}/${old}/* ${to}/ 301`);
    }
  }

  // Retired lines (a release candidate replaced by the next one of its train, see retired-lines.json):
  // their pages are gone from the site, but the links shared while they were current still circulate.
  // The subtree holds no asset any more, so one splat rule per component cannot shadow anything.
  for (const comp of componentDirs(site)) {
    for (const [old, successor] of Object.entries(retired)) {
      const oldDir = path.join(site, comp.name, old);
      if (fs.existsSync(oldDir) || !fs.existsSync(path.join(site, comp.name, successor))) continue;
      splats.push(`/${comp.name}/${old} /${comp.name}/${successor}/ 301`);
      splats.push(`/${comp.name}/${old}/* /${comp.name}/${successor}/:splat 301`);
    }
  }
  return [...rules, ...splats];
}

// Cloudflare Pages ignores the rules past these counts, silently for a reader: fail the build instead.
function checkLimits(rules) {
  const dynamic = rules.filter((r) => r.includes('*')).length;
  const stat = rules.length - dynamic;
  if (stat > 2000 || dynamic > 100) {
    throw new Error(`_redirects holds ${stat} static and ${dynamic} dynamic rules; Cloudflare Pages takes 2000 and 100`);
  }
  return { stat, dynamic };
}

function main() {
  const site = path.resolve(process.argv[2] || path.join(__dirname, '..', 'build', 'site'));
  const read = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, name), 'utf8'));
  const rules = redirectRules(site, { retired: read('retired-lines.json'), dropped: read('dropped-releases.json') });
  fs.writeFileSync(path.join(site, '_redirects'), rules.join('\n') + '\n');
  const { stat, dynamic } = checkLimits(rules);
  console.log(`[gen-redirects] ${stat} static and ${dynamic} dynamic rules written to ${site}/_redirects`);
}

module.exports = { redirectRules, checkLimits };
if (require.main === module) main();
