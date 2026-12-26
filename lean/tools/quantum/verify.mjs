import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseLeanExtraction } from '../../src/read/schema.ts';

function parse(file) {
  const data = parseLeanExtraction(readFileSync(file, 'utf8'));
  assert.equal(data.leanVersion, '4.33.1');
  return data.declarations;
}

const fixture = parse(new URL('./lean-4.33.1.json', import.meta.url));
const current = parseLeanExtraction(
  readFileSync(new URL('../../tests/fixtures/lean-core.json', import.meta.url), 'utf8')
);
assert.equal(current.leanVersion, '4.37.1');
assert.equal(fixture.length, 3);
for (const [i, d] of fixture.entries()) {
  // The older compiler retains trailing whitespace in these two doc comments.
  assert.deepEqual({ ...d, doc: d.doc?.trimEnd() ?? null }, { ...current.declarations[i] });
}

const catalogue = JSON.parse(readFileSync(new URL('./candidates.json', import.meta.url), 'utf8'));
const metrics = JSON.parse(readFileSync(new URL('./r0338-metrics.json', import.meta.url), 'utf8'));
assert.equal(metrics.commit, catalogue.commit);
assert.equal(metrics.complete, true);
const record = catalogue.results.find((row) => row.number === 338);
assert.deepEqual(record.flags, []);
const [stored] = parse(new URL('./r0338.json', import.meta.url));
assert.equal(stored.name, record.declaration + '_proved');
assert.equal(stored.module.replaceAll('.', '/') + '.lean', record.proofFile);
assert.equal(stored.status, 'unchecked');
assert.equal(stored.doc, null);
assert.deepEqual(new Set(stored.axioms), new Set(['propext', 'Classical.choice', 'Quot.sound']));
if (process.argv[2] === 'smoke') assert.deepEqual(parse(process.argv[3]), fixture);
else if (process.argv[2] === 'proof') {
  const rows = parse(process.argv[3]);
  assert.equal(rows.length, 1);
  const [proof] = rows;
  assert.equal(proof.module, 'Canon.TemperleyLieb.Fusion.Proofs');
  assert.equal(proof.name, 'TemperleyLiebB.su2_level_k_fusion_rules_proved');
  assert.equal(proof.kind, 'theorem');
  assert.deepEqual({ ...proof, doc: null }, { ...stored });
  assert.equal(proof.status, 'unchecked');
  assert.ok(proof.axioms.every((a) => ['propext', 'Classical.choice', 'Quot.sound'].includes(a)));
} else assert.equal(process.argv[2], undefined);
console.log('Accepted structured 4.33.1 data. No proof replay claimed.');
