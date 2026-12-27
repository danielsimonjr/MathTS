import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseOutline, proofOutlines, withoutSource } from './outline.mjs';
import { renderLeanProof } from '../../dist/index.js';
import { extractLeanProofs } from '../../dist/node.js';

const decl = [
  'byCases',
  'arithmetic',
  'inductionStep',
  'termOnly',
  'named',
  'chain',
  'mixed',
  'swap',
]
  .map((x) => 'OutlineFixture.' + x)
  .join(',');
const options = { module: 'Fixture', decl, source: fileURLToPath(new URL('.', import.meta.url)) };
assert.throws(() => proofOutlines(options), /consent/);
assert.throws(
  () => proofOutlines({ ...options, allowExternalCode: true, module: '../bad' }),
  /Expected/
);
const stored = await withoutSource(
  readFileSync(new URL('../../tests/fixtures/lean-core.json', import.meta.url), 'utf8')
);
assert.ok(
  stored.length &&
    stored.every((x) => x.statement && x.outline === null && x.outlineReason.includes('No source'))
);

const built = readFileSync(new URL('./events.json', import.meta.url), 'utf8');
for (const format of ['mathml', 'latex']) {
  const name = 'OutlineFixture.byCases';
  const cli = execFileSync(
    process.execPath,
    [
      fileURLToPath(new URL('./outline.mjs', import.meta.url)),
      '--json',
      fileURLToPath(new URL('./events.json', import.meta.url)),
      '--decl',
      name,
      '--format',
      format,
      '--depth',
      '1',
    ],
    { encoding: 'utf8' }
  );
  assert.equal(cli.trimEnd(), renderLeanProof(built, name, format, { depth: 1 }).content);
}
let events = built;
if (process.argv.includes('--live')) {
  events = await extractLeanProofs({ ...options, allowExternalCode: true });
  assert.deepEqual(parseOutline(events, decl, 12), parseOutline(built, decl, 12));
  await assert.rejects(
    extractLeanProofs({
      module: 'UnprovedFixture',
      decl: 'LeanFixture.unproved',
      source: fileURLToPath(new URL('../Extract/fixtures/', import.meta.url)),
      allowExternalCode: true,
    }),
    /unapproved axioms/
  );
}
for (const name of decl.split(',')) {
  for (const format of ['mathml', 'latex']) {
    const proof = renderLeanProof(events, name, format);
    assert.equal(proof.status, 'unchecked');
    assert.match(proof.content, format === 'mathml' ? /<math\b/ : /\\begin\{/);
    if (name === 'OutlineFixture.termOnly' || name === 'OutlineFixture.swap') {
      assert.equal(proof.stepCount, 0);
      assert.match(proof.content, name === 'OutlineFixture.swap' ? /h\.right/ : /rfl/);
      assert.match(proof.outlineReason, /No supported tactic/);
    } else {
      assert.ok(proof.stepCount > 0);
      assert.equal(proof.outlineReason, null);
      assert.match(proof.content, format === 'mathml' ? /<mo>⊢<\/mo>/ : /\\vdash/);
    }
  }
}
const [cases, arithmetic, induction, term, named, chain] = parseOutline(built, decl);
assert.equal(cases.outline[0].kind, 'Lean.Parser.Tactic.cases');
assert.deepEqual(
  cases.outline[0].children.map((c) => c.before.split('\n')[0]),
  ['case inl', 'case inr']
);
assert.equal(arithmetic.outline[0].tactic, 'grind');
assert.match(arithmetic.outline[0].before, /⊢ x \+ 1 = y \+ 1/);
assert.equal(arithmetic.outline[0].after, 'no goals');
assert.equal(induction.outline[0].children[1].tactic, 'exact congrArg Nat.succ ih');
assert.equal(term.outline, null);
assert.equal(term.statement, '1 = 1');
assert.match(term.outlineReason, /No supported tactic/);
assert.match(named.outline[0].after, /step : x = y/);
assert.equal(chain.outline[0].kind, 'Lean.calcTactic');
assert.deepEqual(
  chain.outline[0].children.map((x) => x.before.split('⊢ ')[1]),
  ['x = y', 'y = z']
);
const [folded] = parseOutline(built, decl, 1);
assert.ok(folded.outline[0].collapsed);
assert.deepEqual(folded.outline[0].children, []);
assert.equal(folded.outline[0].tactic, 'cases');
for (const bad of [
  built.replace('4.37.1', '4.33.1'),
  built.replace('OutlineFixture.named', 'Other'),
  built.replace('exact hp', ''),
  built.replace('"before"', '"__proto__"'),
  built + '{}',
])
  assert.throws(() => parseOutline(bad, decl, 1));
assert.throws(() => parseOutline(built, decl, 13));
console.log('Checked source events, nested goals, collapsed output and absent outlines.');
