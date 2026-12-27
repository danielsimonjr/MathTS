/**
 * Domain derivation for the generated functions export index
 * (tools/generate-functions-reference.mjs, `deriveDomains`).
 *
 *   node --test tools/test/generate-functions-reference.test.mjs
 */
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { parseReferenceIndex, UNCATEGORIZED } from '../reference-index.mjs';
import assert from 'node:assert/strict';
import {
  deriveDomains,
  functionLayers,
  escapeMarkdownTableCell,
  renderMarkdownTable,
  formatInventoryClassification,
  formatInventorySurfaces,
  formatInventorySignature,
  formatInventorySummary,
  buildInventoryGapSection,
  missingInventoryExports,
  missingSourceExports,
} from '../generate-functions-reference.mjs';

test('workspace exports keep their CAS, image and signal layers alongside typed and factory FFTs', () => {
  const layers = functionLayers();
  assert.equal(layers.get('poissonBracket'), 'cas');
  assert.equal(layers.get('hessian'), 'cas');
  assert.equal(layers.get('gaussianFilter'), 'image');
  assert.equal(layers.get('padarray'), 'image');
  assert.equal(layers.get('ac2poly'), 'signal');
  assert.equal(layers.get('rfft'), 'signal');
  assert.equal(layers.get('parallelFFT'), 'typed');
  assert.equal(layers.get('fft'), 'factories');
  assert.equal(layers.get('freqz'), 'factories');
});

test('a name in the wrong workspace cannot mask a missing source export', () => {
  const names = ['fft', 'ac2poly', 'rfft'];
  const layers = new Map([
    ['fft', 'factories'],
    ['ac2poly', 'signal'],
    ['rfft', 'signal'],
  ]);
  assert.deepEqual(
    missingSourceExports(names, { functions: ['fft'], signal: ['ac2poly', 'rfft'] }, layers),
    []
  );
  assert.deepEqual(
    missingSourceExports(names, { functions: ['rfft'], signal: ['fft', 'ac2poly'] }, layers),
    ['fft', 'rfft']
  );
});

test('image names must appear in the image source surface even when signal implements them', () => {
  const layers = new Map([['padarray', 'image']]);
  const names = ['padarray'];
  assert.deepEqual(missingSourceExports(names, { image: names }, layers), []);
  assert.deepEqual(missingSourceExports(names, { functions: names, signal: names }, layers), names);
});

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

test('renderMarkdownTable pads columns like Prettier', () => {
  assert.equal(
    renderMarkdownTable(
      ['Name', 'Surfaces'],
      [
        ['`add`', 'functions, expression'],
        ['`x`', 'compat'],
      ]
    ),
    [
      '| Name  | Surfaces              |',
      '| ----- | --------------------- |',
      '| `add` | functions, expression |',
      '| `x`   | compat                |',
    ].join('\n')
  );
});

test('escapeMarkdownTableCell escapes pipes, HTML, backticks and newlines', () => {
  assert.equal(
    escapeMarkdownTableCell('(x: number | string): Array<number>'),
    '(x: number \\| string): Array&lt;number&gt;'
  );
  assert.equal(escapeMarkdownTableCell('a & b'), 'a &amp; b');
  assert.equal(escapeMarkdownTableCell('a`b'), 'a&#96;b');
  assert.equal(escapeMarkdownTableCell('a * b'), 'a \\* b');
  assert.equal(escapeMarkdownTableCell('a\r\nb'), 'a b');
  assert.equal(escapeMarkdownTableCell(null), '');
});

test('formatInventoryClassification names functions, aliases and helpers', () => {
  assert.equal(
    formatInventoryClassification({ classification: 'function', canonicalName: 'add' }),
    'function'
  );
  assert.equal(
    formatInventoryClassification({
      classification: 'alias',
      aliasOf: 'max',
      canonicalName: 'amax',
    }),
    'alias of max'
  );
  assert.equal(
    formatInventoryClassification({ classification: 'helper', canonicalName: 'BigNumber' }),
    'helper'
  );
  assert.equal(formatInventoryClassification(null), 'helper');
});

test('formatInventorySurfaces maps record objects and gap arrays to short labels', () => {
  assert.equal(
    formatInventorySurfaces({ functionsExport: true, expressionScope: true, compatAll: false }),
    'functions, expression'
  );
  assert.equal(
    formatInventorySurfaces({ functionsExport: true, expressionScope: false, compatAll: true }),
    'functions, compat'
  );
  assert.equal(formatInventorySurfaces(['expressionScope', 'compatAll']), 'expression, compat');
  assert.equal(formatInventorySurfaces({ functionsExport: false }), 'none');
});

test('factory products show registered input types instead of the builder overload', () => {
  const record = {
    name: 'sample',
    surfaces: { functionsExport: true },
    signatures: [
      '(name: string, signatures: object): TypedFunction',
      '(...args: unknown[]): unknown',
    ],
  };
  const mod = { sample: { signatures: { 'Array,number': () => 0, Matrix: () => 0 } } };
  assert.equal(formatInventorySignature(record, mod), '(Array, number)');
  assert.throws(() => formatInventorySignature(record, {}), /Missing typed dispatch signatures/);
  assert.equal(formatInventorySignature({ ...record, surfaces: {} }, mod), record.signatures[0]);
});

test('formatInventorySignature uses only the first signature and escapes it', () => {
  assert.equal(
    formatInventorySignature({
      signatures: ['(x: number | Complex): number | Complex', '(x: string): string'],
    }),
    '(x: number \\| Complex): number \\| Complex'
  );
  assert.equal(formatInventorySignature({ signatures: [] }), '');
  assert.equal(formatInventorySignature(null), '');
});

test('formatInventorySummary reports records and classification counts', () => {
  assert.equal(
    formatInventorySummary({
      records: 7472,
      byClassification: { function: 6580, alias: 431, helper: 461 },
    }),
    '7472 records: 6580 function, 431 alias, 461 helper.'
  );
});

test('buildInventoryGapSection renders one row per non-functions name', () => {
  const section = buildInventoryGapSection({
    notFunctionsExports: [
      { name: 'BigNumber', surfaces: ['expressionScope', 'compatAll'] },
      { name: 'AccessorNode', surfaces: ['compatAll'] },
    ],
  });
  assert.match(section, /^### Expression\/compat names that are not functions exports \(2\)/);
  assert.match(section, /\| `BigNumber`\s*\| expression, compat \|/);
  assert.match(section, /\| `AccessorNode`\s*\| compat\s*\|/);
  assert.equal(buildInventoryGapSection({ notFunctionsExports: [] }), '');
});

test('missingInventoryExports reports runtime names absent from the inventory', () => {
  const inventory = {
    records: [
      { name: 'add', surfaces: { functionsExport: true } },
      { name: 'pi', surfaces: { functionsExport: false } },
    ],
  };
  assert.deepEqual(missingInventoryExports(inventory, ['add', 'sin']), ['sin']);
  assert.deepEqual(missingInventoryExports(inventory, ['add']), []);
  assert.deepEqual(missingInventoryExports(null, ['add']), ['add']);
});

import {
  referenceNavigation,
  embedReferencePages,
} from '../function-pages/reference-navigation.mjs';
test('guides link only the declaring functions export and include package-only indexes', () => {
  const reference = [
    '## Complete export index',
    '(2 exports)',
    '### Functions by category',
    '**Arithmetic** (2):',
    '| `add` | exported |',
    '| `constant` | other |',
  ].join('\n');
  const pages = new Map([
    ['functions/functions/a/add.md', '# add\n\n**Surfaces:** functions export, package root'],
    ['functions/core/(root)/add.md', '# add\n\n**Surfaces:** package root'],
    ['functions/core/(root)/index.md', '# core'],
  ]);
  const { guides, markdown } = referenceNavigation(reference, pages);
  assert.ok(markdown.includes('[Arithmetic](guides/a-m/arithmetic.md)'));
  assert.ok(markdown.includes('[core · package root](functions/core/%28root%29/index.md)'));
  const guide = guides.get('guides/a-m/arithmetic.md');
  assert.ok(guide.includes('[`add`](../../functions/functions/a/add.md)'));
  assert.ok(guide.includes('- `constant`\n'));
  pages.set('functions/other/add.md', '# add\n\n**Surfaces:** functions export');
  assert.throws(() => referenceNavigation(reference, pages), /duplicate/);
});
test('domain guides cover the callable index once and give short entries to unpaged names', () => {
  const root = new URL('../../docs/reference/', import.meta.url);
  const reference = readFileSync(new URL('functions.md', root), 'utf8');
  const { domains } = parseReferenceIndex(reference);
  assert.ok(!domains.has(UNCATEGORIZED), 'place new exports in their subject guides');
  const names = new Set();
  const links = reference.matchAll(/^- \[(.+?)\]\((guides\/[^)]+\.md)\)$/gm);
  const seen = new Set();
  for (const [, domain, path] of links) {
    const guide = readFileSync(new URL(path, root), 'utf8');
    const [intro, entries] = guide.split('## Functions\n');
    assert.match(intro, /\[`\w+`\]\(\.\.\/\.\.\/functions\//, domain);
    const listed = [...entries.matchAll(/^- (?:\[)?`([^`]+)`/gm)].map((m) => m[1]);
    assert.deepEqual(listed, domains.get(domain), domain);
    assert.doesNotMatch(entries, /^- `[^`]+`$/m, domain);
    for (const name of listed) {
      assert.ok(!names.has(name), 'duplicate guide entry for ' + name);
      names.add(name);
    }
    seen.add(domain);
  }
  assert.deepEqual(seen, new Set(domains.keys()));
});

test('offline page data round trips without closing the script', () => {
  const start = '<script id="pages" type="application/json">';
  const data = [['functions/foo.md', 'before </script> after']];
  const html = embedReferencePages(start + '[]</script>', data);
  assert.equal(html.split('</script>').length, 2);
  assert.deepEqual(JSON.parse(html.slice(start.length, -9)), data);
  assert.equal(embedReferencePages(html, data), html);
});
