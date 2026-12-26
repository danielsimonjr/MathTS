import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderLeanStatement, parseLeanExtraction } from '../../dist/index.js';

// Internal display inputs only. Never serialize these as extractor output.
function sourceView({ binders, conclusion }) {
  const opaque = (text) => ({ tag: 'unsupported', text });
  const scope = new Map();
  const layers = binders.map(({ domain, ...binder }, id) => {
    let type = opaque(domain);
    if (domain === 'ℕ') type = { tag: 'const', name: 'Nat' };
    const ring = /^CommRing ([kR])$/.exec(domain);
    if (ring && scope.has(ring[1])) {
      type = {
        tag: 'app',
        name: 'CommRing',
        args: [{ tag: 'var', id: scope.get(ring[1]) }],
        implicit: [false],
      };
    }
    scope.set(binder.name, id);
    return { tag: 'forall', id, domain: type, ...binder };
  });
  const type = layers.reduceRight((body, binder) => ({ ...binder, body }), opaque(conclusion));
  const ids = layers.filter((layer) => layer.hypothesis).map((layer) => layer.id);
  const view = { kind: 'theorem', type, status: 'unproved' };
  const markdown = renderLeanStatement(view);
  for (const output of [
    markdown,
    renderLeanStatement(view, 'latex'),
    renderLeanStatement(view, 'mathml'),
  ]) {
    assert.deepEqual(output.hypotheses, ids);
    assert.equal(output.status, 'unproved');
    assert.equal(output.outline, null);
    assert.ok(output.statement.includes('unsupported'));
  }
  return { counts: layers.length - ids.length + '/' + ids.length, markdown: markdown.statement };
}

const input = JSON.parse(readFileSync(0, 'utf8'));
const rows = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, sourceView(v)]));
if (process.argv[2]) {
  const compiled = parseLeanExtraction(readFileSync(process.argv[2], 'utf8'));
  assert.equal(compiled.leanVersion, '4.33.1');
  assert.equal(compiled.declarations.length, 1);
  const [d] = compiled.declarations;
  assert.equal(d.module, 'Canon.TemperleyLieb.Fusion.Proofs');
  assert.equal(d.name, 'TemperleyLiebB.su2_level_k_fusion_rules_proved');
  assert.equal(d.kind, 'theorem');
  assert.equal(d.status, 'unchecked');
  const { statement, hypotheses, notes } = renderLeanStatement(d);
  for (const fmt of ['mathml', 'latex'])
    assert.deepEqual(renderLeanStatement(d, fmt).hypotheses, hypotheses);
  rows.proof = { statement, hypotheses, notes };
}
console.log(JSON.stringify(rows));
