import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

// A mismatch calls for review of the corresponding Lean model and comparisons.
const files = {
  'functions/src/numeric/elementwise-and-fitting/interval.ts':
    '938414ea756bc42deae55e6fde03cb8b370c0bbe7186b7098c5d74b5e8a43b6a',
  'core/src/numeric/stable.ts': 'b4739fb6a59292e579db19a8f10a16a4e5d6c3743eb7cc2647ad54afde79b531',
  'core/src/types/bigint-gcd.ts':
    'ed01a21298b48d70f5e5f2c1ece6c3195982b7bfaf4b1e0bd5dfae0aef0f2fc2',
  'core/src/types/fraction/fraction.ts':
    '3b02ce86a0701c3c8035e5f1f96c92ff9e463bfe8983a0d80ee84d214f2eb988',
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
