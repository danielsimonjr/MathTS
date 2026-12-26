/** Check the built API, including the external-code consent boundary and isolated replay. */
import assert from 'node:assert/strict';
import { leanCertificate, readLean } from '../dist/index.js';
import { checkLean, extractLean } from '../dist/node.js';

const cert = leanCertificate('factor', 'x^4 - 1');
const checked = await checkLean(cert);
assert.equal(checked.status, 'proved');
assert.equal(checked.statement, cert.statement);
const name = 'LeanFixture.select';
const extracted = await extractLean({
  module: 'DefinitionFixture',
  decl: name,
  source: 'lean/tools/Extract/fixtures',
  allowExternalCode: true,
});
const reader = readLean(JSON.stringify(extracted));
assert.deepEqual(reader.names, [name]);
assert.ok(reader.toText(name));
