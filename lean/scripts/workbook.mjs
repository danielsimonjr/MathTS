/** CI smoke test. Requires the built optional peer and the isolated comparator. */
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dispatch } from '../../workbook/dist/cli.js';

const dir = mkdtempSync(join(tmpdir(), 'mathts-workbook-replay-'));
try {
  const file = join(dir, 'preview.mtsw');
  writeFileSync(
    file,
    `cells:
  - equation: "(x+1)^2 = x^2 + 2*x + 1"
    id: binomial
  - test: "x/x == 1"
    id: guarded
    leanWitness: {x: "1"}
  - code: "unknownFunction()"
    id: ignored
`
  );
  async function invoke(args) {
    const result = await dispatch([...args, '--json']);
    return JSON.parse(result.stdout);
  }
  const generated = await invoke(['export', file, '--format', 'lean']);
  assert.equal(generated.data.status, 'generated');
  assert.deepEqual(generated.data.skipped, ['ignored']);
  const checked = await invoke(['prove', file]);
  assert.equal(checked.ok, true, JSON.stringify(checked.problems));
  assert.equal(checked.data.status, 'proved');
  assert.deepEqual(checked.data.cells, generated.data.cells);
  assert.deepEqual(checked.data.cells[1].hypotheses, ['x0 ≠ (0 : Rat)']);
  writeFileSync(file, 'cells:\n  - test: "x == x + 1"\n    id: falseIdentity\n');
  const rejected = await invoke(['prove', file]);
  assert.equal(rejected.ok, false);
  assert.equal(rejected.data.status, 'not proved');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
