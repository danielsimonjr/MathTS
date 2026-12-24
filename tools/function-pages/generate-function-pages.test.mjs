/**
 * Unit tests for the per-function page generator.
 *
 * Covers the pure helpers (`bucketFunctions`, `simplifyType`, `usageLines`,
 * `renderFactsBlock`), the two-category `buildContext`, and the invariant that the
 * committed pages are in sync with the inventory (`checkPages` returns nothing to fix).
 */
import { deepEqual, equal, ok } from 'node:assert/strict';
import test from 'node:test';

import {
  MAX_DIRECT_FILES,
  buildContext,
  bucketFunctions,
  fileStems,
  checkPages,
  loadInventory,
  renderFactsBlock,
  selectedFunctions,
  simplifyType,
  usageLines,
} from './generate-function-pages.mjs';

/** Builds one minimal selected-function record. */
function makeRecord({ name, pkg, cat, file }) {
  return {
    classification: 'function',
    surfaces: { functionsExport: true },
    name,
    package: pkg,
    category: cat,
    sourceFile: file,
    signatures: ['(a: number): number'],
  };
}

/** A synthetic two-category inventory. `gamma`'s block must not cite trig names. */
function twoCategoryInventory() {
  return {
    records: [
      makeRecord({ name: 'alpha', pkg: 'trigonometry', cat: 'trig-dispatch', file: 'a.ts' }),
      makeRecord({ name: 'alphaSibling', pkg: 'trigonometry', cat: 'trig-dispatch', file: 'a.ts' }),
      makeRecord({ name: 'beta', pkg: 'trigonometry', cat: 'trig-dispatch', file: 'b.ts' }),
      makeRecord({ name: 'alpha', pkg: 'geometry', cat: 'regions', file: 'other.ts' }),
      makeRecord({ name: 'gamma', pkg: 'geometry', cat: 'regions', file: 'r.ts' }),
      makeRecord({ name: 'gammaSibling', pkg: 'geometry', cat: 'regions', file: 'r.ts' }),
      makeRecord({ name: 'delta', pkg: 'geometry', cat: 'regions', file: 'd.ts' }),
    ],
    aliases: [],
  };
}

test('selectedFunctions covers every category of wave 1-3', () => {
  const inventory = loadInventory();
  const functions = selectedFunctions(inventory);
  // 46 trig + 225 regions + 201 wave-3 pages: the polyshape pair `isInterior` and
  // `isinterior` differ only by case and each keeps its own page.
  equal(functions.length, 472);
  ok(functions.every((r) => r.classification === 'function' && r.surfaces.functionsExport));
  const categories = [
    'trigonometry/trig-dispatch',
    'geometry/regions',
    'geometry/(root)',
    'geometry/hulls-tessellation',
    'geometry/intersections',
    'geometry/polygons-predicates',
    'geometry/polyshape',
    'geometry/shapes',
    'geometry/spatial',
    'geometry/transforms',
    'geometry/triangulation',
  ];
  ok(functions.every((r) => categories.includes(`${r.package}/${r.category}`)));
});

test('fileStems gives each case-only spelling its own page', () => {
  const stems = fileStems(['isInterior', 'isinterior', 'holes']);
  equal(stems.get('isInterior'), 'isInterior');
  equal(stems.get('isinterior'), 'isinterior-2');
  equal(stems.get('holes'), 'holes');
  // No collision: the stem is the name itself.
  deepEqual([...fileStems(['a', 'b', 'c']).values()], ['a', 'b', 'c']);
  const inventory = loadInventory();
  const selected = selectedFunctions(inventory);
  ok(selected.some((r) => r.name === 'isInterior'));
  ok(selected.some((r) => r.name === 'isinterior'));
  const polyCtx = buildContext(inventory).contexts.get('geometry/polyshape');
  equal(polyCtx.stemBy.get('isInterior'), 'isInterior');
  equal(polyCtx.stemBy.get('isinterior'), 'isinterior-2');
  ok(
    !renderFactsBlock(polyCtx.byName.get('isInterior'), polyCtx).includes(
      '**Aliases:** `isinterior`'
    )
  );
});

test('bucketFunctions keeps every trig bucket within the direct-file limit', () => {
  const inventory = loadInventory();
  const names = selectedFunctions(inventory)
    .filter((r) => r.package === 'trigonometry')
    .map((r) => r.name);
  const buckets = bucketFunctions(names, MAX_DIRECT_FILES);
  const total = buckets.reduce((sum, b) => sum + b.names.length, 0);
  equal(total, 46);
  ok(buckets.every((b) => b.names.length <= MAX_DIRECT_FILES));
  ok(buckets.length > 1);
  const flat = buckets.flatMap((b) => b.names);
  deepEqual(flat, names.slice().sort());
});

test('bucketFunctions chunks a single letter that alone exceeds the limit', () => {
  // The 41 `region*` names of geometry/regions exceed 25 with one more r name.
  const inventory = loadInventory();
  const names = selectedFunctions(inventory)
    .filter((r) => r.package === 'geometry' && r.category === 'regions' && /^r/i.test(r.name))
    .map((r) => r.name);
  equal(names.length, 41);
  const buckets = bucketFunctions(names, MAX_DIRECT_FILES);
  deepEqual(
    buckets.map((b) => b.dir),
    ['r-1', 'r-2']
  );
  ok(buckets.every((b) => b.names.length <= MAX_DIRECT_FILES));
  const total = buckets.reduce((sum, b) => sum + b.names.length, 0);
  equal(total, 41);
  const flat = buckets.flatMap((b) => b.names);
  deepEqual(flat, names.slice().sort());
});

test('Two categories get independent buckets and a per-category See Also scope', () => {
  const inventory = twoCategoryInventory();
  const ctx = buildContext(inventory);
  equal(ctx.categories.length, 2);
  const trigCtx = ctx.contexts.get('trigonometry/trig-dispatch');
  const geoCtx = ctx.contexts.get('geometry/regions');
  equal(trigCtx.functions.length, 3);
  equal(geoCtx.functions.length, 4);
  // The same name in both categories maps into that category's own buckets; a name is
  // never shadowed by the other category's bucket.
  equal(trigCtx.nameToDir.get('alpha'), 'a-b');
  equal(geoCtx.nameToDir.get('alpha'), 'a-g');
  // See Also never cites a function of another category.
  const sibling = geoCtx.functions.find((r) => r.name === 'gammaSibling');
  const block = renderFactsBlock(sibling, geoCtx);
  // The trig-dispatch `alpha` and `alphaSibling` share alphaSibling's file only inside
  // their own category; they must never be cited on a geometry page.
  ok(!block.includes('alphaSibling'));
  ok(!block.includes('[`gammaSibling`]'));
  ok(block.includes('[`gamma`]'));
});

test('simplifyType strips import(...) qualification', () => {
  equal(
    simplifyType('(a: import("@pkg").Complex): import("@pkg").Complex'),
    '(a: Complex): Complex'
  );
  equal(simplifyType('(a: number): number'), '(a: number): number');
});

test('usageLines writes a Promise-returning signature as a declaration', () => {
  const record = { name: 'wait', signatures: ['(ms: number): Promise<void>', '(): number'] };
  deepEqual(usageLines(record), ['function wait(ms: number): Promise<void>;', 'wait(): number']);
});

test('usageLines prefixes the function name to each signature', () => {
  const record = { name: 'sin', signatures: ['(a: number): number'] };
  deepEqual(usageLines(record), ['sin(a: number): number']);
});

test('renderFactsBlock emits package, source, usage and a same-category see-also', () => {
  const inventory = loadInventory();
  const ctx = buildContext(inventory);
  const geoCtx = ctx.contexts.get('geometry/regions');
  const octahedron = geoCtx.byName.get('octahedron');
  const block = renderFactsBlock(octahedron, geoCtx);
  ok(block.includes('@danielsimonjr/mathts-geometry'));
  ok(block.includes('geometry/src/regions/region-queries/region-constructors.ts'));
  ok(block.includes('octahedron(edgeLength?: number, opts?: OctahedronOptions)'));
  ok(block.includes('**See Also:**'));
});

test('checkPages reports nothing when the committed pages are in sync', () => {
  deepEqual(checkPages(), []);
});
