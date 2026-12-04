// node --test scripts/*.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { missingKeys, missingAnchors } = require('./check-pages');

const PROPERTIES = `# comment
format=1

<mount>|doc=A declarative mount.

vidocq.rest.mode|default=auto
vidocq.rest.mode|doc=How the resources are served.
vidocq.http.mount.<mount>.include-packages|type=list:string
`;

test('a key of the module that the page does not name is reported', () => {
  assert.deepEqual(missingKeys(PROPERTIES, '| `vidocq.http.mount.<name>.include-packages`'), ['vidocq.rest.mode']);
});

test('the placeholder of a key may be named differently on the page', () => {
  assert.deepEqual(missingKeys(PROPERTIES, '`vidocq.rest.mode` `vidocq.http.mount.<name>.include-packages`'), []);
});

test('a key is not found inside a longer one', () => {
  assert.deepEqual(missingKeys('vidocq.rest.mode|default=auto\n', '`vidocq.rest.mode-extra`'), ['vidocq.rest.mode']);
});

function site() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'anchors-'));
  fs.mkdirSync(path.join(root, 'vidocq/dev'), { recursive: true });
  fs.writeFileSync(path.join(root, 'vidocq/dev/reference.html'), '<h2 id="keys">K</h2><a id="inline"></a>');
  return root;
}

test('an address whose page and id exist is not reported', () => {
  assert.deepEqual(missingAnchors(site(), ['/vidocq/dev/reference.html#keys', '/vidocq/dev/reference.html#inline']), []);
});

test('a missing id and a missing page are reported', () => {
  const gone = ['/vidocq/dev/reference.html#gone', '/vidocq/dev/nothing.html#keys'];
  assert.deepEqual(missingAnchors(site(), gone), gone);
});
