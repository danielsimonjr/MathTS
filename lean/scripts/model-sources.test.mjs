import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// A mismatch calls for review of the corresponding Lean model and comparisons.
const files = {
  'functions/src/numeric/elementwise-and-fitting/interval.ts':
    '9289830471499808d8d5655f7948975b8d5f350b5152fbc13f9182228671f062',
  'core/src/numeric/stable.ts': 'b4739fb6a59292e579db19a8f10a16a4e5d6c3743eb7cc2647ad54afde79b531',
  'core/src/types/bigint-gcd.ts':
    '05b3d28a8b849620b3d882a98697daa30afa48be73ab34794d031613fecff2fe',
  'core/src/types/fraction/fraction.ts':
    '9389eea4a2b3d351c191e581ee6332cdc092abd73dbd0083a1fa222ddee7dc11',
};
for (const [name, expected] of Object.entries(files)) {
  test('numeric model source review: ' + name, () => {
    const source = readFileSync(new URL('../../' + name, import.meta.url), 'utf8').replaceAll(
      '\r\n',
      '\n'
    );
    assert.equal(
      createHash('sha256').update(source).digest('hex'),
      expected,
      'Review lean/lake/MathTS/Num and update the reviewed source hash for ' + name
    );
  });
}
