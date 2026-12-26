import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { extract, translationValues } from './extract.mjs';

const cases = [
  [
    'lean-core',
    'LeanFixture',
    'natSub,ratSub,shadow,natDiv,ratDiv,guarded,opaqueValue,Pair,Direction',
    false,
  ],
  ['lean-definitions', 'DefinitionFixture', 'partialValue,chosen,select,dependent', false],
  [
    'lean-translation',
    'TranslationFixture',
    'natSub,natDiv,natMod,intDiv,intMod,intArithmetic,boolAnd,natGuard,ratDiv,ratArithmetic,finAdd,finSub,finMul,tri,natSwap',
    false,
  ],
  [
    'lean-branches',
    'TranslationFixture',
    'clampI,natDistance,natSafe,descending,guardedDiv,piecewise,ratWhen,qInt,earlier,mismatch,natGuarded',
    false,
  ],
  ['lean-unproved', 'UnprovedFixture', 'unproved', true],
];
for (const [fixture, module, names, inspect] of cases) {
  const decl = names
    .split(',')
    .map((name) => (module === 'TranslationFixture' ? 'LeanTranslation.' : 'LeanFixture.') + name)
    .join(',');
  const fresh = extract({ module, decl, inspect });
  const expected = JSON.parse(
    readFileSync(new URL('../../tests/fixtures/' + fixture + '.json', import.meta.url), 'utf8')
  );
  // Validation strips object prototypes, so compare the serialized data.
  assert.deepEqual(JSON.parse(JSON.stringify(fresh)), expected, fixture);
}
assert.throws(
  () => extract({ module: 'UnprovedFixture', decl: 'LeanFixture.unproved' }),
  /unapproved axioms/
);
const seed = { module: 'DefinitionFixture', decl: 'LeanFixture.useSelect', dependencies: true };
assert.deepEqual(
  extract({ ...seed, stop: 'LeanFixture.select' }).declarations.map((d) => d.name),
  ['LeanFixture.useSelect', 'LeanFixture.select']
);
assert.throws(() => extract(seed, ''), /LEAN_SYSROOT/);
assert.throws(() => extract({ ...seed, module: '../bad' }), /Expected/);
assert.deepEqual(
  translationValues(),
  JSON.parse(
    readFileSync(
      new URL('../../tests/fixtures/lean-translation-values.json', import.meta.url),
      'utf8'
    )
  )
);
console.log('Matched five compiled extraction fixtures and rejected an unproved theorem.');
