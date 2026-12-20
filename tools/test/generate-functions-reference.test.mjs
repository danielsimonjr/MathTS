/**
 * Domain derivation for the generated functions export index
 * (tools/generate-functions-reference.mjs, `deriveDomains`).
 *
 *   node --test tools/test/generate-functions-reference.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deriveDomains } from '../generate-functions-reference.mjs';

const doc = [
  '## Statistics',
  '',
  '| `sum(x)` | Sum |',
  '| `mean(x)` | Mean |',
  '| `median(x)` | Median |',
  '',
  '### Details',
  '',
  'See `sqrt` in Arithmetic.',
  '',
  '## Arithmetic',
  '',
  'Reductions such as `sum` and `median` reuse the Statistics kernels.',
  '',
  '| `sqrt(x)` | Square root |',
  '',
  '## Complete export index',
  '',
  '`mean` `sqrt`',
  '',
].join('\n');

const exports = new Set(['sum', 'mean', 'median', 'sqrt']);

test('a name listed in one section takes that section, and prose subsections are not scanned', () => {
  const { map, ambiguous } = deriveDomains(doc, exports, {});
  assert.equal(map.get('mean'), 'Statistics');
  // `sqrt` appears under Statistics only in its `### Details` prose, which is not scanned.
  assert.equal(map.get('sqrt'), 'Arithmetic');
  assert.deepEqual(
    ambiguous.map((a) => a.name),
    ['median', 'sum']
  );
});

test('a name claimed by two sections is reported with both sections and the first-section guess', () => {
  const { ambiguous } = deriveDomains(doc, exports, {});
  assert.deepEqual(
    ambiguous.find((a) => a.name === 'sum'),
    {
      name: 'sum',
      sections: ['Statistics', 'Arithmetic'],
      assigned: 'Statistics',
    }
  );
});

test('an explicit DOMAIN_SUPPLEMENT home settles a name claimed by two sections', () => {
  const { map, ambiguous } = deriveDomains(doc, exports, { Statistics: ['sum', 'median'] });
  assert.equal(map.get('sum'), 'Statistics');
  assert.equal(map.get('median'), 'Statistics');
  assert.deepEqual(ambiguous, []);
});

test('the supplement overrides the section that mentions a name first', () => {
  const { map } = deriveDomains(doc, exports, { Arithmetic: ['sum'], Statistics: ['median'] });
  assert.equal(map.get('sum'), 'Arithmetic');
});

test('the committed reference doc leaves no multiply-claimed export without an explicit home', async () => {
  const { readFileSync } = await import('node:fs');
  const functions = await import('@danielsimonjr/mathts-functions');
  const text = readFileSync(new URL('../../docs/reference/functions.md', import.meta.url), 'utf8');
  const { ambiguous } = deriveDomains(text, new Set(Object.keys(functions)));
  assert.deepEqual(ambiguous, []);
});
