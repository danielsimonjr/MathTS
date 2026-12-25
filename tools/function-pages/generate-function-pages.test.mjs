/**
 * Unit tests for the per-function page generator.
 *
 * Covers the pure helpers (`bucketFunctions`, `simplifyType`, `usageLines`,
 * `renderFactsBlock`), the multi-category `buildContext`, and the invariant that the
 * committed pages are in sync with the inventory (`checkPages` returns nothing to fix).
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { deepEqual, equal, ok } from 'node:assert/strict';
import test from 'node:test';

import {
  CATEGORIES,
  MAX_DIRECT_FILES,
  PUBLIC_API_ONLY_CATEGORIES,
  PACKAGE_ROOT_PAGED_CATEGORIES,
  buildContext,
  bucketFunctions,
  checkPages,
  CREATE_FACTORY_EXCLUDED_CATEGORIES,
  fileStems,
  loadInventory,
  loadPackageRootPagedNames,
  loadPublicApiEntries,
  loadPublicApiNames,
  renderFactsBlock,
  resolveUnresolvedRecord,
  selectedFunctions,
  simplifyType,
  surfacesLine,
  usageLines,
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
  'expression/scalar-tree': 11,
  'arithmetic/ufuncs': 73,
  'arithmetic/arith-dispatch': 55,
  'arithmetic/arith-factories': 29,
  'trigonometry/trig-factories': 19,
  'statistics/descriptive-measures': 148,
  'statistics/distribution-functions': 120,
  'functions/scalar': 81,
  'functions/pde': 114,
  'functions/signal': 590,
  'functions/typed': 767,
  'functions/numeric': 419,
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
  'functions/image': 368,
  'functions/cas': 418,
  'functions/factories': 117,
  'functions/gpu-kernels': 6,
  'functions/matrix-functions': 6,
  'functions/ml': 5,
  'functions/statistics': 2,
  'functions/shared': 2,
  'functions/wasm': 2,
  'gpu/(root)': 21,
  'autograd/(root)': 5,
  'assembly/(root)': 10,
  'assembly/ops': 213,
  'assembly/array-kernels': 57,
  'assembly/matrix-kernels': 5,
  'assembly/types': 1,
  'matrix/operations': 313,
  'statistics/statistical-models': 169,
  'statistics/stochastic-processes': 103,
  'statistics/statistical-inference': 68,
  'statistics/spatial-clustering': 61,
  'compat/(root)': 1,
  'compat/factories': 12,
  'compat/fraction': 1,
  'compat/linear-algebra': 1,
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
  ok(
    functions.every((r) =>
      r.classification === 'function'
        ? r.surfaces.functionsExport === true ||
          (r.surfaces.packageRoot === true &&
            PACKAGE_ROOT_PAGED_CATEGORIES.has(`${r.package}/${r.category}`))
        : r.surfaces.packageRoot === true &&
          PACKAGE_ROOT_PAGED_CATEGORIES.has(`${r.package}/${r.category}`)
    )
  );
  ok(
    functions.every((r) => r.surfaces.functionsExport || r.surfaces.packageRoot),
    'every selected record carries a pageable surface'
  );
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
  // The `(root)` pseudo-category selects nothing: every record of it is a create*
  // DI factory that the api index excludes.
  deepEqual(
    statistics.filter((r) => r.category === '(root)').map((r) => r.name),
    []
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
    kind: 'function',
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
  const apiEntries = new Map([['@danielsimonjr/mathts-matrix', new Map([['matMul', 'function']])]]);

  // A package-root-only record of a pair outside PACKAGE_ROOT_PAGED_CATEGORIES stays out of
  // the pages even though its package/category pair is already covered.
  const bridgeRecord = packageRootRecord({ name: 'bridgeOnly', pkg: 'matrix', cat: 'bridge' });
  deepEqual(selectedFunctions({ records: [bridgeRecord], aliases: [] }, apiNames, new Map()), []);

  // `matrix/(root)` is a committed wave-7 pair: the listed and still-unlinked gates decide
  // inside it, without any set mutation.
  deepEqual(
    selectedFunctions(inventory, apiNames, new Map([]), apiEntries).map((r) => r.name),
    ['matMul'],
    'a listed, still-unlinked name of a package-root paged category gets its page'
  );
  deepEqual(
    selectedFunctions(inventory, apiNames, new Map([['matMul', new Set(['functions/cas'])]])),
    [],
    'a name another pair already pages gets nothing: a second page would duplicate it'
  );
  deepEqual(
    selectedFunctions(
      inventory,
      new Map([['@danielsimonjr/mathts-matrix', new Set()]]),
      new Map(),
      apiEntries
    ),
    [],
    'a name docs/api/API.md does not list for the package gets no page'
  );
  deepEqual(
    selectedFunctions(inventory, new Map(), new Map(), apiEntries),
    [],
    'an unreadable API index pages nothing from that category'
  );
  // A record that carries the functions-export surface keeps its page whatever the rule
  // says, so an earlier wave never loses a page.
  const exported = { ...packageRootRecord(), surfaces: { functionsExport: true } };
  deepEqual(
    selectedFunctions({ records: [exported], aliases: [] }, apiNames, new Map()).map((r) => r.name),
    ['matMul'],
    'the functions-export surface keeps its page'
  );
  deepEqual(
    selectedFunctions({ records: [exported], aliases: [] }, new Map(), new Map()).map(
      (r) => r.name
    ),
    ['matMul'],
    'an unlisted functions-export record of a non-public-only pair keeps its page too'
  );
});

test('a public-API-only category pages the functions-export surface only', () => {
  // A wave-6 statistics pair keeps its authored functions-export catalog: a listed name that
  // only the package root exports gets no page, and an unlisted functions export gets none.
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
  // The set holds the 30 wave-6 statistics categories; wave 7 adds the four compat pairs,
  // the seven package-root pairs of core, the gpu package root, the five assembly pairs, the
  // four matrix pairs, the three plot pairs and the autograd package root.
  equal(PUBLIC_API_ONLY_CATEGORIES.size, 30);
  for (const pair of PUBLIC_API_ONLY_CATEGORIES) ok(pair.startsWith('statistics/'), pair);
  // The wave-7 package-root set holds the four compat pairs, the seven core pairs,
  // gpu/(root), the four matrix pairs and the autograd package root, every pair also in
  // CATEGORIES.
  deepEqual([...PACKAGE_ROOT_PAGED_CATEGORIES].sort(), [
    'assembly/(root)',
    'assembly/array-kernels',
    'assembly/matrix-kernels',
    'assembly/ops',
    'assembly/types',
    'autograd/(root)',
    'compat/(root)',
    'compat/factories',
    'compat/fraction',
    'compat/linear-algebra',
    'core/config',
    'core/error',
    'core/factory-substrate',
    'core/function-registry',
    'core/numeric',
    'core/typed-function',
    'core/types',
    'gpu/(root)',
    'matrix/(root)',
    'matrix/backends',
    'matrix/operations',
    'matrix/types',
    'plot/charts',
    'plot/render',
    'plot/three',
  ]);
  for (const pair of PACKAGE_ROOT_PAGED_CATEGORIES) ok(CATEGORIES.includes(pair), pair);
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
      '- [`tensorContract`](../reference/functions/matrix/math/t/tensorContract.md) · function',
      '',
      '## @danielsimonjr/mathts-parallel/worker (1)',
      '',
      '- [`chunkTyped`](parallel-workerpool.md) · function',
    ].join('\n')
  );
  try {
    const names = loadPublicApiNames(apiPath);
    deepEqual([...names.get('@danielsimonjr/mathts-matrix')].sort(), ['matMul', 'tensorContract']);
    // A subpath row documents names of the base package: the inventory records them under
    // the base package, so the root section of that package is the lookup the gate needs.
    deepEqual([...names.get('@danielsimonjr/mathts-parallel/worker')], ['chunkTyped']);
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
    // PACKAGE_ROOT_PAGED_CATEGORIES are gpu/(root) and the seven core pairs, so such a
    // record pages nothing outside them (the `polyFit` record of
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
      '@danielsimonjr/mathts-statistics'
    ) ?? []
  );
  for (const name of Object.values(reexportPaged).flat()) {
    equal(sectionNames.has(name), false, `${name} must not be listed in API.md's statistics root`);
  }
  // The filter changes the selection only inside the public-only categories: a category
  // outside the set keeps its wave-time coverage, so no page of an earlier wave turns stale.
  const outside = selected.filter(
    (r) => !PUBLIC_API_ONLY_CATEGORIES.has(`${r.package}/${r.category}`)
  );
  // 4486 under the pre-stats-a CATEGORIES alone; typed (767), matrix/operations (286) and
  // the leftovers categories (143) sit outside the public-only set. The stats-a categories
  // (366 pages) sit inside it, so they add nothing here; the wave-7 gpu merge (#3086) adds
  // gpu/(root)'s 18 package-root pages and core's 73, the matrix lane adds 85 (42
  // `matrix/(root)` + 14 `matrix/backends` + 27 `matrix/operations` + 2 `matrix/types`),
  // the wave-7 compat pairs add 15, the wave-7 plot pairs add 21, wave 7 adds the 5
  // `autograd/(root)` pages outside the public-only set (the two-pass skips the autograd
  // `derivative` and `jacobian` names, which the functions pages already page), and the two
  // re-exported create* builders sit outside it. The AS package-root wave adds the 286
  // package-root pages of assembly outside the set and the compat pairs add their 15 beside
  // them: 4486 + 767 + 286 + 143 + 18 + 73 + 85 + 21 + 5 + 2 + 286 + 15 = 6187.
  equal(outside.length, 6187);
});

// ---------------------------------------------------------------------------
// Wave 7: the compat package-root pages (#3020).
// ---------------------------------------------------------------------------

/** A compat package-root record shaped like the committed inventory's. */
function compatRootRecord({
  name,
  cat = 'factories',
  classification = 'function',
  kind = 'function',
  functionsExport = false,
  ...rest
}) {
  return {
    classification,
    kind,
    name,
    package: 'compat',
    category: cat,
    sourceFile: `compat/src/${cat}.ts`,
    signatures: ['(x: unknown): unknown'],
    surfaces: { functionsExport, expressionScope: false, compatAll: false, packageRoot: true },
    ...rest,
  };
}

/** The name→kind map `loadPublicApiEntries` builds, shaped for one compat section. */
function compatApiEntries(rows) {
  return new Map([['@danielsimonjr/mathts-compat', new Map(Object.entries(rows))]]);
}

test('selectedFunctions pages the 15 listed compat names, and no other compat record', () => {
  const inventory = loadInventory();
  const compat = selectedFunctions(inventory).filter((r) => r.package === 'compat');
  deepEqual(compat.map((r) => `${r.category}/${r.name}`).sort(), [
    '(root)/create',
    'factories/compatFractionToCoreFraction',
    'factories/compile',
    'factories/coreFractionToCompatFraction',
    'factories/coreFractionToMathjs',
    'factories/evaluateWithOptions',
    'factories/factory',
    'factories/isBigNumber_',
    'factories/isComplex_',
    'factories/isFraction_',
    'factories/isNumber_',
    'factories/mathjsToCoreFraction',
    'factories/parserWithOptions',
    'fraction/isCompatFractionValue',
    'linear-algebra/expm',
  ]);
});

test('a package-root alias record pages only when the index lists the name as callable', () => {
  // compat's `factory` export is classified `alias` (its declared name is `compatFactory`),
  // and its page comes from that record. compat's `BigNumber` class alias carries the same
  // record shape, but the index lists the name as `alias`, so it pages nothing.
  const inventory = {
    records: [
      compatRootRecord({
        name: 'factory',
        classification: 'alias',
        aliasOf: 'compatFactory',
        canonicalName: 'compatFactory',
      }),
      compatRootRecord({
        name: 'BigNumber',
        classification: 'alias',
        aliasOf: 'compatBigNumber',
        canonicalName: 'compatBigNumber',
      }),
    ],
    aliases: [],
  };
  const apiEntries = compatApiEntries({
    factory: 'function',
    BigNumber: 'alias',
  });
  deepEqual(
    selectedFunctions(inventory, loadPublicApiNames(), new Map(), apiEntries).map((r) => r.name),
    ['factory']
  );
});

test('a name an earlier wave paged never takes a second package-root page', () => {
  // compat re-exports `evaluate` under its package root, but the functions export of the
  // same name holds the committed page, so the compat record pages nothing.
  const inventory = {
    records: [
      compatRootRecord({ name: 'evaluate' }),
      makeRecord({
        name: 'evaluate',
        pkg: 'functions',
        cat: 'support',
        file: 'f.ts',
      }),
    ],
    aliases: [],
  };
  const apiEntries = compatApiEntries({ evaluate: 'function' });
  const apiNames = new Map([['@danielsimonjr/mathts-compat', new Set(['evaluate'])]]);
  deepEqual(
    selectedFunctions(inventory, apiNames, new Map(), apiEntries).map(
      (r) => `${r.package}/${r.name}`
    ),
    ['functions/evaluate']
  );
});

test('loadPublicApiEntries reads the kind column of every listed name', () => {
  const apiPath = join(tmpdir(), `w7-entries-${process.pid}.md`);
  writeFileSync(
    apiPath,
    [
      '# API',
      '',
      '## @danielsimonjr/mathts-compat',
      '',
      '### (root) (2)',
      '',
      '- [`create`](compat.md) · function · `(factories?: CompatFactoryInput): DefaultInstance`',
      '- [`BIGNUMBER_E`](compat.md) · constant',
      '',
      '### dispatch (1)',
      '',
      '- [`DenseMatrix`](compat.md) · alias · `new (rows: number): DenseMatrix`',
    ].join('\n')
  );
  try {
    const entries = loadPublicApiEntries(apiPath);
    deepEqual(
      [...entries.get('@danielsimonjr/mathts-compat').entries()],
      [
        ['create', 'function'],
        ['BIGNUMBER_E', 'constant'],
        ['DenseMatrix', 'alias'],
      ]
    );
  } finally {
    rmSync(apiPath, { force: true });
  }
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
