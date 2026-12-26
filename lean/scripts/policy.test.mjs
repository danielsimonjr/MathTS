import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkInventory, moduleName, sources, statements } from './policy.mjs';
import { readFileSync } from 'node:fs';

const path = 'MathTS/Cert/Identity.lean';
for (const snippet of [
  'theorem bad : False := by sorry',
  'theorem bad : True := by native_decide',
  'set_option debug.skipKernelTC true',
  'run_cmd addDecl',
  '#exit',
  'macro "bad" : term => `(True)',
  'axiom boom : False',
  'private theorem bad : False := by sorry',
  'set_option warn.sorry false',
])
  test('reject ' + snippet, () => assert.throws(() => moduleName(path, snippet), /prohibited/));
test('reject modules outside the glob', () =>
  assert.throws(() => moduleName('Other.lean', ''), /glob/));
test('inventory rejects dropped and changed statements', () => {
  const original = statements('["M","t","a = a"]');
  assert.throws(() => checkInventory([], original), /mismatch/);
  assert.throws(() => checkInventory(statements('["M","t","True"]'), original), /mismatch/);
  checkInventory(original, original);
});
test('workflow paths include proof inputs and exclude unrelated changes', () => {
  const pattern = new RegExp(readFileSync(new URL('./paths.txt', import.meta.url), 'utf8').trim());
  assert.ok(pattern.test('lean/lake/' + path));
  assert.ok(pattern.test('.github/workflows/lean.yml'));
  assert.ok(pattern.test('parallel/src/strategies/chunk.ts'));
  assert.ok(pattern.test('core/src/types/bigint-gcd.ts'));
  assert.ok(pattern.test('workbook/src/document/graph.ts'));
  assert.ok(pattern.test('assembly/src/ops/array.ts'));
  assert.ok(pattern.test('assembly/src/ops/f64-buffer.ts'));
  assert.ok(pattern.test('core/src/types/complex/elementary/division.ts'));
  assert.ok(pattern.test('core/src/types/bignumber/bignumber.ts'));
  assert.equal(pattern.test('docs/api/plot.md'), false);
});

test('the repository contains the reviewed identity module', () => {
  assert.ok(
    sources(fileURLToPath(new URL('../lake/', import.meta.url))).includes('MathTS.Cert.Identity')
  );
});

test('inventory ordering is independent of the compiler declaration order', () => {
  const rows = ['["MathTS.B","u","False"]', '["MathTS.A","t","True"]'];
  const sorted = statements(rows.join('\n'));
  assert.deepEqual(
    sorted.map((row) => row[1]),
    ['t', 'u']
  );
  checkInventory(statements(rows.reverse().join('\n')), sorted);
});
