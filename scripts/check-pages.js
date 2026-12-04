#!/usr/bin/env node
// Two checks of the documentation:
//   check-pages.js keys <config-user-keys.properties> <page.adoc>   every key of a module is named on its page
//   check-pages.js anchors <site dir> <addresses.json>              every published address still has its anchor
'use strict';
const fs = require('fs');
const path = require('path');

const unnamed = (text) => text.replace(/<[\w-]+>/g, '<>');

function missingKeys(propertiesText, adocText) {
  const keys = [...new Set(propertiesText.split('\n')
    .filter((line) => line.includes('|') && !line.startsWith('#') && !line.startsWith('<'))
    .map((line) => line.slice(0, line.indexOf('|'))))];
  const page = unnamed(adocText);
  return keys.filter((key) => {
    const escaped = unnamed(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return !new RegExp(`(?<![\\w.-])${escaped}(?![\\w-]|\\.\\w)`).test(page);
  });
}

function missingAnchors(site, addresses) {
  return addresses.filter((address) => {
    const [page, id] = address.split('#');
    const file = path.join(site, page);
    return !fs.existsSync(file) || !fs.readFileSync(file, 'utf8').includes(`id="${id}"`);
  });
}

function main([command, first, second]) {
  let missing;
  if (command === 'keys') {
    missing = missingKeys(fs.readFileSync(first, 'utf8'), fs.readFileSync(second, 'utf8'));
  } else if (command === 'anchors') {
    missing = missingAnchors(first, JSON.parse(fs.readFileSync(second, 'utf8')));
  } else {
    console.error('usage: check-pages.js keys <properties> <page.adoc> | anchors <site dir> <addresses.json>');
    process.exit(2);
  }
  missing.forEach((m) => console.log(`missing ${command === 'keys' ? 'key' : 'anchor'}: ${m}`));
  console.log(`[check-pages] ${command}: ${missing.length} missing`);
  process.exit(missing.length ? 1 : 0);
}

module.exports = { missingKeys, missingAnchors };
if (require.main === module) main(process.argv.slice(2));
