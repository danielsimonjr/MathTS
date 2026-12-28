/**
 * Unit tests for the per-function page generator.
 *
 * Covers the pure helpers (`bucketFunctions`, `simplifyType`, `usageLines`,
 * `renderFactsBlock`), the multi-category `buildContext`, and the invariant that the
 * committed pages are in sync with the inventory (`checkPages` returns nothing to fix).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { deepEqual, equal, ok } from 'node:assert/strict';
import test from 'node:test';
import { dispatchReader } from './dispatch.mjs';
import { needsUsage, usageReader } from './usage.mjs';

import {
  CATEGORIES,
  MAX_DIRECT_FILES,
  PUBLIC_API_ONLY_CATEGORIES,
  PACKAGE_ROOT_PAGED_CATEGORIES,
  buildContext,
  bucketFunctions,
  buildProseCarryIndex,
  checkPages,
  collectProse,
  CREATE_FACTORY_EXCLUDED_CATEGORIES,
  fileStems,
  pagePairIndex,
  pagePath,
  renderIndex,
  linkSeeAlso,
  listPages,
  loadInventory,
  loadPackageRootPagedNames,
  loadPublicApiNames,
  renderFactsBlock,
  resolveUnresolvedRecord,
  selectedFunctions,
  simplifyType,
  surfacesLine,
  usageLines,
  writePage,
} from './generate-function-pages.mjs';

/** The repository root (two levels above this test file). */
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * Builds one minimal selected-function record.
 *
 * @param name - The function name.
 * @param pkg - The package directory name.
 * @param cat - The category.
 * @param file - The source file, relative to the repo root.
 * @returns {object} A minimal record shaped like an inventory record.
 */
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

const EXPECTED_PER_CATEGORY = {
  'trigonometry/trig-dispatch': 46,
  'geometry/regions': 225,
  'geometry/(root)': 25,
  'geometry/hulls-tessellation': 9,
  'geometry/intersections': 8,
  'geometry/polygons-predicates': 19,
  'geometry/polyshape': 38,
  'geometry/shapes': 38,
  'geometry/spatial': 8,
  'geometry/transforms': 36,
  'geometry/triangulation': 20,
  'core/types': 93,
  'core/type-guards': 32,
  'core/numeric': 31,
  'core/factory-substrate': 8,
  'core/special-functions': 1,
  'core/decimal': 1,
  'core/collections': 1,
  'core/config': 2,
  'core/error': 4,
  'core/function-registry': 1,
  'core/typed-function': 8,
  'functions/numbertheory': 144,
  'functions/combinatorics': 128,
  'statistics/families': 241,
  'functions/finance': 28,
  'functions/composite': 17,
  'functions/support': 24,
  'matrix/types': 11,
  'matrix/bridge': 8,
  'matrix/(root)': 43,
  'matrix/backends': 14,
  'expression/scalar-tree': 25,
  'expression/compiler': 1,
  'expression/evaluator': 4,
  'expression/node': 12,
  'expression/worksheet': 1,
  'arithmetic/ufuncs': 73,
  'arithmetic/arith-dispatch': 55,
  'arithmetic/arith-factories': 29,
  'trigonometry/trig-factories': 19,
  'statistics/descriptive-measures': 152,
  'statistics/distribution-functions': 120,
  'functions/scalar': 81,
  'functions/pde': 114,
  'functions/signal': 590,
  'functions/typed': 767,
  'functions/numeric': 420,
  'plot/charts': 17,
  'plot/three': 3,
  'plot/render': 1,
  'functions/graph': 291,
  'functions/control': 181,
  'functions/special': 390,
  'statistics/named-distributions': 56,
  'statistics/correlation-measures': 46,
  'statistics/distribution-api': 45,
  'statistics/experimental-design': 44,
  'statistics/tests-of-significance': 30,
  'statistics/parallel-summaries': 27,
  'statistics/matlab-fitting': 25,
  'statistics/api-bindings': 24,
  'statistics/probability-laws': 18,
  'statistics/matlab-procedures': 15,
  'statistics/random-generators': 13,
  'statistics/random-objects': 11,
  'statistics/counting': 11,
  'statistics/survival-analysis': 10,
  'statistics/matlab-inference': 8,
  'statistics/quality-control': 7,
  'statistics/copulas': 7,
  'statistics/spatial-statistics': 6,
  'statistics/matlab-simulation': 6,
  'statistics/likelihood-estimation': 5,
  'statistics/random-variables': 4,
  'statistics/matlab-two-sample': 3,
  'statistics/process-distributions': 3,
  'statistics/smoothed-densities': 2,
  'statistics/learned-distributions': 1,
  'topology/(root)': 35,
  'lie/(root)': 13,
  'knots/(root)': 38,
  'fusion/(root)': 19,
  'algebra/(root)': 35,
  'functions/image': 373,
  'functions/cas': 420,
  'functions/factories': 117,
  'functions/gpu-kernels': 6,
  'functions/matrix-functions': 6,
  'functions/ml': 5,
  'functions/statistics': 2,
  'functions/shared': 2,
  'functions/wasm': 2,
  'gpu/(root)': 21,
  'autograd/(root)': 5,
  'typed-function/(root)': 19,
  'statistics/(root)': 22,
  'parallel/workerpool': 24,
  'assembly/(root)': 10,
  'assembly/ops': 213,
  'assembly/array-kernels': 57,
  'assembly/matrix-kernels': 5,
  'assembly/types': 1,
  'matrix/operations': 313,
  'workbook/(root)': 1,
  'workbook/document': 18, // includes packWorkbook and extractWorkbook, topologicalSort is paged by functions/typed
  'workbook/execution': 2,
  'workbook/render': 3,
  'statistics/statistical-models': 169,
  'statistics/stochastic-processes': 103,
  'statistics/statistical-inference': 68,
  'statistics/spatial-clustering': 61,
  'parallel/(root)': 1,
  'parallel/operations': 40,
  'parallel/strategies': 9,
};

test('selectedFunctions covers every category with the committed inventory counts', () => {
  const inventory = loadInventory();
  const functions = selectedFunctions(inventory);
  const counts = {};
  for (const r of functions) {
    const key = `${r.package}/${r.category}`;
    ok(key in EXPECTED_PER_CATEGORY, `unexpected category ${key}`);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  deepEqual(counts, EXPECTED_PER_CATEGORY);
  equal(
    functions.length,
    Object.values(EXPECTED_PER_CATEGORY).reduce((a, b) => a + b, 0)
  );
  // A wave-3-to-6 page carried the functions-export surface; a wave-7 kernels page carries
  // only the package-root surface of a pair in PACKAGE_ROOT_PAGED_CATEGORIES.
  ok(
    functions.every(
      (r) =>
        r.classification === 'function' &&
        (r.surfaces.functionsExport === true ||
          (r.surfaces.packageRoot === true &&
            PACKAGE_ROOT_PAGED_CATEGORIES.has(`${r.package}/${r.category}`)))
    ),
    'every selected record pages through the functions export or a paged package root'
  );
});

test('#3094 moved implementations keep their functions page and link to the owner', () => {
  const pages = selectedFunctions(loadInventory());
  for (const [name, category, prefix] of [
    ['poissonBracket', 'cas', 'cas/src/domain/vector-fields/'],
    ['argrelmin', 'signal', 'signal/src/signal/'],
    ['parallelFFT', 'typed', 'signal/src/typed/'],
    ['interpft', 'numeric', 'signal/src/numeric/'],
    ['jacobiAM', 'special', 'signal/src/special/'],
    ['gaussianFilter', 'image', 'image/src/img-spatial/'],
    ['padarray', 'image', 'signal/src/image/'],
    ['resetGpuFft', 'gpu-kernels', 'gpu/src/dispatch/'],
    ['RankedMin', 'statistics', 'statistics/src/descriptive-measures/'],
  ]) {
    const matches = pages.filter((r) => r.name === name);
    equal(matches.length, 1, name);
    const [page] = matches;
    equal(page.package, 'functions', name);
    equal(page.category, category, name);
    ok(page.sourceFile.startsWith(prefix), name);
    ok(existsSync(join(REPO, page.sourceFile)), name);
  }
});

test('selectedFunctions excludes every non-public name of a wave-6 statistics category', () => {
  const inventory = loadInventory();
  const statistics = selectedFunctions(inventory).filter((r) => r.package === 'statistics');
  // Names docs/api/API.md does not list for the @danielsimonjr/mathts-statistics root
  // (nor, since wave 7, for the @danielsimonjr/mathts-functions re-export root): the DI
  // factories of `(root)` (createMax, createMean, createMin, createStd, createSum,
  // createVariance). The wrapper `logSoftmax`, the correlation measures `energyDistance`
  // and `wassersteinDistance`, the parallel-summary lifecycle helpers, the counting
  // helper `bernoulliNumbers` and the probability-laws specials that only the
  // mathts-functions root exports all page since wave 7's listing-gate fix (#3020).
  const notPublic = [
    'createMax',
    'createMean',
    'createMin',
    'createStd',
    'createSum',
    'createVariance',
  ];
  deepEqual(
    statistics.filter((r) => notPublic.includes(r.name)).map((r) => r.name),
    []
  );
  // A public name of each shape (DI factory drop-out, wrapper, special, helper) pages.
  const public_ = [
    'normrnd',
    'corrcoef',
    'copulafit',
    'mle',
    'ksdensity',
    'beta',
    'lgamma',
    'logSoftmax',
    'bernoulliNumbers',
    'betainc',
    'erfc',
    'erfinv',
    'gammainc',
    'wofz',
    'initializeStatistics',
    'terminateStatistics',
    'kendallTauTest',
    'mutualInformation',
    'energyDistance',
    'wassersteinDistance',
  ];
  for (const name of public_) {
    ok(
      statistics.some((r) => r.name === name),
      `${name} stays selected`
    );
  }
  // The `(root)` pseudo-category selects nothing but the wave-7 kernels names: every other
  // record of it is a `create*` DI factory that the api index excludes. The kernels names
  // are listed in the statistics root section of API.md.
  deepEqual(
    statistics.filter((r) => r.category === '(root)').map((r) => r.name),
    [
      'assertNumpyQuantileMethod',
      'assertQuantileParams',
      'blendNumber',
      'countNumberLeaves',
      'exactOrder',
      'flattenForStatistics',
      'foldNumberLeaves',
      'harrellDavisQuantile',
      'isConstantArrayLike',
      'orderedSquaredDeviations',
      'orderStatistics',
      'parseQuantileThirdArg',
      'partitionSelectInPlace',
      'productNumberLeaves',
      'quantileOfSorted',
      'quantileOfUnsorted',
      'quantilePlan',
      'quantilePlanFromParams',
      'reduceExtreme',
      'rejectMisusedIndexedSum',
      'sumNumberLeaves',
      'typedArrayPairToNumbers',
    ].sort()
  );
});

test('the public-only filter is scoped to the wave-6 statistics categories', () => {
  // A record of a category outside the set keeps its coverage even when docs/api/API.md
  // does not list its name, so no committed page of an earlier wave turns into an orphan.
  const inventory = twoCategoryInventory();
  const notListed = makeRecord({
    name: 'notListedAnywhere',
    pkg: 'statistics',
    cat: 'families',
    file: 'f.ts',
  });
  const listedInPublicOnly = makeRecord({
    name: 'notListedAnywhere',
    pkg: 'statistics',
    cat: 'counting',
    file: 'f.ts',
  });
  inventory.records.push(notListed, listedInPublicOnly);
  const selected = selectedFunctions(inventory);
  ok(selected.includes(notListed), 'an earlier-wave category keeps its coverage');
  ok(!selected.includes(listedInPublicOnly), 'a wave-6 category drops the unlisted name');
});

test('a wave-6 statistics record the functions root re-exports pages through the functions listing', () => {
  // The listed-name gate checks the functions-export set: a statistics record whose
  // public listing sits under `@danielsimonjr/mathts-functions` — the api-bindings
  // wrapper, the probability-laws specials, the scipy-style tests of
  // `statistical-inference` — is public because that section lists it, so it pages even
  // though the statistics root does not list it (#3020 wave 7).
  const reexported = makeRecord({
    name: 'logSoftmax',
    pkg: 'statistics',
    cat: 'api-bindings',
    file: 'statistics/src/api-bindings/sample-reductions.ts',
  });
  const unlisted = makeRecord({
    name: 'listedNowhere',
    pkg: 'statistics',
    cat: 'api-bindings',
    file: 'statistics/src/api-bindings/sample-reductions.ts',
  });
  const rootless = makeRecord({
    name: 'unrooted',
    pkg: 'statistics',
    cat: 'api-bindings',
    file: 'statistics/src/api-bindings/sample-reductions.ts',
  });
  const inventory = { records: [reexported, unlisted, rootless], aliases: [] };
  const apiNames = new Map([
    ['@danielsimonjr/mathts-statistics', new Set(['unrooted'])],
    ['@danielsimonjr/mathts-functions', new Set(['logSoftmax'])],
  ]);
  deepEqual(
    selectedFunctions(inventory, apiNames).map((r) => r.name),
    ['logSoftmax', 'unrooted'],
    'a functions-listed name pages; a name listed by neither section does not'
  );
  // The gate still binds: a record listed by no section pages nothing, so the pages
  // keep naming only the public API.
  deepEqual(
    selectedFunctions(inventory, new Map()).map((r) => r.name),
    [],
    'an unreadable API index still pages nothing from a public-API-only category'
  );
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

test('fileStems disambiguates names that differ only by case', () => {
  const stems = fileStems(['HadamardMatrix', 'hadamardMatrix', 'blockDiag']);
  equal(stems.get('HadamardMatrix'), 'HadamardMatrix');
  equal(stems.get('hadamardMatrix'), 'hadamardMatrix-2');
  equal(stems.get('blockDiag'), 'blockDiag');
  // No collision: the stem is the name itself.
  deepEqual([...fileStems(['a', 'b', 'c']).values()], ['a', 'b', 'c']);
});

test('every category buckets its functions within the direct-file limit', () => {
  const inventory = loadInventory();
  const ctx = buildContext(inventory);
  const counts = new Map([
    ['trigonometry/trig-dispatch', 46],
    ['geometry/regions', 225],
    ['arithmetic/ufuncs', 73],
    ['arithmetic/arith-dispatch', 55],
    ['arithmetic/arith-factories', 29],
    ['trigonometry/trig-factories', 19],
    ['functions/graph', 291],
    ['functions/control', 181],
  ]);
  for (const [category, count] of counts) {
    const categoryCtx = ctx.contexts.get(category);
    equal(categoryCtx.functions.length, count);
    ok(categoryCtx.buckets.every((b) => b.names.length <= MAX_DIRECT_FILES));
    const total = categoryCtx.buckets.reduce((sum, b) => sum + b.names.length, 0);
    equal(total, count);
    const flat = categoryCtx.buckets.flatMap((b) => b.names);
    // Buckets group by lower-cased first letter, so uppercase names sit inside their
    // lower-case letter bucket rather than in the global code-point order.
    deepEqual(flat.slice().sort(), categoryCtx.functions.map((r) => r.name).sort());
  }
});

test('bucketFunctions keeps every trig bucket within the direct-file limit', () => {
  const inventory = loadInventory();
  const names = selectedFunctions(inventory)
    .filter((r) => r.package === 'trigonometry' && r.category === 'trig-dispatch')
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

test('fileStems keeps both pages for names that differ only by case', () => {
  deepEqual(
    fileStems(['HadamardMatrix', 'hadamardMatrix', 'hadamard', 'alpha']),
    new Map([
      ['HadamardMatrix', 'HadamardMatrix'],
      ['hadamardMatrix', 'hadamardMatrix-2'],
      ['hadamard', 'hadamard'],
      ['alpha', 'alpha'],
    ])
  );
});

test('fileStems is the identity map for names without a case collision', () => {
  const names = ['sin', 'cos', 'tan'];
  deepEqual(
    fileStems(names),
    new Map([
      ['sin', 'sin'],
      ['cos', 'cos'],
      ['tan', 'tan'],
    ])
  );
});

test('usageLines writes a Promise-returning signature as a function declaration', () => {
  const record = {
    name: 'runScalarSearch',
    signatures: [
      '(problem: ScalarSearchRunProblem, options: ScalarSearchRunOptions): Promise<never>',
    ],
  };
  deepEqual(usageLines(record), [
    'function runScalarSearch(problem: ScalarSearchRunProblem, options: ScalarSearchRunOptions): Promise<never>;',
  ]);
});

test('checkPages accepts a wrapped Promise-returning usage line as current', async () => {
  // The declaration form is longer than Prettier's print width, so the committed block
  // wraps the line; the expected block goes through the same Prettier pass, so the
  // byte-equal comparison reads the wrapped line as current.
  const ctx = buildContext(loadInventory());
  const runScalarSearch = ctx.contexts.get('functions/scalar').byName.get('runScalarSearch');
  const problems = (await checkPages()).filter((p) => p.includes('runScalarSearch'));
  ok(runScalarSearch !== undefined);
  deepEqual(problems, []);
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
  const async = {
    name: 'encrypt',
    signatures: ['(key: string, data: string): Promise<string>'],
  };
  deepEqual(usageLines(async), ['function encrypt(key: string, data: string): Promise<string>;']);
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

test('selectedFunctions excludes the unmatched create* DI factories of a factory-excluded category', () => {
  const inventory = loadInventory();
  const numeric = selectedFunctions(inventory).filter(
    (r) => r.package === 'functions' && r.category === 'numeric'
  );
  // createMesh and createSpace are public through the @danielsimonjr/mathts-plot root, which
  // re-exports them, so the factory exclusion no longer drops them: their pages document the
  // public builders.
  deepEqual(
    numeric
      .filter((r) => /^create[A-Z]/.test(r.name))
      .map((r) => r.name)
      .sort(),
    ['createMesh', 'createSpace']
  );
  // The one create* record the index never lists stays excluded.
  const excluded = ['createOptimProblem'];
  deepEqual(numeric.filter((r) => excluded.includes(r.name)).length, 0);
  // Counts stay consistent with the pinned per-category expectation.
  equal(numeric.length, EXPECTED_PER_CATEGORY['functions/numeric']);
});

test('the factory exclusion stays scoped to its category', () => {
  // A same-named create* record of a category outside the exclusion set keeps coverage,
  // so no committed page of an earlier wave turns into an orphan. Inside the set, the only
  // kept create* records are the two names the public API index lists somewhere.
  const inventory = loadInventory();
  const kept = selectedFunctions(inventory).filter((r) => /^create[A-Z]/.test(r.name));
  const dropped = kept.filter(
    (r) =>
      CREATE_FACTORY_EXCLUDED_CATEGORIES.has(`${r.package}/${r.category}`) &&
      !['createMesh', 'createSpace'].includes(r.name)
  );
  deepEqual(dropped, [], `unexpected create* selection inside an excluded category: ${dropped}`);
  ok(kept.length > 0, 'earlier waves cover create* factory pages; the filter must not remove them');
});

test('selectedFunctions excludes createUnit, the create* factory of functions/factories', () => {
  const inventory = loadInventory();
  const factories = selectedFunctions(inventory).filter(
    (r) => r.package === 'functions' && r.category === 'factories'
  );
  deepEqual(
    factories.filter((r) => /^create[A-Z]/.test(r.name)).map((r) => r.name),
    []
  );
  // `createUnit` exists in the inventory with functionsExport, but is not listed in
  // docs/api/API.md for the package root entry point, so it is not a public export here.
  const unit = inventory.records.find(
    (r) => r.package === 'functions' && r.category === 'factories' && r.name === 'createUnit'
  );
  ok(unit !== undefined && unit.surfaces?.functionsExport === true);
  // The category's public functions stay covered.
  equal(factories.length, EXPECTED_PER_CATEGORY['functions/factories']);
});

test('a create* record is paged exactly when some package root lists it', () => {
  const inventory = loadInventory();
  const paged = selectedFunctions(inventory)
    .filter(
      (r) =>
        /^create[A-Z]/.test(r.name) &&
        CREATE_FACTORY_EXCLUDED_CATEGORIES.has(`${r.package}/${r.category}`)
    )
    .map((r) => r.name);
  deepEqual(paged.sort(), ['createMesh', 'createSpace']);
  // Both names are listed under the re-exporting @danielsimonjr/mathts-plot root.
  const byPkg = loadPublicApiNames();
  ok(byPkg.get('@danielsimonjr/mathts-plot')?.has('createMesh') === true);
  ok(byPkg.get('@danielsimonjr/mathts-plot')?.has('createSpace') === true);
  // A create* record of the same category that no package root lists stays out.
  ok(inventory.records.some((r) => r.name === 'createOptimProblem' && r.package === 'functions'));
  deepEqual(
    selectedFunctions(inventory).filter((r) => r.name === 'createOptimProblem'),
    []
  );
});

test('a listed create* record of an excluded category gets its page from the declaring package', () => {
  // The record stays under functions/numeric: the page documents the declaring package, and
  // the package root that re-exports the name links it.
  const listed = makeRecord({
    name: 'createGauge',
    pkg: 'functions',
    cat: 'numeric',
    file: 'f.ts',
  });
  const unlisted = makeRecord({
    name: 'createOptimProblem',
    pkg: 'functions',
    cat: 'numeric',
    file: 'g.ts',
  });
  const inventory = { records: [listed, unlisted], aliases: [] };
  const apiNames = new Map([['@danielsimonjr/mathts-plot', new Set(['createGauge'])]]);
  deepEqual(
    selectedFunctions(inventory, apiNames).map((r) => r.name),
    ['createGauge'],
    'the listed re-export is paged'
  );
  deepEqual(
    selectedFunctions(inventory, new Map()).map((r) => r.name),
    [],
    'an unlisted create* factory of the category pages nothing'
  );
});

test('checkPages reports nothing when the committed pages are in sync', async () => {
  deepEqual(await checkPages(), []);
});

/** One package-root-only record of a category this generator already covers. */
function packageRootRecord({ name = 'matMul', pkg = 'matrix', cat = '(root)' } = {}) {
  return {
    classification: 'function',
    surfaces: {
      functionsExport: false,
      expressionScope: false,
      compatAll: false,
      packageRoot: true,
    },
    name,
    package: pkg,
    category: cat,
    sourceFile: `${pkg}/src/math/matmul.ts`,
    signatures: ['(a: Matrix, b: Matrix): Matrix'],
  };
}

test('a package-root record is paged through the wave-7 package-root rule', () => {
  const inventory = { records: [packageRootRecord()], aliases: [] };
  const apiNames = new Map([['@danielsimonjr/mathts-matrix', new Set(['matMul'])]]);

  // A package-root-only record of a pair outside PACKAGE_ROOT_PAGED_CATEGORIES stays out of
  // the pages even though its package/category pair is already covered.
  const bridgeRecord = packageRootRecord({ name: 'bridgeOnly', pkg: 'matrix', cat: 'bridge' });
  deepEqual(selectedFunctions({ records: [bridgeRecord], aliases: [] }, apiNames, new Map()), []);

  // A parallel package-root-only record with an unlisted name pages nothing, even inside a
  // committed wave-7 parallel pair.
  const parallelRecord = packageRootRecord({
    name: 'parallelOnly',
    pkg: 'parallel',
    cat: 'workerpool',
  });
  deepEqual(selectedFunctions({ records: [parallelRecord], aliases: [] }, apiNames, new Map()), []);
  // `matrix/(root)` is a committed wave-7 pair: the listed and still-unlinked gates decide
  // inside it, without any set mutation.
  deepEqual(
    selectedFunctions(inventory, apiNames, new Map([])).map((r) => r.name),
    ['matMul'],
    'a listed, still-unlinked name of a package-root paged category gets its page'
  );
  deepEqual(
    selectedFunctions(inventory, apiNames, new Map([['matMul', new Set(['functions/cas'])]])),
    [],
    'a name another pair already pages gets nothing: a second page would duplicate it'
  );
  deepEqual(
    selectedFunctions(inventory, new Map([['@danielsimonjr/mathts-matrix', new Set()]]), new Map()),
    [],
    'a name docs/api/API.md does not list for the package gets no page'
  );
  deepEqual(
    selectedFunctions(inventory, new Map(), new Map()),
    [],
    'an unreadable API index pages nothing from that category'
  );
  // A record that carries the functions-export surface keeps its page whatever the rule
  // says, so an earlier wave never loses a page.
  const exported = { ...packageRootRecord(), surfaces: { functionsExport: true } };
  deepEqual(
    selectedFunctions({ records: [exported], aliases: [] }, apiNames, new Map()).map((r) => r.name),
    ['matMul']
  );
});

test('a public-API-only category pages the functions-export surface only', () => {
  // A pair outside the wave-7 package-root set keeps its authored functions-export catalog:
  // a listed name that only the package root exports gets no page there.
  const rootOnly = makeRecord({
    name: 'cumsum',
    pkg: 'statistics',
    cat: 'api-bindings',
    file: 's.ts',
  });
  rootOnly.surfaces = { functionsExport: false, packageRoot: true };
  const unlisted = makeRecord({
    name: 'unlisted',
    pkg: 'statistics',
    cat: 'api-bindings',
    file: 's.ts',
  });
  const inventory = { records: [rootOnly, unlisted], aliases: [] };
  const apiNames = new Map([['@danielsimonjr/mathts-statistics', new Set(['cumsum'])]]);
  deepEqual(selectedFunctions(inventory, apiNames), []);
  // The set holds the 30 wave-6 statistics categories; the wave-7 package-root-only pairs
  // are the gpu package root, the five assembly pairs, the seven core pairs, the four
  // matrix pairs, the four parallel pairs of the parallel lane, the five expression pairs
  // of the expression lane, the three plot pairs, the autograd package root, the
  // typed-function package root, the two statistics kernels pairs and the four
  // workbook pairs, which page the package-root surface only.
  equal(PUBLIC_API_ONLY_CATEGORIES.size, 30);
  for (const pair of PUBLIC_API_ONLY_CATEGORIES) ok(pair.startsWith('statistics/'), pair);
  // Wave 7 pages the package-root surface through the package-root pairs (#3020): the
  // statistics section of API.md lists the two statistics pairs, and the gpu package
  // ships no functions export, so the gpu/(root) pages are the public listing for it; the
  // four parallel pairs page the package-root surface of this lane, and the four core pairs
  // joined in the core lane; core/factory-substrate, core/numeric and core/types already
  // sat in the list from their earlier waves.
  deepEqual([...PACKAGE_ROOT_PAGED_CATEGORIES].sort(), [
    'algebra/(root)',
    'assembly/(root)',
    'assembly/array-kernels',
    'assembly/matrix-kernels',
    'assembly/ops',
    'assembly/types',
    'autograd/(root)',
    'core/config',
    'core/error',
    'core/factory-substrate',
    'core/function-registry',
    'core/numeric',
    'core/typed-function',
    'core/types',
    'expression/compiler',
    'expression/evaluator',
    'expression/node',
    'expression/scalar-tree',
    'expression/worksheet',
    'fusion/(root)',
    'gpu/(root)',
    'knots/(root)',
    'lie/(root)',
    'matrix/(root)',
    'matrix/backends',
    'matrix/operations',
    'matrix/types',
    'parallel/(root)',
    'parallel/operations',
    'parallel/strategies',
    'parallel/workerpool',
    'plot/charts',
    'plot/render',
    'plot/three',
    'statistics/(root)',
    'statistics/descriptive-measures',
    'topology/(root)',
    'typed-function/(root)',
    'workbook/(root)',
    'workbook/document',
    'workbook/execution',
    'workbook/render',
  ]);
});

test('a package-root pair pages only the names another package does not already page', () => {
  // The wave-7 shape of the committed inventory: the typed-function package root carries
  // type-guard records whose name a functions-export surface of another package already
  // pages (`isArray` under core/type-guards), beside names no other package pages
  // (`isTypedArray`). `docs/api/API.md` links a name at its plain-key form only while one
  // page in the whole pages root carries it, so a second declaration of the same public
  // name would repoint the API row away from the page that serves it.
  const inventory = loadInventory();
  const rootPairs = selectedFunctions(inventory).filter(
    (r) => `${r.package}/${r.category}` === 'typed-function/(root)'
  );
  const names = rootPairs.map((r) => r.name);
  for (const already of [
    'isArray',
    'isBigInt',
    'isBoolean',
    'isFunction',
    'isInteger',
    'isNaN',
    'isNull',
    'isNumber',
    'isObject',
    'isString',
    'isUndefined',
    'create',
    'typed',
  ]) {
    ok(!names.includes(already), `${already} is served by another package's page`);
  }
  for (const expected of [
    'parseSignature',
    'buildSignature',
    'isTypedArray',
    'isUint32Array',
    'isArrayBuffer',
    'isFiniteNumber',
    'isFloat32Array',
    'isFloat64Array',
    'isInt32Array',
    'isNonNegativeInteger',
    'isNullOrUndefined',
    'isPositiveInteger',
    'createRobustSubtypeTest',
    'createRobustTypeDef',
    'createRobustTypeTest',
    'createSafeConversion',
    'createSafeConversionDef',
    'createSymbolTypeDef',
    'createSymbolTypeTest',
  ]) {
    ok(names.includes(expected), `${expected} keeps its page`);
  }
  equal(names.length, 19);
});

test('typed-function uses its workspace slug under the shared exports root', () => {
  const rootRecord = (name, sourceFile = 'typed-function/src/index.ts') => ({
    ...packageRootRecord({ name, pkg: 'typed-function', cat: '(root)' }),
    sourceFile,
  });
  const pair = 'typed-function/(root)';
  const pairs = pagePairIndex();
  deepEqual(pairs.get('buildSignature'), new Set([pair]));
  const records = [
    rootRecord('buildSignature'),
    { ...rootRecord('isArray'), surfaces: { packageRoot: true, functionsExport: true } },
    { ...rootRecord('createMathTSTyped', 'core/src/typed.ts'), package: 'core' },
    rootRecord('typed'),
    rootRecord('typed', 'typed-function/src/mathts-typed.ts'),
  ];
  const api = new Map([
    ['@danielsimonjr/mathts-typed-function', new Set(['buildSignature', 'isArray', 'typed'])],
    ['@danielsimonjr/mathts-core', new Set(['isArray', 'createMathTSTyped', 'typed'])],
  ]);
  const selected = selectedFunctions({ records }, api, pairs);
  deepEqual(selected.map((r) => `${r.package}/${r.category}/${r.name}`).sort(), [
    'core/type-guards/isArray',
    'core/typed-function/createMathTSTyped',
    'core/typed-function/typed',
    'typed-function/(root)/buildSignature',
  ]);
  const ctx = {
    category: pair,
    buckets: [],
    nameToDir: new Map([['buildSignature', 'b-p']]),
    stemBy: new Map([['buildSignature', 'buildSignature']]),
  };
  equal(
    pagePath(records[0], ctx).replaceAll('\\', '/'),
    'typed-function/(root)/b-p/buildSignature.md'
  );
  ok(renderIndex(ctx).includes('[Function Reference](../../../functions.md)'));
});

test('distribution pages use the public path while keeping their inventory and source category', () => {
  const pair = 'statistics/distribution-api';
  const ctx = buildContext(loadInventory()).contexts.get(pair);
  const record = ctx.byName.get('cdf');
  const rel = pagePath(record, ctx).replaceAll('\\', '/');
  ok(rel.startsWith('statistics/distribution/'));
  ok(record.sourceFile.startsWith('statistics/src/distribution-api/'));
  ok(renderIndex(ctx).startsWith('# distribution\n'));
  ok(pagePairIndex().get('cdf').has(pair));
  equal(collectProse().get(`${pair}/cdf`).relPath, rel);
});

test('a package-root pair skips a name a functions-export surface of another pair pages', () => {
  // Synthetic: `isEven` is paged by core/type-guards through its functions-export surface;
  // `isOdd` is not paged anywhere else. The package-root pair pages only `isOdd`, and a
  // create* record of the pair whose name the create-factory exclusion never touches keeps
  // its page.
  const inventory = {
    records: [
      packageRootRecord({ name: 'isEven', pkg: 'typed-function', cat: '(root)' }),
      packageRootRecord({ name: 'isOdd', pkg: 'typed-function', cat: '(root)' }),
      {
        ...packageRootRecord({ name: 'typed', pkg: 'typed-function', cat: '(root)' }),
        signatures: ['(name: string, signatures: object): FunctionObject'],
      },
      makeRecord({ name: 'isEven', pkg: 'core', cat: 'type-guards', file: 'c.ts' }),
    ],
    aliases: [],
  };
  const apiNames = new Map([
    ['@danielsimonjr/mathts-typed-function', new Set(['isEven', 'isOdd', 'typed'])],
  ]);
  // `isOdd` and `typed` take their first pages; the core `isEven` record stays selected
  // beside them, and the package-root `isEven` record under the pair is skipped. The
  // two-pass selection lists pass 1 (the earlier waves' functions-export coverage, with
  // the core `isEven`) before pass 2 (the package-root additions, `isOdd` and `typed`).
  // The still-unlinked gate reads the committed pages (`pagePairIndex`), so this synthetic
  // inventory pages `typed` — already committed under `core/typed-function` — only with
  // an empty index; the committed-tree behavior is the next test's subject.
  deepEqual(
    selectedFunctions(inventory, apiNames, new Map()).map((r) => r.name),
    ['isEven', 'isOdd', 'typed']
  );
});

test('a name a documented subpath section lists pages a package-root record', () => {
  const record = packageRootRecord({ name: 'blendNumber', pkg: 'statistics', cat: '(root)' });
  const inventory = { records: [record], aliases: [] };
  // Only the example subpath section lists the name: the base section does not.
  const apiNames = new Map([
    ['@danielsimonjr/mathts-statistics', new Set()],
    ['@danielsimonjr/mathts-statistics/example', new Set(['blendNumber'])],
  ]);
  PACKAGE_ROOT_PAGED_CATEGORIES.add('statistics/(root)');
  try {
    deepEqual(
      selectedFunctions(inventory, apiNames).map((r) => r.name),
      ['blendNumber'],
      'the subpath listing is public API of the package'
    );
    // A name no section of the package lists stays out.
    const other = apiNames.get('@danielsimonjr/mathts-statistics/example');
    other.delete('blendNumber');
    deepEqual(
      selectedFunctions(inventory, apiNames).map((r) => r.name),
      [],
      'the example section does not list it, so it pages nothing'
    );
    // A subpath of a DIFFERENT base package is never consulted.
    const crossPackage = new Map([
      ['@danielsimonjr/mathts-statistics', new Set()],
      ['@danielsimonjr/mathts-functions/kernels-suffix', new Set(['blendNumber'])],
    ]);
    deepEqual(selectedFunctions(inventory, crossPackage), []);
  } finally {
    PACKAGE_ROOT_PAGED_CATEGORIES.delete('statistics/(root)');
  }
});

test('listedForPackage consults the base section first and then its subpath sections', async () => {
  const { listedForPackage } = await import('./generate-function-pages.mjs');
  const apiNames = new Map([
    ['@danielsimonjr/mathts-statistics', new Set(['quantile'])],
    ['@danielsimonjr/mathts-statistics/example', new Set(['blendNumber'])],
    // A heading of a different package that happens to extend the base name with a slash
    // is never consulted (`@a/b` vs `@a/bc/sub`).
    ['@danielsimonjr/mathts-statistics-extra/kernels', new Set(['blendNumber'])],
  ]);
  equal(listedForPackage('@danielsimonjr/mathts-statistics', 'quantile', apiNames), true);
  equal(listedForPackage('@danielsimonjr/mathts-statistics', 'blendNumber', apiNames), true);
  equal(listedForPackage('@danielsimonjr/mathts-statistics', 'absent', apiNames), false);
  equal(listedForPackage('@danielsimonjr/mathts-statistics-extra', 'blendNumber', apiNames), true);
});

test('a package-root record is skipped when another package exports the same name', () => {
  // The `evaluate` and `parse` shapes: the functions package exports both names with a
  // functionsExport surface, so the public API index already links them; the
  // expression/evaluator package-root records would be unlinked duplicates.
  const rootOnly = (name, pkg, cat) => ({
    ...makeRecord({ name, pkg, cat, file: `${pkg}/src/x.ts` }),
    surfaces: { functionsExport: false, packageRoot: true },
  });
  const exported = makeRecord({ name: 'evaluate', pkg: 'functions', cat: 'support', file: 'f.ts' });
  const inventory = {
    records: [
      rootOnly('evaluate', 'expression', 'evaluator'),
      exported,
      rootOnly('compile', 'expression', 'compiler'),
    ],
    aliases: [],
  };
  // The two pairs are committed members of the wave-7 set; the test needs no mutation.
  ok(PACKAGE_ROOT_PAGED_CATEGORIES.has('expression/evaluator'));
  ok(PACKAGE_ROOT_PAGED_CATEGORIES.has('expression/compiler'));
  const selected = selectedFunctions(
    inventory,
    new Map([
      ['@danielsimonjr/mathts-expression', new Set(['evaluate', 'compile'])],
      ['@danielsimonjr/mathts-functions', new Set(['evaluate'])],
    ])
  );
  // The functions-export record keeps its page; the package-root duplicate does not.
  deepEqual(
    selected.map((r) => `${r.package}/${r.name}`),
    ['functions/evaluate', 'expression/compile']
  );
  // A functions-export record of a category no wave covers does not suppress the
  // package-root record: only a covered (pageable) functions-export page does.
  const uncovered = makeRecord({
    name: 'compile',
    pkg: 'uncovered',
    cat: 'support',
    file: 'u.ts',
  });
  deepEqual(
    selectedFunctions(
      { records: [rootOnly('compile', 'expression', 'compiler'), uncovered], aliases: [] },
      new Map([['@danielsimonjr/mathts-expression', new Set(['compile'])]])
    ).map((r) => `${r.package}/${r.name}`),
    ['expression/compile']
  );
});

test('a package-root record outside CATEGORIES is not paged', () => {
  const record = packageRootRecord({ name: 'tensorContract', pkg: 'tensor', cat: 'math' });
  const inventory = { records: [record], aliases: [] };
  PACKAGE_ROOT_PAGED_CATEGORIES.add('tensor/math');
  try {
    deepEqual(selectedFunctions(inventory, new Map()), [], 'tensor/math is in no wave yet');
    ok(!CATEGORIES.includes('tensor/math'));
  } finally {
    PACKAGE_ROOT_PAGED_CATEGORIES.delete('tensor/math');
  }
});

test('a wave-7 package-root selection pages only the listed, unpaged names', () => {
  const rootOnly = (name, cat) => {
    const r = makeRecord({ name, pkg: 'core', cat, file: 'c.ts' });
    r.surfaces = { functionsExport: false, packageRoot: true };
    return r;
  };
  const listed = rootOnly('setDeterministic', 'config'); // core/config is wave 7
  const unlisted = rootOnly('unlistedSecret', 'config');
  const alreadyPaged = rootOnly('isNumber', 'typed-function'); // functions/shared pages it
  const functionsRecord = makeRecord({
    name: 'isNumber',
    pkg: 'functions',
    cat: 'shared',
    file: 'f.ts',
  });
  const statisticsRootOnly = rootOnly('cumsum', 'api-bindings'); // PUBLIC_API_ONLY pair — no page
  const inventory = {
    records: [functionsRecord, listed, unlisted, alreadyPaged, statisticsRootOnly],
    aliases: [],
  };
  const apiNames = new Map([['@danielsimonjr/mathts-core', new Set(['setDeterministic'])]]);
  deepEqual(
    selectedFunctions(inventory, apiNames).map((r) => r.name),
    ['isNumber', 'setDeterministic'],
    'a listed unpaged name pages; a paged, unlisted or publicly-gated name does not'
  );
});

test('surfacesLine states the package root only when it is the sole surface', () => {
  equal(surfacesLine(packageRootRecord()), 'package root');
  equal(
    surfacesLine({
      surfaces: { functionsExport: true, packageRoot: true },
    }),
    'functions export',
    'the page already names the package on its Package line'
  );
  equal(
    surfacesLine({ surfaces: { expressionScope: true, compatAll: true, packageRoot: true } }),
    'expression scope · compat `create(all)`'
  );
  equal(surfacesLine({ surfaces: {} }), 'none');
});

test('loadPublicApiNames reads every section of a package, subpath rows included', () => {
  const apiPath = join(tmpdir(), `w7-api-${process.pid}.md`);
  writeFileSync(
    apiPath,
    [
      '# API',
      '',
      '## @danielsimonjr/mathts-matrix',
      '',
      '### (root) (1)',
      '',
      '- [`matMul`](matrix.md) · function · `(a: Matrix): Matrix`',
      '',
      '### math (1)',
      '',
      '- [`tensorContract`](../reference/exports/matrix/math/t/tensorContract.md) · function',
      '',
      '## @danielsimonjr/mathts-plot/render (1)',
      '',
      '- [`renderToFile`](plot.md) · function',
    ].join('\n')
  );
  try {
    const names = loadPublicApiNames(apiPath);
    deepEqual([...names.get('@danielsimonjr/mathts-matrix')].sort(), ['matMul', 'tensorContract']);
    // A subpath-only export does not create a root package entry.
    equal(names.get('@danielsimonjr/mathts-plot'), undefined);
    deepEqual([...names.get('@danielsimonjr/mathts-plot/render')], ['renderToFile']);
    equal(names.get('@danielsimonjr/mathts-absent'), undefined);
  } finally {
    rmSync(apiPath, { force: true });
  }
});

test('the public-API-only filter keeps only the names API.md lists under the statistics root', async () => {
  const { PUBLIC_API_ONLY_CATEGORIES, apiRootExportNames, parseApiSections } =
    await import('./generate-function-pages.mjs');
  const inventory = loadInventory();
  const selected = selectedFunctions(inventory);
  const categories = [...PUBLIC_API_ONLY_CATEGORIES];
  ok(
    categories.length >= 4,
    `expected four or more public-only categories, got ${categories.length}`
  );
  const listed = apiRootExportNames('@danielsimonjr/mathts-statistics');
  ok(Array.isArray(listed) && listed.length > 0, 'API.md holds a statistics root section');
  // No page for a name neither the runtime root namespace nor the functions-export set
  // lists: the package-root-only records (wave-7 inventory additions) stay out until a
  // wave adds their pair to PACKAGE_ROOT_PAGED_CATEGORIES. The 35 records the wave found
  // stale (functions-listed, unlisted at the statistics root) now page through the
  // functions-export set (#3020 wave 7), keyed by their own category.
  const reexportPaged = {
    // statistical-models: mirrors of `functions`-package series and robust bindings.
    'statistics/statistical-models': [
      'adfuller',
      'durbinWatson',
      'gstd',
      'gzscore',
      'ljungBox',
      'pacf',
      'pmean',
      'siegelSlopes',
      'theilSen',
    ],
    // statistical-inference: the scipy-style tests live on the `functions` root.
    'statistics/statistical-inference': [
      'chi2Contingency',
      'circmean',
      'circstd',
      'circvar',
      'cochranQ',
      'cohensD',
      'cohensKappa',
      'etaSquared',
      'glassDelta',
      'gTest',
      'hedgesG',
      'jackknife',
      'mcnemar',
      'moodMedianTest',
      'multipleTest',
      'newcombePairedInterval',
      'noncentralChi2CDF',
      'noncentralFCDF',
      'noncentralTCDF',
      'powerDivergence',
      'rankBiserial',
      'runsTest',
      'signTest',
      'tTestPower',
      'vonMisesPDF',
      'wilsonInterval',
    ],
  };
  // The re-export shape is pinned per wave: this test scopes to the four categories of
  // the stats-a wave; main's further wave-6 statistics categories carry their own tests.
  for (const category of [
    'statistics/statistical-models',
    'statistics/stochastic-processes',
    'statistics/statistical-inference',
    'statistics/spatial-clustering',
  ]) {
    const inCategory = selected.filter((r) => `${r.package}/${r.category}` === category);
    const inventoryCategory = inventory.records.filter(
      (r) => `${r.package}/${r.category}` === category && r.classification === 'function'
    );
    for (const name of reexportPaged[category] ?? []) {
      ok(
        inCategory.some((r) => r.name === name),
        `${name} pages through the functions-export set in ${category}`
      );
    }
    // Only the records the built root does not export are dropped: every other function
    // record of the category keeps its page. A record whose sole surface is the package
    // root (`functionsExport` false) is a wave-7 inventory addition: the wave-7 pairs in
    // PACKAGE_ROOT_PAGED_CATEGORIES are gpu/(root), the seven core pairs and
    // typed-function/(root), so such a record pages nothing outside them (the
    // `polyFit` record of
    // `statistics/statistical-models`).
    for (const record of inventoryCategory) {
      if ((reexportPaged[category] ?? []).includes(record.name)) continue;
      if (record.surfaces?.functionsExport !== true) continue;
      equal(
        inCategory.some((r) => r.name === record.name),
        true,
        `${record.name} must keep its page in ${category}`
      );
    }
  }
  // The same names must still be absent from API.md's statistics root section: the
  // functions-export set is the only section that lists them, which is what the gate now
  // reads instead of the record's own package alone.
  const sectionNames = new Set(
    parseApiSections(readFileSync(join(REPO, 'docs/api/API.md'), 'utf8')).get(
      `@danielsimonjr/mathts-statistics`
    ) ?? []
  );
  for (const name of Object.values(reexportPaged).flat()) {
    equal(sectionNames.has(name), false, `${name} must not be listed in API.md's statistics root`);
  }
  // The filter changes the selection only inside the gate-bound categories: a category
  // outside PUBLIC_API_ONLY_CATEGORIES keeps its wave-time coverage, so no page of an
  // earlier wave turns stale. The four wave-7 kernels pages of descriptive-measures sit
  // outside the set (the pair pages through PACKAGE_ROOT_PAGED_CATEGORIES only).
  const outside = selected.filter(
    (r) => !PUBLIC_API_ONLY_CATEGORIES.has(`${r.package}/${r.category}`)
  );
  const expectedOutside = Object.entries(EXPECTED_PER_CATEGORY)
    .filter(([category]) => !PUBLIC_API_ONLY_CATEGORIES.has(category))
    .reduce((sum, [, count]) => sum + count, 0);
  equal(outside.length, expectedOutside);
});

test('selectedFunctions pages the 24 listed workerpool names and the two pool-lifecycle re-exports stay out', () => {
  const inventory = loadInventory();
  const all = selectedFunctions(inventory);
  const workerpool = all.filter((r) => `${r.package}/${r.category}` === 'parallel/workerpool');
  const names = workerpool.map((r) => r.name);
  // The 24 function and type-guard names the wave-7 lane list records. The two
  // pool-lifecycle names of the category have functions-export pages already (the
  // arithmetic arith-dispatch records): the parallel package-root records page nothing.
  const lane = [
    'assertArrayData',
    'canUseSharedMemory',
    'canUseWasm',
    'chunkPairTyped',
    'chunkTyped',
    'createSharedBuffer',
    'createSharedFloat64Array',
    'forEachMultiIndex',
    'getCapabilities',
    'getPoolStats',
    'getWasmFeatures',
    'initWorkerWasm',
    'isSharedBuffer',
    'isWorkerWasmAvailable',
    'matmulSequential',
    'resolveDefaultWorkerScript',
    'tensordotRange',
    'toArrayData',
    'toFloat64Data',
    'toInt32Data',
    'transferArrayBuffer',
    'transferFloat64',
    'transferTypedArray',
    'viteDepsWorkerFallback',
  ];
  deepEqual(names.slice().sort(), lane.slice().sort());
});

test('a package-root record whose name another covered package pages is skipped', () => {
  // initializePool pages from arithmetic/arith-dispatch (functions export, covered wave 3),
  // so the same-named parallel/workerpool package-root record adds no second page. The
  // public name keeps linking the owner's page. The pair ships in
  // PACKAGE_ROOT_PAGED_CATEGORIES, so this test mutates no set.
  const owner = makeRecord({
    name: 'initializePool',
    pkg: 'arithmetic',
    cat: 'arith-dispatch',
    file: 'arithmetic/src/arith-dispatch/pool-lifecycle.ts',
  });
  const duplicate = {
    ...packageRootRecord(),
    name: 'initializePool',
    package: 'parallel',
    category: 'workerpool',
  };
  deepEqual(
    selectedFunctions(
      { records: [owner, duplicate], aliases: [] },
      new Map([['@danielsimonjr/mathts-parallel', new Set(['initializePool'])]])
    ).map((r) => `${r.package}/${r.name}`),
    ['arithmetic/initializePool']
  );
  // The committed pages also gate the pair (main's pagePairIndex rule): the arithmetic
  // arith-dispatch page of the name holds it without any owner record in the call.
  const committedPairs = pagePairIndex();
  ok(committedPairs.get('initializePool')?.has('arithmetic/arith-dispatch'), 'committed page');
  deepEqual(
    selectedFunctions({ records: [duplicate], aliases: [] }).map((r) => r.name),
    []
  );
  // With no other pair holding the name, the functions-export owner decides, and without
  // the owner the package-root record stays selected: the rule never removes the only
  // page of a name.
  const emptyPairs = new Map();
  deepEqual(
    selectedFunctions(
      { records: [owner, duplicate], aliases: [] },
      new Map([['@danielsimonjr/mathts-parallel', new Set(['initializePool'])]]),
      emptyPairs
    ).map((r) => `${r.package}/${r.name}`),
    ['arithmetic/initializePool']
  );
  deepEqual(
    selectedFunctions(
      { records: [duplicate], aliases: [] },
      new Map([['@danielsimonjr/mathts-parallel', new Set(['initializePool'])]]),
      emptyPairs
    ).map((r) => r.name),
    ['initializePool']
  );
});

test('resolveUnresolvedRecord resolves exactly the unresolved runtime functions', () => {
  const pan = loadPublicApiNames();
  const inv = loadInventory();
  const resolved = inv.records
    .filter((r) => r.package === '(unresolved)')
    .map((r) => resolveUnresolvedRecord(r, pan))
    .filter((r) => r.package === 'assembly')
    .map((r) => r.name)
    .sort();
  deepEqual(
    resolved,
    ['__collect', '__new', '__pin', '__rtti_base', '__unpin', 'memory'],
    'only the single-section-listed unresolved records resolve'
  );
});

test('the wave-7 assembly selection equals the committed package-root name list', () => {
  const selected = selectedFunctions(loadInventory())
    .filter((r) => r.package === 'assembly')
    .map((r) => r.name)
    .sort();
  const allow = [...(loadPackageRootPagedNames().get('assembly') ?? [])].sort();
  deepEqual(selected, allow, 'assembly selection must equal the committed list');
  // The package-root re-exports other packages already page page nothing here.
  ok(!selected.includes('fft'));
  ok(!selected.includes('carmichaelLambda'));
  ok(!selected.includes('complex'));
});

test('the wave-7 autograd pair pages only the names its API.md section lists', () => {
  const inventory = loadInventory();
  const selected = selectedFunctions(inventory);
  const autogradSelected = selected.filter((r) => r.package === 'autograd');
  deepEqual(autogradSelected.map((r) => r.name).sort(), [
    'forwardDiagonalGrad',
    'forwardGrad',
    'grad',
    'reverseGrad',
    'valueAndGrad',
  ]);
  ok(
    autogradSelected.every((r) => r.category === '(root)' && r.surfaces.packageRoot === true),
    'every autograd page comes from the package-root surface'
  );
  // The two-pass keeps the pages root name-unique: the `derivative` and `jacobian` AD entry
  // points of autograd share their names with functions-export records, and those records
  // (functions/factories' `derivative`, functions/cas' `jacobian`) hold the pages, so the
  // autograd package-root records of both names page nothing and their API.md rows link the
  // functions pages through the index's canonical-record fallback.
  for (const shared of ['derivative', 'jacobian']) {
    ok(
      selected.some((r) => r.name === shared && r.package === 'functions'),
      `${shared} paged`
    );
    ok(!autogradSelected.some((r) => r.name === shared), `autograd ${shared} skipped`);
  }
  // A package-root record whose name the autograd section does not list pages nothing:
  // the listed-name gate binds the wave-7 pair as it binds the wave-6 ones.
  const unlisted = packageRootRecord({
    name: 'notAnAutogradExport',
    pkg: 'autograd',
    cat: '(root)',
  });
  const apiNames = loadPublicApiNames();
  ok(!apiNames.get('@danielsimonjr/mathts-autograd')?.has('notAnAutogradExport'));
  const withUnlisted = {
    records: [...inventory.records, unlisted],
    aliases: inventory.aliases ?? [],
  };
  deepEqual(
    selectedFunctions(withUnlisted, apiNames).filter((r) => r.name === 'notAnAutogradExport'),
    []
  );
});

/** The exact BEGIN/END marker texts the generator writes. */
const BEGIN_MARK = '<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->';
const END_MARK = '<!-- END GENERATED -->';

/**
 * Writes one marker-carrying page into a temp tree and returns its text.
 *
 * @param {string} root - The temp pages root.
 * @param {string} bucket - The bucket folder, for example `a-c`.
 * @param {string} name - The function name; also the H1.
 * @returns {string} The page text written.
 */
function writeMarkerPage(root, bucket, name) {
  const text = [
    `# ${name}`,
    '',
    BEGIN_MARK,
    '',
    '**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)',
    '',
    '**Usage**',
    '',
    '```ts',
    `${name}(x: number): number`,
    '```',
    END_MARK,
    '',
    '## Details',
    '',
    `- Hand-written prose of ${name}.`,
  ].join('\n');
  mkdirSync(join(root, 'statistics', 'descriptive-measures', bucket), { recursive: true });
  writeFileSync(join(root, 'statistics', 'descriptive-measures', bucket, `${name}.md`), text);
  return text;
}

/** A record of the descriptive-measures category, for the move tests. */
function moveRecord(name) {
  return makeRecord({
    name,
    pkg: 'statistics',
    cat: 'descriptive-measures',
    file: 'statistics/src/descriptive-measures/descriptive-extra.ts',
  });
}

/**
 * A minimal category context that pins an `a-c` to `_-c` bucket move for `bounds` and a
 * same-bucket home for `freshFn`.
 *
 * @param {object[]} records - The category's records.
 * @returns {object} The context {@link writePage} and {@link pruneMovedPages} need.
 */
function moveCtx(records) {
  const catCtx = {
    functions: records,
    nameToDir: new Map([
      ['bounds', '_-c'],
      ['freshFn', '_-c'],
    ]),
    stemBy: new Map([
      ['bounds', 'bounds'],
      ['freshFn', 'freshFn'],
    ]),
    inventory: { records: [], aliases: [] },
  };
  return {
    categories: ['statistics/descriptive-measures'],
    contexts: new Map([['statistics/descriptive-measures', catCtx]]),
    ...catCtx,
  };
}

test('standalone export details stay out of function selection, prose moves and orphan checks', async () => {
  const root = mkdtempSync(join(tmpdir(), 'funcpages-shared-'));
  try {
    const category = 'statistics/descriptive-measures';
    const text = writeMarkerPage(root, 'a-c', 'bounds');
    writeFileSync(join(root, category, 'index.md'), '# Category');
    // Even if an export description contains identical function markers, it must
    // never supply prose or get removed when a function of that name gains a page.
    const direct = join(root, 'statistics/freshFn.md');
    const bucketed = join(root, 'statistics/statistics-a-c/alt.md');
    mkdirSync(dirname(bucketed), { recursive: true });
    writeFileSync(direct, text.replaceAll('bounds', 'freshFn'));
    writeFileSync(bucketed, text.replaceAll('bounds', 'alt'));

    deepEqual(listPages(root), [`${category}/a-c/bounds.md`]);
    deepEqual(pagePairIndex(root), new Map([['bounds', new Set([category])]]));
    deepEqual([...collectProse(root).keys()], [`${category}/bounds`]);
    const index = buildProseCarryIndex(root);
    deepEqual([...index.keys()], ['@danielsimonjr/mathts-statistics#bounds']);
    const record = moveRecord('freshFn');
    const { carriedFrom } = await writePage(record, moveCtx([record]), { root, index });
    equal(carriedFrom, null);
    equal(readFileSync(direct, 'utf8'), text.replaceAll('bounds', 'freshFn'));
    equal(readFileSync(bucketed, 'utf8'), text.replaceAll('bounds', 'alt'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('collectProse reads the prose around the markers and skips pages without both', () => {
  const root = mkdtempSync(join(tmpdir(), 'funcpages-prose-'));
  try {
    writeMarkerPage(root, 'a-c', 'bounds');
    writeFileSync(join(root, 'index.md'), '# index\n');
    writeFileSync(join(root, 'statistics', 'descriptive-measures', 'a-c', 'plain.md'), '# plain\n');
    const prose = collectProse(root);
    equal(prose.size, 1, 'a marker-less page and an index page contribute no entry');
    const entry = prose.get('statistics/descriptive-measures/bounds');
    ok(entry !== undefined, 'the key is package/category/name from rel path and heading');
    ok(entry.relPath.startsWith('statistics/descriptive-measures/a-c/'));
    ok(entry.head === `# bounds\n\n`);
    ok(entry.tail.includes('## Details') && entry.tail.includes('Hand-written prose of bounds.'));
    ok(!entry.consumed);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('writePage carries hand-written prose across a bucket move and removes the stale page', async () => {
  const root = mkdtempSync(join(tmpdir(), 'funcpages-move-'));
  try {
    writeMarkerPage(root, 'a-c', 'bounds');
    const index = buildProseCarryIndex(root);
    const record = moveRecord('bounds');
    const ctx = moveCtx([record]);
    const { carriedFrom } = await writePage(record, ctx, { root, index });
    const moved = readFileSync(
      join(root, 'statistics', 'descriptive-measures', '_-c', 'bounds.md'),
      'utf8'
    );
    ok(moved.startsWith('# bounds\n\n'));
    ok(moved.includes(BEGIN_MARK) && moved.includes(END_MARK), 'the generated block is present');
    ok(moved.includes('Hand-written prose of bounds.'), 'the prose survived the move');
    ok(carriedFrom !== null, 'the move source is reported');
    equal(
      existsSync(join(root, 'statistics', 'descriptive-measures', 'a-c', 'bounds.md')),
      false,
      'the stale bucket file is deleted once the prose is carried'
    );
    ok(
      existsSync(join(root, 'statistics', 'descriptive-measures', '_-c', 'bounds.md')),
      'the new page stays'
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a page with no carried prose is written fresh, and an unrelated move source is kept', async () => {
  const root = mkdtempSync(join(tmpdir(), 'funcpages-fresh-'));
  try {
    writeMarkerPage(root, 'a-c', 'bounds');
    const index = buildProseCarryIndex(root);
    const fresh = moveRecord('freshFn');
    const ctx = moveCtx([fresh]);
    const { carriedFrom } = await writePage(fresh, ctx, { root, index });
    const page = readFileSync(
      join(root, 'statistics', 'descriptive-measures', '_-c', 'freshFn.md'),
      'utf8'
    );
    ok(page.startsWith('# freshFn\n\n'));
    ok(!page.includes('Hand-written prose of bounds.'), 'no prose leaks across function names');
    equal(carriedFrom, null, 'no carry is reported on a fresh page');
    ok(
      existsSync(join(root, 'statistics', 'descriptive-measures', 'a-c', 'bounds.md')),
      'a move source whose prose was never carried is never removed'
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('writePage carries hand-written prose when a page moves between buckets', async () => {
  const { existsSync, mkdirSync, rmSync } = await import('node:fs');
  const {
    writePage,
    pagePath,
    buildContext,
    buildProseCarryIndex,
    parsePageProse,
    packageNpmName,
  } = await import('./generate-function-pages.mjs');
  const { join } = await import('node:path');
  const rec = makeRecord({
    name: 'maxSelect',
    pkg: 'statistics',
    cat: 'parallel-summaries',
    file: 'p.ts',
  });
  const ctx = buildContext({ records: [rec], aliases: [] }).contexts.get(
    'statistics/parallel-summaries'
  );
  const root = join(tmpdir(), `w7-prose-carry-${process.pid}`);
  rmSync(root, { recursive: true, force: true });
  const oldPath = join(root, 'statistics', 'parallel-summaries', 'old-bucket', 'maxSelect.md');
  mkdirSync(dirname(oldPath), { recursive: true });
  const npm = packageNpmName('statistics');
  const prose =
    '\nThe k largest elements, sorted descending.\n\n## Details\n\n- A detail.\n\n## Examples\n\n```ts\nmaxSelect([3, 1, 4], 2); // => [3, 1]\n```\n';
  writeFileSync(
    oldPath,
    `# maxSelect\n\n<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->\n\n**Package:** [\`${npm}\`](https://www.npmjs.com/package/${npm})\n\n<!-- END GENERATED -->\n${prose}`
  );
  const index = buildProseCarryIndex(root);
  const { carriedFrom } = await writePage(rec, ctx, { root, index });
  equal(carriedFrom, oldPath);
  const written = readFileSync(join(root, pagePath(rec, ctx)), 'utf8');
  equal(parsePageProse(written).prose, prose);
  equal(existsSync(oldPath), false);
  // Control: a second write of the now-existing page keeps the prose in place.
  await writePage(rec, ctx, { root, index: buildProseCarryIndex(root) });
  equal(parsePageProse(readFileSync(join(root, pagePath(rec, ctx)), 'utf8')).prose, prose);
  rmSync(root, { recursive: true, force: true });
});

test('writePage builds a fresh page without prose when no stale page carries one', async () => {
  const { rmSync } = await import('node:fs');
  const { writePage, pagePath, buildContext, parsePageProse } =
    await import('./generate-function-pages.mjs');
  const { join } = await import('node:path');
  const rec = makeRecord({
    name: 'quickSelect',
    pkg: 'statistics',
    cat: 'parallel-summaries',
    file: 'p.ts',
  });
  const ctx = buildContext({
    records: [
      rec,
      makeRecord({ name: 'ranksums', pkg: 'statistics', cat: 'parallel-summaries', file: 'p.ts' }),
    ],
    aliases: [],
  }).contexts.get('statistics/parallel-summaries');
  const root = join(tmpdir(), `w7-prose-fresh-${process.pid}`);
  rmSync(root, { recursive: true, force: true });
  const { carriedFrom } = await writePage(rec, ctx, { root });
  equal(carriedFrom, null);
  equal(parsePageProse(readFileSync(join(root, pagePath(rec, ctx)), 'utf8')).prose, '');
  rmSync(root, { recursive: true, force: true });
});

test('See Also links exact names across packages and preserves existing links and prose', () => {
  const targets = new Map([['foo', 'a/b/foo-2.md']]);
  const missing = new Set();
  const before =
    '# demo\n\n`foo`\n\n## See Also\n\n`foo`, [`foo`](manual.md), `Foo`, `bar`\n\n## Notes\n`foo`';
  const after = linkSeeAlso(before, 'c/demo.md', targets, missing);
  equal(after, before.replace('`foo`,', '[`foo`](../a/b/foo-2.md),'));
  deepEqual([...missing], ['foo']);
  equal(linkSeeAlso(after, 'c/demo.md', targets), after);
});

test('optional dispatch follows the actual declaration, its helpers and enabled policy keys', () => {
  const read = dispatchReader(REPO);
  const inventory = loadInventory();
  const routes = (name, pkg) => {
    const record = inventory.records.find((r) => r.name === name && r.package === pkg);
    ok(record);
    return read(record);
  };
  deepEqual(routes('sin', 'trigonometry'), ['WASM (`array_sin_ptr`)']);
  // tan shares the bridge with sin but has no active policy band.
  deepEqual(routes('tan', 'trigonometry'), []);
  deepEqual(routes('multiply', 'arithmetic'), ['WASM (matrix multiplication)']);
  deepEqual(routes('parallelSum', 'parallel'), ['worker pool (`sum`)']);
  deepEqual(routes('parallelFFT', 'signal'), ['WebGPU (f32)', 'worker pool (`fftBatch`)']);
  deepEqual(routes('convolveAsync', 'signal'), ['WebGPU (f32)']);
  deepEqual(routes('convolve', 'signal'), []);
  deepEqual(routes('fuseUnaryChainAsync', 'functions'), ['WASM (`fused_chain`)', 'WebGPU (f32)']);
  deepEqual(routes('fuseUnaryChain', 'functions'), ['WASM (`fused_chain`)']);
  deepEqual(routes('gpuAdd', 'functions'), ['WebGPU (f32)']);
  deepEqual(routes('chebyshevT', 'functions'), ['WASM (`chebyshev_t_ptr`)']);
  deepEqual(routes('besselJ', 'functions'), []);
});

test('optional dispatch ignores comments, unrelated imports and shadowed parameters', () => {
  const dir = mkdtempSync(join(tmpdir(), 'function-dispatch-'));
  try {
    const file = 'functions/src/typed/fast-paths/example.ts';
    const policy = 'core/src/platform/wasm-policy.ts';
    mkdirSync(dirname(join(dir, policy)), { recursive: true });
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, policy), 'const WASM_DISPATCH_POLICY = { array_abs_ptr: { min: 1 } };');
    writeFileSync(
      join(dir, file),
      [
        "import { f64UnaryDispatched as evaluate } from '@danielsimonjr/mathts-matrix/internal';",
        "import { gpuMatrixBackend } from './pretend.js';",
        "export function actual(a) { return evaluate(a, 'abs', Math.abs); }",
        'export function dynamic(a, name) { return evaluate(a, name, Math.abs); }',
        "export function local(a, evaluate) { return evaluate(a, 'abs', Math.abs); }",
        "export function other(a) { /* evaluate(a, 'abs') */ return gpuMatrixBackend.addAsync(a); }",
      ].join('\n')
    );
    const read = dispatchReader(dir);
    deepEqual(read({ sourceFile: file, name: 'actual' }), ['WASM (`array_abs_ptr`)']);
    for (const name of ['dynamic', 'local', 'other', 'abs'])
      deepEqual(read({ sourceFile: file, name }), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('optional dispatch appears in page facts only for detected routes', () => {
  const context = buildContext(loadInventory()).contexts.get('trigonometry/trig-dispatch');
  const sin = renderFactsBlock(context.byName.get('sin'), context);
  ok(sin.includes('**Optional dispatch:** WASM (`array_sin_ptr`).'));
  ok(sin.indexOf('**Optional dispatch:**') < sin.indexOf('**Usage**'));
  ok(!renderFactsBlock(context.byName.get('tan'), context).includes('**Optional dispatch:**'));
});

test('complete usage distinguishes clipped types from rest parameters and tuple spreads', () => {
  for (const signature of [
    '(a: number): number',
    '(...items: number[]): number',
    '(...perms: readonly [readonly number[], ...(readonly number[])[]]): number[]',
  ])
    equal(needsUsage({ signatures: [signature] }), false);
  for (const signature of [
    '(a: number): Array<...>',
    '(a: number): Readonly<...',
    '(x: A | ... 12 more ... | Z): void',
  ])
    equal(needsUsage({ signatures: [signature] }), true);
});

test('complete usage resolves emitted overloads and runtime declarations without mutating the inventory', () => {
  const root = mkdtempSync(join(tmpdir(), 'usage-'));
  try {
    const sample = {
      name: 'sample',
      package: 'example',
      sourceFile: 'example/src/api.ts',
      signatures: Array(8).fill('(a:number):number'),
    };
    const runtime = { name: '__collect', package: 'assembly', sourceFile: null, signatures: [] };
    const long = { ...sample, name: 'long', signatures: ['(input:...'] };
    const data = [sample, long, runtime];
    const read = usageReader(root, () => data);
    mkdirSync(join(root, 'example/dist'), { recursive: true });
    mkdirSync(join(root, 'assembly/build'), { recursive: true });
    writeFileSync(
      join(root, 'assembly/build/mathts.d.ts'),
      'export declare function __collect(): void;'
    );
    const longLiteral = 'x'.repeat(300);
    writeFileSync(
      join(root, 'example/dist/api.d.ts'),
      [
        ...Array.from(
          { length: 11 },
          (_, i) => 'export declare function sample(a: ' + i + '): number;'
        ),
        "export declare function long(input: '" + longLiteral + "'): Promise<string>;",
      ].join('\n')
    );
    equal(read(sample).length, 11);
    equal(read(sample)[10], '(a: 10): number');
    ok(read(long)[0].includes(longLiteral));
    deepEqual(read(runtime), ['(): void']);
    equal(sample.signatures.length, 8);
    deepEqual(long.signatures, ['(input:...']);
    deepEqual(runtime.signatures, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('complete usage restores the public typed overloads and the bundled assembly interface', () => {
  const context = buildContext(loadInventory());
  const lines = (name) => usageLines(context.functions.find((r) => r.name === name));
  deepEqual(lines('size'), ['size(x: unknown): number[]']);
  ok(lines('trace').includes('trace(Array)'));
  ok(lines('trace').every((line) => !line.includes('signatures:')));
  ok(lines('sort').includes('sort(Array, function)'));
  ok(lines('add').length > 8);
  ok(lines('add').includes('add(a: Dual, b: Dual): Dual'));
  ok(lines('MovingMap')[0].length > 240);
  ok(lines('ZernikeR').every((line) => !line.includes('<...>')));
  ok(lines('mathTyped')[0].includes('TypedResult<'));
  deepEqual(lines('__new'), ['__new(size: number, id: number): number']);
  deepEqual(lines('__pin'), ['__pin(ptr: number): number']);
  deepEqual(lines('__unpin'), ['__unpin(ptr: number): void']);
  deepEqual(lines('__collect'), ['__collect(): void']);
});
