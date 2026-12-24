/**
 * Unit tests for the per-function page generator.
 *
 * Covers the pure helpers (`bucketFunctions`, `simplifyType`, `usageLines`, `renderFactsBlock`)
 * against the committed inventory, plus the invariant that the committed pages are in sync
 * with the inventory (`checkPages` returns nothing to fix).
 */
import { deepEqual, equal, ok } from 'node:assert/strict';
import test from 'node:test';

import {
  MAX_DIRECT_FILES,
  bucketFunctions,
  checkPages,
  loadInventory,
  renderFactsBlock,
  selectedFunctions,
  simplifyType,
  usageLines,
} from './generate-function-pages.mjs';

test('selectedFunctions returns only public functions in the covered categories', () => {
  const inventory = loadInventory();
  const functions = selectedFunctions(inventory);
  equal(functions.length, 46);
  ok(functions.every((r) => r.classification === 'function' && r.surfaces.functionsExport));
  ok(functions.every((r) => `${r.package}/${r.category}` === 'trigonometry/trig-dispatch'));
});

test('bucketFunctions keeps every bucket within the direct-file limit', () => {
  const inventory = loadInventory();
  const names = selectedFunctions(inventory).map((r) => r.name);
  const buckets = bucketFunctions(names, MAX_DIRECT_FILES);
  const total = buckets.reduce((sum, b) => sum + b.names.length, 0);
  equal(total, 46);
  ok(buckets.every((b) => b.names.length <= MAX_DIRECT_FILES));
  // A single 46-name set must split into more than one bucket.
  ok(buckets.length > 1);
  // Buckets are in alphabetical order and each is internally sorted.
  const flat = buckets.flatMap((b) => b.names);
  deepEqual(flat, names.slice().sort());
});

test('simplifyType strips import(...) qualification', () => {
  equal(
    simplifyType('(a: import("@pkg").Complex): import("@pkg").Complex'),
    '(a: Complex): Complex'
  );
  equal(simplifyType('(a: number): number'), '(a: number): number');
});

test('usageLines prefixes the function name to each signature', () => {
  const record = { name: 'sin', signatures: ['(a: number): number'] };
  deepEqual(usageLines(record), ['sin(a: number): number']);
});

test('renderFactsBlock emits package, source, usage and see-also', () => {
  const inventory = loadInventory();
  const ctx = {
    inventory,
    byName: new Map(inventory.records.map((r) => [r.name, r])),
    nameToDir: new Map(inventory.records.map((r) => [r.name, 'x'])),
    categoryFunctions: selectedFunctions(inventory),
  };
  const sin = inventory.records.find(
    (r) => r.package === 'trigonometry' && r.category === 'trig-dispatch' && r.name === 'sin'
  );
  const block = renderFactsBlock(sin, ctx);
  ok(block.includes('@danielsimonjr/mathts-trigonometry'));
  ok(block.includes('trigonometry/src/trig-dispatch/trigonometry.ts'));
  ok(block.includes('sin(a: number): number'));
  ok(block.includes('**See Also:**'));
});

test('checkPages reports nothing when the committed pages are in sync', () => {
  deepEqual(checkPages(), []);
});
