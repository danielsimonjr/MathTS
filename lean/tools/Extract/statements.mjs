import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { extract } from './extract.mjs';
import { renderLeanStatement } from '../../dist/index.js';

const file = new URL('./fixtures/Statements.lean', import.meta.url);
const names = [...readFileSync(file, 'utf8').matchAll(/^theorem (\w+)/gm)].map(
  (m) => 'Statements.' + m[1]
);
assert.equal(names.length, 30);
const extraction = extract({ module: 'Statements', decl: names.join(',') });
const rendered = extraction.declarations.map((d) => {
  const { statement, notes, hypotheses, status } = renderLeanStatement(d);
  return {
    name: d.name,
    statement,
    notes,
    hypotheses,
    status,
    latex: renderLeanStatement(d, 'latex').statement,
    mathml: renderLeanStatement(d, 'mathml').statement,
  };
});
const expected = new URL('../../tests/fixtures/statement-goldens.json', import.meta.url);
if (process.argv.includes('--write'))
  writeFileSync(expected, JSON.stringify(rendered, null, 2) + '\n');
assert.deepEqual(rendered, JSON.parse(readFileSync(expected, 'utf8')));
console.log('30 statement renderings matched across three formats.');

async function roundTrip() {
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { toLeanTerm } = await import('../../dist/index.js');
  const { parse } = await import('@danielsimonjr/mathts-functions');
  const dir = mkdtempSync(join(tmpdir(), 'mathts-statements-'));
  try {
    const inputs = ['1/2', '2+3', '3*4'];
    const terms = inputs.map(
      (input) => toLeanTerm(parse(input), { type: 'Rat', decimals: 'exact' }).term
    );
    writeFileSync(
      join(dir, 'RoundTrip.lean'),
      terms
        .map((term, i) => 'theorem roundTrip' + i + ' : ' + term + ' = ' + term + ' := rfl')
        .join('\n') + '\n'
    );
    const { declarations } = extract({
      source: dir,
      module: 'RoundTrip',
      decl: inputs.map((_, i) => 'roundTrip' + i).join(','),
    });
    for (const [i, d] of declarations.entries()) {
      const original = parse(inputs[i]).toTex();
      const actual = renderLeanStatement(d, 'latex').statement;
      assert.ok(actual.includes(original), JSON.stringify({ actual, original }));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
await roundTrip();

// The geometric quotient is not the definition at q = 1. Retain that
// exclusion through every renderer even though Rat division is total.
const [geometric] = extract({
  module: 'TranslationFixture',
  decl: 'LeanTranslation.qInt_geom',
}).declarations;
for (const format of ['markdown', 'latex', 'mathml']) {
  const renderedGuard = renderLeanStatement(geometric, format);
  assert.deepEqual(renderedGuard.hypotheses, [2]);
  assert.ok(renderedGuard.statement.includes(format === 'latex' ? '\\ne ' : '≠'));
}
console.log('Preserved q ≠ 1 on the geometric-sum theorem in three formats.');
