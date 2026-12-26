#!/usr/bin/env node
/**
 * Generate (and CI-check) Mathematica-style per-function reference pages.
 *
 *   node tools/function-pages/generate-function-pages.mjs          # (re)write the pages
 *   node tools/function-pages/generate-function-pages.mjs --check  # fail if any is stale (CI)
 *
 * For each record in `docs/Architecture/function-inventory.json` whose classification is
 * `function`, whose `surfaces.functionsExport` is true, and whose `package/category` pair is
 * listed in {@link CATEGORIES}, the generator writes
 * `docs/reference/functions/<package>/<category>/<name>.md`. Only the block between the
 * BEGIN/END GENERATED markers is generated; hand-written prose outside the markers survives
 * regeneration.
 *
 * A category with more than {@link MAX_DIRECT_FILES} (25) functions splits into first-letter
 * sub-folders (for example `a`, `c-s`, `t`) so no directory holds more than 25 direct files.
 * Each category folder also gets a generated `index.md`.
 *
 * Facts come only from the inventory and the package manifests; the generator writes no prose.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Directory that holds this script. */
const HERE = dirname(fileURLToPath(import.meta.url));
/** Repository root (two levels above this script). */
const REPO = resolve(HERE, '..', '..');
/** Committed inventory emitted by `bun run docs:deps`. */
const INVENTORY = join(REPO, 'docs', 'Architecture', 'function-inventory.json');
/** Root under which every per-function page lives. */
const PAGES_ROOT = join(REPO, 'docs', 'reference', 'functions');
/** Base URL for links to source files on the default branch. */
const SOURCE_BASE = 'https://github.com/danielsimonjr/MathTS/blob/main';
/** Base URL for links to an npm package. */
const NPM_BASE = 'https://www.npmjs.com/package';

/** First generated marker; the text between it and {@link END} is rewritten every run. */
const BEGIN = '<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->';
/** Closing generated marker. */
const END = '<!-- END GENERATED -->';

/**
 * The `package/category` pairs the generator covers. Wave 1 covers the trigonometry
 * dispatch family; wave 2 the geometry `regions` category; wave 3 the core, functions,
 * matrix, expression and remaining geometry categories (including the `(root)`
 * pseudo-category of a package's top-level exports); waves 3 and later also add the
 * arithmetic families and the trigonometry factories; wave 4 the scalar and PDE sets;
 * wave 5 `functions/signal`, `functions/graph`, `functions/control`, `functions/special`
 * (with the alias re-export rule), `functions/image` and `functions/cas`; wave 6
 * `functions/typed` — the typed-dispatch function graph — the 26 remaining `statistics`
 * categories and `matrix/operations` (#3020), then the remaining `functions` categories
 * (`factories`, `gpu-kernels`, `matrix-functions`, `ml`, `statistics`, `shared`, `wasm` —
 * with the `create*` factory exclusion now covering `functions/factories` too) and the
 * `gpu` package root; wave 7 the AssemblyScript package-root categories `assembly/(root)`,
 * `assembly/ops`, `assembly/array-kernels`, `assembly/matrix-kernels` and
 * `assembly/types` (#3020), the four parallel pairs — `(root)`, `operations`,
 * `strategies` and `workerpool` — whose records carry the package-root surface only, the
 * plot categories `charts`, `three` and `render` through the package-root surface, and the
 * `autograd` package root, whose AD entry points
 * `derivative`, `forwardDiagonalGrad`, `forwardGrad`, `grad`, `jacobian`, `reverseGrad` and
 * `valueAndGrad` are exported only by the package root (#3020). Wave 7 also pages the
 * package-root surface of `matrix` — the
 * four pairs `(root)`, `backends`, `operations` and `types` — and pages the `gpu/(root)`
 * package-root surface the gpu lane left (all
 * lanes' pairs sit in {@link PACKAGE_ROOT_PAGED_CATEGORIES}); wave 7 also pages the
 * `packages/typed-function` package root. Add a new pair to extend the pages
 * to another category. A pair of {@link PACKAGE_ROOT_PAGED_CATEGORIES} pages only the
 * names the matching list of {@link PACKAGE_ROOT_PAGED_NAMES_FILE} holds, so a wave pages
 * exactly the names its inventory recorded as unlinked.
 *
 * Wave 7 adds the expression package root pairs: `expression/compiler`,
 * `expression/evaluator`, `expression/node` and `expression/worksheet` (#3020); the
 * `expression/scalar-tree` pair is already listed, and its package-root surface joins
 * {@link PACKAGE_ROOT_PAGED_CATEGORIES}. Wave 7 pages the plot categories `charts`,
 * `three` and `render` and the `core` pairs through the package-root surface: the pairs
 * join {@link CATEGORIES} and {@link PACKAGE_ROOT_PAGED_CATEGORIES} together (a pair in
 * that set pages a record's package-root surface). `functions/numeric` gains its two
 * publicly re-exported `create*` names (`createMesh` / `createSpace`, see the listing
 * exception on the {@link selectedFunctions} factory exclusion) without joining that
 * set, because both names are public through a package root that re-exports them.
 *
 * Wave 7 also pages the package-root surface of pairs already listed here (see
 * {@link PACKAGE_ROOT_PAGED_CATEGORIES}): the `statistics` kernels lane pages the wave-7
 * inventory records in `statistics/(root)` and `statistics/descriptive-measures` through
 * {@link PACKAGE_ROOT_PAGED_CATEGORIES} (the `@danielsimonjr/mathts-statistics/kernels`
 * subpath re-exports them while their records carry only the package-root surface), the
 * `gpu/(root)` records through the gpu rule — the `gpu` package holds no key in
 * {@link PACKAGE_ROOT_PAGED_NAMES_FILE}, so its pair pages every listed record — and
 * the seven `core` pairs with `core/config`, `core/error`, `core/function-registry` and
 * `core/typed-function` joining this list (#3020), the four `matrix` pairs, and the
 * three plot pairs through theirs; `core/factory-substrate`, `core/numeric`
 * and `core/types` already sat in it, and the wave-7 inventory adds the package-root surface
 * (see {@link PUBLIC_API_ONLY_CATEGORIES}). The `autograd/(root)` pair joins both
 * {@link CATEGORIES} and {@link PACKAGE_ROOT_PAGED_CATEGORIES}: the AD entry points
 * `derivative`, `forwardDiagonalGrad`, `forwardGrad`, `grad`, `jacobian`, `reverseGrad` and
 * `valueAndGrad` are exported only by the package root (#3020). Wave 7 also fixes the
 * listed-name gate of the
 * statistics categories: a wave-6 statistics record whose public listing sits under
 * `@danielsimonjr/mathts-functions` now pages through the functions-export set (see
 * {@link selectedFunctions}). Wave 7 also adds the
 * `packages/typed-function/(root)` pair to this list and pages the `packages/typed-function`
 * package root through the same set (#3020). That wave also pages the worker-pool surface
 * of `@danielsimonjr/mathts-parallel` as `parallel/workerpool`, which joins {@link CATEGORIES}
 * and {@link PACKAGE_ROOT_PAGED_CATEGORIES}, so the package-root-only records of the
 * worker-pool surface take their pages. Wave 7 also pages the four `workbook` categories
 * joined to this list, whose records carry the package-root surface only (#3020).
 */
export const CATEGORIES = [
  'trigonometry/trig-dispatch',
  'geometry/regions',
  'core/types',
  'core/type-guards',
  'core/numeric',
  'core/factory-substrate',
  'core/special-functions',
  'core/decimal',
  'core/collections',
  'functions/finance',
  'functions/composite',
  'functions/support',
  'matrix/types',
  'matrix/bridge',
  'matrix/(root)',
  'expression/scalar-tree',
  'arithmetic/ufuncs',
  'arithmetic/arith-dispatch',
  'arithmetic/arith-factories',
  'trigonometry/trig-factories',
  'geometry/(root)',
  'geometry/hulls-tessellation',
  'geometry/intersections',
  'geometry/polygons-predicates',
  'geometry/polyshape',
  'geometry/shapes',
  'geometry/spatial',
  'geometry/transforms',
  'geometry/triangulation',
  'statistics/families',
  'statistics/descriptive-measures',
  'statistics/distribution-functions',
  'functions/numbertheory',
  'functions/combinatorics',
  'functions/scalar',
  'functions/pde',
  'functions/signal',
  'functions/numeric',
  'functions/graph',
  'functions/control',
  'functions/special',
  'functions/image',
  'functions/cas',
  'matrix/operations',
  'functions/typed',
  'statistics/named-distributions',
  'statistics/correlation-measures',
  'statistics/distribution-api',
  'statistics/experimental-design',
  'statistics/tests-of-significance',
  'statistics/parallel-summaries',
  'statistics/matlab-fitting',
  'statistics/api-bindings',
  'statistics/probability-laws',
  'statistics/matlab-procedures',
  'statistics/random-generators',
  'statistics/random-objects',
  'statistics/counting',
  'statistics/survival-analysis',
  'statistics/matlab-inference',
  'statistics/quality-control',
  'statistics/copulas',
  'statistics/spatial-statistics',
  'statistics/(root)',
  'statistics/matlab-simulation',
  'statistics/likelihood-estimation',
  'statistics/random-variables',
  'statistics/matlab-two-sample',
  'statistics/process-distributions',
  'statistics/smoothed-densities',
  'statistics/learned-distributions',
  'statistics/statistical-models',
  'statistics/stochastic-processes',
  'statistics/statistical-inference',
  'statistics/spatial-clustering',
  'functions/factories',
  'functions/gpu-kernels',
  'functions/matrix-functions',
  'functions/ml',
  'functions/statistics',
  'functions/shared',
  'functions/wasm',
  'gpu/(root)',
  'compat/(root)',
  'compat/factories',
  'compat/fraction',
  'compat/linear-algebra',
  'parallel/(root)',
  'parallel/operations',
  'parallel/strategies',
  'parallel/workerpool',
  'matrix/backends',
  'packages/typed-function/(root)',
  'assembly/(root)',
  'assembly/ops',
  'assembly/array-kernels',
  'assembly/matrix-kernels',
  'assembly/types',
  'core/config',
  'core/error',
  'core/function-registry',
  'core/typed-function',
  'expression/compiler',
  'expression/evaluator',
  'expression/node',
  'expression/worksheet',
  'workbook/(root)',
  'workbook/document',
  'workbook/execution',
  'workbook/render',
  'plot/charts',
  'plot/three',
  'plot/render',
  'autograd/(root)',
  'parallel/workerpool',
];

/** The most direct files (pages) a single directory may hold before it must split. */
export const MAX_DIRECT_FILES = 25;

/** The file name of a category index. */
const INDEX_NAME = 'index.md';

/**
 * Reads and parses the committed function inventory.
 *
 * @returns {object} The parsed `docs/Architecture/function-inventory.json` document.
 */
export function loadInventory() {
  return JSON.parse(readFileSync(INVENTORY, 'utf8'));
}

/**
 * Categories whose `create*` records carry no page. `tools/generate-public-api-index.mjs`
 * keeps a per-package allowlist (`CREATE_FACTORY_KEEP`) of the `create*` names that are
 * genuine user-facing builders and documents the rest as factory-injection factories that
 * the public API index excludes. The `create*` records of these categories are not listed
 * in `docs/api/API.md` for their package, so they are not public API exports of the
 * package root entry points and get no page (a record of a category not in this set keeps
 * the coverage its wave gave it). `functions/factories` joined with wave 6: its only
 * `create*` record, `createUnit`, is a typed-function registration factory that
 * `docs/api/API.md` does not list. Pages are only for the names the public API index
 * lists, so the factory exclusion holds for every later-wave category too: a wave 7
 * category joins the set together with its `CATEGORIES` entry.
 */
export const CREATE_FACTORY_EXCLUDED_CATEGORIES = new Set([
  'functions/numeric',
  'functions/factories',
]);

/**
 * The `package/category` pairs whose pages are restricted to the names the public API index
 * lists for the package's root entry point. `docs/api/API.md` is generated from the built
 * entry namespaces and CI-checked (`node tools/generate-public-api-index.mjs --check`), so it
 * is the generated authority on which exports are public: a record of one of these categories
 * whose name no `## <npm package>` section of that file lists gets no page. Earlier-wave
 * categories are outside the set and keep the coverage their wave gave them, so no committed
 * page turns into an orphan when a later export is renamed.
 *
 * Wave 6 lists the 26 remaining `statistics` categories (#3020): a name that the functions
 * entry point does not export pages nothing here, whatever surface it carries, because those
 * pages were authored for the functions-export set.
 */
export const PUBLIC_API_ONLY_CATEGORIES = new Set([
  'statistics/named-distributions',
  'statistics/correlation-measures',
  'statistics/distribution-api',
  'statistics/experimental-design',
  'statistics/tests-of-significance',
  'statistics/parallel-summaries',
  'statistics/matlab-fitting',
  'statistics/api-bindings',
  'statistics/probability-laws',
  'statistics/matlab-procedures',
  'statistics/random-generators',
  'statistics/random-objects',
  'statistics/counting',
  'statistics/survival-analysis',
  'statistics/matlab-inference',
  'statistics/quality-control',
  'statistics/copulas',
  'statistics/spatial-statistics',
  'statistics/(root)',
  'statistics/matlab-simulation',
  'statistics/likelihood-estimation',
  'statistics/random-variables',
  'statistics/matlab-two-sample',
  'statistics/process-distributions',
  'statistics/smoothed-densities',
  'statistics/learned-distributions',
  'statistics/statistical-models',
  'statistics/stochastic-processes',
  'statistics/statistical-inference',
  'statistics/spatial-clustering',
]);

/**
 * The `package/category` pairs whose pages come only from the package-root surface (wave 7
 * and later): the inventory records them because a public entry point exports them, but no
 * earlier surface does. A pair must be listed here before it is added to {@link CATEGORIES},
 * so a category cannot page a name that `docs/api/API.md` does not list for its package —
 * that page would have no link to it. Wave 7 adds the five expression pairs of
 * `@danielsimonjr/mathts-expression` (#3020), pages the AssemblyScript package-root
 * categories of `@danielsimonjr/mathts-wasm` (#3020): every record of these categories is
 * a package-root export and the public API index lists every paged name in the
 * `## @danielsimonjr/mathts-wasm` section, gated by the committed
 * {@link PACKAGE_ROOT_PAGED_NAMES_FILE} lists. Wave 7 also pages the package-root surface
 * of `matrix` — its four pairs `(root)`, `backends`, `operations` and `types` — the three
 * plot pairs of `PLOT_PACKAGE_ROOT_PAGED_CATEGORIES`, whose records carry only the
 * package-root surface, and adds the `gpu` package root (#3020, gpu lane merge #3086),
 * whose 18 records are package-root-only (the gpu package ships no `functions` export).
 * Wave 7 also lists the four parallel pairs (#3020): `(root)`, `operations`, `strategies`
 * and `workerpool`, whose records carry the package-root surface only (`functionsExport`
 * is false), so they page nothing without an entry here. Wave 7 also lists the four
 * `compat` pairs and the seven `core` pairs whose records carry the package-root-only
 * surfaces of `@danielsimonjr/mathts-compat` and `@danielsimonjr/mathts-core` (#3020):
 * `compat/(root)`, `compat/factories`, `compat/fraction` and `compat/linear-algebra`
 * here, and `core/config`, `core/error`, `core/function-registry` and
 * `core/typed-function` join this list beside `core/factory-substrate`, which already sat
 * in it (the five unlisted `core/factory-substrate` pages stayed selected). From the
 * autograd merge (#3090) the `autograd` package root is here too: its AD entry points
 * `derivative`, `forwardDiagonalGrad`, `forwardGrad`, `grad`, `jacobian`, `reverseGrad`
 * and `valueAndGrad` are listed only under the
 * `## @danielsimonjr/mathts-autograd` section of `docs/api/API.md`. Wave 7 also pages the
 * `(root)`, `document`, `execution` and `render` categories of
 * `@danielsimonjr/mathts-workbook`, whose records carry the package-root surface only, and
 * the two `statistics` pairs that the `@danielsimonjr/mathts-statistics/kernels` subpath
 * re-exports: the wave-7 inventory recorded the quantile/numeric kernels of
 * `statistics/(root)` and the Kendall and moment cores of
 * `statistics/descriptive-measures` with only the package-root surface (their names sit in
 * the `kernels` section of `docs/api/API.md` rather than in the section of the base
 * package). Wave 7 also pages the `packages/typed-function` package root, whose records
 * carry the package-root surface only. A package-root-only
 * record of one of these pairs takes a page only when `docs/api/API.md` lists the name for
 * the record's package root, because these pages are authored for the package-root export
 * set. A pair in this set also keeps the listed-name gate of
 * {@link PUBLIC_API_ONLY_CATEGORIES} and the still-unlinked gate of {@link pagePairIndex},
 * and it keeps the functions-export coverage its earlier wave gave (the five unlisted
 * `core/factory-substrate` pages stayed selected). A wave-6 statistics pair never enters
 * the set, so {@link PUBLIC_API_ONLY_CATEGORIES}'s whole-record gate is
 * unchanged.
 *
 * The other statistics categories stay out of this set: their listed names page through
 * their functions-export record instead, and adding the package-root pair that carries
 * `erfi` (`assembly/ops`) would page every AssemblyScript kernel the wasm root lists,
 * which is the wasm lane's catalog.
 *
 * A name already paged anywhere keeps its one page: a package-root record whose name
 * another record of any package already pages (a wave's `functionsExport` selection, for
 * example the type guards of `core/typed-function` that `core/type-guards` and other
 * categories page, or a functions-export record of another package such as `norm2` of
 * `functions/typed`, or the `initializePool` / `terminatePool` of `arithmetic/arith-dispatch`,
 * which page the same-named parallel `workerpool` records' names from there, so those two
 * parallel records take no page) is skipped. {@link selectedFunctions} does the skip in its
 * package-root pass, and the pages root stays name-unique — the invariant the public API
 * index's plain-name fallback (`buildPageIndexMap`) depends on. The compat pairs are the
 * one documented exception, read from their {@link kind} column in `docs/api/API.md`: an
 * alias-classified compat record whose kind is `function` or `type-guard` takes the
 * alias's own page beside the declaring page of the same name (see
 * {@link selectedFunctions}' pass 3).
 */
/**
 * The wave-7 plot pairs of {@link PACKAGE_ROOT_PAGED_CATEGORIES}: the package-root surfaces
 * this branch pages beyond `main`. The public API index guards its collision logic with these
 * pairs only — a plain row keeps its plain link unless the colliding page belongs to one of
 * these pairs, so the core package-root pages `main` already links are not taken away again.
 */
export const PLOT_PACKAGE_ROOT_PAGED_CATEGORIES = new Set([
  'plot/charts',
  'plot/three',
  'plot/render',
]);

export const PACKAGE_ROOT_PAGED_CATEGORIES = new Set([
  'expression/scalar-tree',
  'expression/compiler',
  'expression/evaluator',
  'expression/node',
  'expression/worksheet',
  'compat/(root)',
  'compat/factories',
  'compat/fraction',
  'compat/linear-algebra',
  'matrix/(root)',
  'matrix/backends',
  'matrix/operations',
  'matrix/types',
  'gpu/(root)',
  'packages/typed-function/(root)',
  'parallel/(root)',
  'parallel/operations',
  'parallel/strategies',
  'parallel/workerpool',
  'assembly/(root)',
  'assembly/ops',
  'assembly/array-kernels',
  'assembly/matrix-kernels',
  'assembly/types',
  'core/config',
  'core/error',
  'core/factory-substrate',
  'core/function-registry',
  'core/numeric',
  'core/typed-function',
  'core/types',
  'workbook/(root)',
  'workbook/document',
  'workbook/execution',
  'workbook/render',
  ...PLOT_PACKAGE_ROOT_PAGED_CATEGORIES,
  'autograd/(root)',
  'statistics/(root)',
  'statistics/descriptive-measures',
]);

/**
 * The four compat pairs of {@link PACKAGE_ROOT_PAGED_CATEGORIES}. They are the documented
 * exception to the still-unlinked gate of {@link selectedFunctions}' passes 2 and 3: a
 * same-named page of a compat package-root pair describes compat's own root surface, so it
 * does not make the name detailed elsewhere (compat's `create` beside core's, pinned by
 * the pass-3 alias rule's tests). The other package-root pairs keep the strict gate, so a
 * name their committed tree already pages through another package (typed-function's
 * `create` and `typed` beside core's pages) stays suppressed.
 */
export const COMPAT_PACKAGE_ROOT_PAGED_CATEGORIES = new Set([
  'compat/(root)',
  'compat/factories',
  'compat/fraction',
  'compat/linear-algebra',
]);

/** File holding the package-root names each wave pages, keyed by workspace directory. */
const PACKAGE_ROOT_PAGED_NAMES_FILE = join(HERE, 'package-root-paged-names.json');

/**
 * Reads the committed package-root name lists {@link PACKAGE_ROOT_PAGED_NAMES_FILE} holds.
 *
 * A pair of {@link PACKAGE_ROOT_PAGED_CATEGORIES} pages only the names its package key
 * holds: wave 7 recorded exactly the `@danielsimonjr/mathts-wasm` package-root names the
 * API index still left unlinked, so the package-root re-exports the wave did not record
 * (the camelCase typed functions the API index already links through another package's
 * page) page nothing. A package key the file does not hold pages every listed record, so
 * a later wave that pages a package-root category whole needs no entry.
 *
 * @param {string} [path] - Absolute path of the committed list file.
 * @returns {Map<string, Set<string>>} workspace directory → its paged names.
 */
export function loadPackageRootPagedNames(path = PACKAGE_ROOT_PAGED_NAMES_FILE) {
  const raw = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  return new Map(Object.entries(raw).map(([pkg, names]) => [pkg, new Set(names)]));
}

/** Path of the generated public API index, the authority for a package root's names. */
const API_DOC = join(REPO, 'docs', 'api', 'API.md');

/** The pseudo-category of a package's top-level exports, as docs/api/API.md reads it. */
const ROOT_CATEGORY = '(root)';

/** The record package the inventory names when it cannot resolve a source file. */
const UNRESOLVED_PACKAGE = '(unresolved)';

/**
 * Reads the names `docs/api/API.md` lists for each package, keyed by the exact package name of
 * a section heading. Every section of a package counts: wave 7 gives a package-root export its
 * real category, so its name sits under that category heading rather than under `(root)`.
 *
 * A documented subpath surface (`## <npm package>/<subpath>`, for example
 * `@danielsimonjr/mathts-statistics/kernels`) keeps its own key, so a name listed only there is
 * never read as a root export of the base package. A package the index does not index has no
 * key, and its records page nothing through {@link PUBLIC_API_ONLY_CATEGORIES}.
 *
 * @param {string} [apiPath] - Absolute path of the generated API index.
 * @returns {Map<string, Set<string>>} package name → its listed export names.
 */
export function loadPublicApiNames(apiPath = API_DOC) {
  const byPackage = new Map();
  for (const [pkg, entries] of loadPublicApiEntries(apiPath)) {
    byPackage.set(pkg, new Set(entries.keys()));
  }
  return byPackage;
}

/**
 * Reads the kind `docs/api/API.md` prints for each listed name of a package.
 *
 * The entry line's kind column is the display kind of the record the index read for that
 * package: `function`, `type-guard`, `alias`, `constant` and so on. A wave-7 package-root
 * record pages only when the index lists its name with the callable kinds, because an
 * `alias` row is a re-export of a value another package's page already documents (compat's
 * `BigNumber`, `apply`, `log`, `typed`), and a `constant` or a class row is not a function
 * page.
 *
 * @param {string} [apiPath] - Absolute path of the generated API index.
 * @returns {Map<string, Map<string, string>>} package name → listed name → kind.
 */
export function loadPublicApiEntries(apiPath = API_DOC) {
  const byPackage = new Map();
  let pkg = null;
  for (const line of readFileSync(apiPath, 'utf8').split('\n')) {
    const heading = line.match(/^## (\S+)/);
    if (heading) {
      pkg = heading[1];
      if (!byPackage.has(pkg)) byPackage.set(pkg, new Map());
      continue;
    }
    if (!pkg) continue;
    const entry = line.match(/^- \[`([^`]+)`\]\(([^)]*)\)[^·]*·\s*(\S+)/);
    if (entry) byPackage.get(pkg).set(entry[1], entry[3]);
  }
  return byPackage;
}

/** The kinds of a listed name that put it on a function page. */
const PAGED_KINDS = new Set(['function', 'type-guard']);

/** Committed output document of `tools/generate-public-api-index.mjs`, parsed at runtime. */
const API_MD = join(REPO, 'docs', 'api', 'API.md');

/**
 * Parses the per-package export names out of `docs/api/API.md`.
 *
 * The document holds one `## <package>` section per indexed surface and lists each export
 * as `- [`name`](doclink) · kind · signature`. Everything after the section heading until
 * the next `##` (or `#`) heading belongs to one section; `###` subsections nest inside it.
 *
 * @param {string} text - The raw `API.md` text.
 * @returns {Map<string, string[]>} A map from each `##` section heading to its listed names.
 */
export function parseApiSections(text) {
  const sections = new Map();
  let current = null;
  for (const line of text.split('\n')) {
    if (/^#{1,2} /.test(line)) {
      current = line.replace(/^#{1,2} /, '').trim();
      if (!sections.has(current)) sections.set(current, []);
      continue;
    }
    const entry = /^-\s+\[`([^`]+)`\]/.exec(line);
    if (entry && current !== null) sections.get(current).push(entry[1]);
  }
  return sections;
}

/**
 * Returns the export names `docs/api/API.md` lists for the root entry of a package.
 *
 * The section heading of a root row is the package name itself (a subpath row reads
 * `@scope/pkg/subpath`). When the document holds no such section — the package is not
 * indexed — the result is `null`, and the caller must not treat that as "nothing is listed".
 *
 * @param {string} npmName - The npm package name, as a section heading would spell it.
 * @param {Map<string, string[]>} [sections] - Sections parsed from the document. When
 *   omitted, the method reads and parses `docs/api/API.md` itself.
 * @returns {string[] | null} The listed names, or `null` when the document has no section
 *   for this package.
 */
export function apiRootExportNames(npmName, sections) {
  const map = sections ?? parseApiSections(readFileSync(API_MD, 'utf8'));
  if (!map.has(npmName)) return null;
  return map.get(npmName);
}

/** Cache for workspaceDirByNpmName. */
let mapByNpm = null;

/**
 * The npm name → workspace directory map the unresolved-record remap reads. Built once:
 * the root manifest's workspaces globs expand like `expandWorkspaces` of
 * `tools/generate-public-api-index.mjs`, and the map keys each workspace directory by its
 * manifest name.
 *
 * @returns {Map<string, string>} npm package name → workspace directory.
 */
export function workspaceDirByNpmName() {
  if (mapByNpm === null) {
    const root = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
    const map = new Map();
    for (const pattern of root.workspaces ?? []) {
      if (pattern.endsWith('/*')) {
        const parent = pattern.slice(0, -2);
        for (const entry of readdirSync(join(REPO, parent), { withFileTypes: true })) {
          if (!entry.isDirectory()) continue;
          const manifest = join(REPO, parent, entry.name, 'package.json');
          if (!existsSync(manifest)) continue;
          try {
            const name = JSON.parse(readFileSync(manifest, 'utf8')).name;
            if (typeof name === 'string' && !map.has(name))
              map.set(name, `${parent}/${entry.name}`);
          } catch {
            // A malformed child manifest is not a workspace; skip it.
          }
        }
      } else if (existsSync(join(REPO, pattern, 'package.json'))) {
        const name = JSON.parse(readFileSync(join(REPO, pattern, 'package.json'), 'utf8')).name;
        if (typeof name === 'string' && !map.has(name)) map.set(name, pattern);
      }
    }
    mapByNpm = map;
  }
  return mapByNpm;
}

/**
 * The workspace directory of an npm package name, or `null` when no workspace declares it.
 *
 * @param {string} npmName - The npm package name.
 * @returns {string | null} The workspace directory, or `null`.
 */
export function workspaceDirOf(npmName) {
  return workspaceDirByNpmName().get(npmName) ?? null;
}

/**
 * Resolves a record the inventory could not place: the package-root export of the
 * AssemblyScript runtime (`__new`, `__pin`, the `abort_*` family — declared by the
 * AssemblyScript compiler itself, so the record carries no source file and the package
 * `'(unresolved)'`). The public API index still lists the name under exactly one package
 * section, because the built entry of `@danielsimonjr/mathts-wasm` exports it. When
 * exactly one indexed root section lists the name, the record is remapped to that
 * package's workspace directory with the `(root)` pseudo-category, so the name pages like
 * any other package-root export. When no section or more than one section lists it, the
 * record stays unresolved and pages nothing.
 *
 * @param {object} r - An inventory record.
 * @param {Map<string, Set<string>>} publicApiNames - The names `docs/api/API.md` lists per
 *   package (root sections only are consulted).
 * @returns {object} The record, with `package`/`category` resolved when it was unresolvable.
 */
export function resolveUnresolvedRecord(r, publicApiNames) {
  if (!r || r.package !== UNRESOLVED_PACKAGE) return r;
  if (r.surfaces?.packageRoot !== true) return r;
  const listing = [];
  for (const [npmName, names] of publicApiNames) {
    // A subpath section (`@scope/pkg/subpath`) is not a package root: npm names carry one
    // slash, a subpath row carries two.
    if ((npmName.match(/\//g) ?? []).length > 1) continue;
    if (names.has(r.name)) listing.push(npmName);
  }
  if (listing.length !== 1) return r;
  const pkgDir = workspaceDirOf(listing[0]);
  if (pkgDir === null) return r;
  return { ...r, package: pkgDir, category: ROOT_CATEGORY };
}

/**
 * Is `doc/api/API.md` listing the name a public listing of the package? A name is public
 * for the package when the section of the package itself lists it (`## <npm name>`) or when
 * a documented subpath section of the same package lists it (`## <npm name>/<subpath>`, for
 * example `## @danielsimonjr/mathts-statistics/kernels`). {@link loadPublicApiNames} keys
 * each `##` heading separately, so a re-export a subpath surface adds is public exactly
 * there — the base section holds only the names the base `.` entry exports, and the missing
 * name there does not make the subpath listing private.
 *
 * @param {string} baseNpm - The package's npm name, without a subpath.
 * @param {string} name - The export name.
 * @param {Map<string, Set<string>>} publicApiNames - Per-heading name sets, from
 *   {@link loadPublicApiNames}.
 * @returns {boolean} True when the package itself or one of its documented subpaths lists it.
 */
export function listedForPackage(baseNpm, name, publicApiNames) {
  if (publicApiNames.get(baseNpm)?.has(name) === true) return true;
  const prefix = `${baseNpm}/`;
  for (const [heading, names] of publicApiNames) {
    if (heading !== baseNpm && heading.startsWith(prefix) && names.has(name)) return true;
  }
  return false;
}

/**
 * The names that already have a page under {@link PAGES_ROOT}, mapped to the
 * `package/category` pairs that hold a page of that name. A stem with the
 * case-disambiguation suffix (`adjugate-2`) maps back to its name, so a gate checks the
 * name, not the stem.
 *
 * A `packageRoot`-only record of a {@link PACKAGE_ROOT_PAGED_CATEGORIES} pair pages only
 * when no pair other than the record's own holds a page of the name: the name is then
 * already detailed, and a second page would duplicate it and would move an existing detail
 * link of the API index. The gate reads the committed pages, not `docs/api/API.md` — the
 * index regenerates and links a fresh page immediately, so a gate on the index would orphan
 * the generator's own pages on the next run.
 *
 * @param {string} [pagesRoot] - Absolute path of the pages root.
 * @returns {Map<string, Set<string>>} name → the pairs that hold a page of that name.
 */
export function pagePairIndex(pagesRoot = PAGES_ROOT) {
  const pairs = new Map();
  const walk = (dir, rel) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) walk(abs, rel ? `${rel}/${entry.name}` : entry.name);
      else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== INDEX_NAME) {
        const parts = rel.split('/');
        // The pair is every directory before the bucket: a top-level package (`core/config`)
        // and a nested one (`packages/typed-function/(root)`) alike record their full
        // `${package}/${category}` path here, so a gate compares pairs, not prefixes.
        const pair = parts.slice(0, -1).join('/');
        const name = entry.name.slice(0, -3).replace(/-\d$/, '');
        if (!pairs.has(name)) pairs.set(name, new Set());
        pairs.get(name).add(pair);
      }
    }
  };
  if (existsSync(pagesRoot)) walk(pagesRoot, '');
  return pairs;
}

/**
 * Returns the inventory records that the generator writes pages for: classification
 * `function`, a `package/category` pair listed in {@link CATEGORIES}, a surface that can page
 * it — `surfaces.functionsExport`, or `surfaces.packageRoot` when the pair is in
 * {@link PACKAGE_ROOT_PAGED_CATEGORIES} — and, for a pair in that set or in
 * {@link PUBLIC_API_ONLY_CATEGORIES}, a name `docs/api/API.md` lists for the record's package
 * or for the functions-export set. For a `packageRoot`-only record of a
 * {@link PACKAGE_ROOT_PAGED_CATEGORIES} pair, no pair other than the record's own may already
 * hold a page of the name ({@link pagePairIndex}) unless that other pair is itself in
 * {@link PACKAGE_ROOT_PAGED_CATEGORIES} — a same-named page of a wave-7 package-root pair
 * describes that package's own root surface, so it does not make the name detailed elsewhere
 * (compat's `create` beside core's); the name is then already detailed and a second page
 * would duplicate it.
 * A record of a category in {@link CREATE_FACTORY_EXCLUDED_CATEGORIES} whose name is a
 * `create`-prefixed factory (`createX...`) is also excluded — unless the name is listed in
 * the public API index for some package root: a package that re-exports a user-facing
 * `create*` builder (plot's `createMesh` / `createSpace`) publishes it, and the declaring
 * category gets the page (`createOptimProblem` and `createUnit`, which no package root
 * lists, stay excluded).
 *
 * The listed-name rule binds both sets: the pages are for public API exports only, and the
 * committed `docs/api/API.md` is the generated index of exactly those names (see the
 * `api-bindings` wrapper `logSoftmax`, the `correlation-measures` measure `energyDistance`
 * and the `statistics/(root)` DI factories for the shape of the excluded records). A
 * functions-export record whose public listing sits under `@danielsimonjr/mathts-functions`
 * — the wave-6 statistics records like the `api-bindings` wrapper `logSoftmax` and the
 * probability-laws specials `betainc`/`erfc`/`erfinv` — is public exactly because that
 * section lists it, and its package-root-listed sibling records stay paged through their own
 * package's route (see {@link listedForPackage}). A record no section lists pages nothing.
 *
 * A package-root-only record of a pair that joins
 * {@link PACKAGE_ROOT_PAGED_CATEGORIES} pages (wave 7 and later) only when `docs/api/API.md`
 * lists the name for the record's package root or one of its documented subpaths (the
 * `kernels` section holds the listing of the `statistics` kernels lane), and a
 * functions-export record of a pair that joins {@link PACKAGE_ROOT_PAGED_CATEGORIES} keeps
 * the coverage its earlier wave gave.
 *
 * The selection is two-pass, so a package-root record cannot take a page another record
 * owns: the functions-export selection of every earlier wave first, exactly as it always
 * selected; then the package-root records of the pairs in
 * {@link PACKAGE_ROOT_PAGED_CATEGORIES}, each gated on the same listed-name rule and skipped
 * when its name is already selected. The pages root stays name-unique — one page per name
 * across every package and category — which is the invariant the public API index's
 * plain-name fallback (the `buildPageIndexMap` count of one) depends on: a second page for a
 * name would silence that fallback and un-link the rows that fall back to it.
 *
 * A name that re-exports another function keeps its own page: it is a public name of the
 * package root, and its page states the alias relation (the `possibleZeroQ` / `isZeroExact`
 * pair is the precedent).
 *
 * A wave-7 package-root pair selects the records of its package-root surface that no earlier
 * wave put on a page: the names of the functions-export records that {@link CATEGORIES}
 * covers are already paged from their own package, and a same-named package-root record adds
 * nothing. The `publicApiNames` look-up binds the choice, as for every wave-6 pair. The
 * compat categories also accept an alias-classified record whose {@link kind} is `function`
 * or `type-guard` (compat's `factory` is the compat-named re-export of the factory helper
 * `compatFactory`, classified `alias` because its declared name differs from the export), the
 * only alias surface a package-root pair pages.
 *
 * A record of a pair in {@link PACKAGE_ROOT_PAGED_CATEGORIES} whose name another package
 * already pages through its functions-export surface is skipped. The index
 * (`tools/generate-public-api-index.mjs`) links a name at its plain-key form only while
 * exactly one page in the whole pages root carries the name, so a second declaration of the
 * same public name would make that link ambiguous, and an API row would repoint from the
 * page that already serves the name to the new one. The typed-function package root holds
 * eleven such names (`isArray`, `isBigInt`, `isBoolean`, `isFunction`, `isInteger`,
 * `isNaN`, `isNull`, `isNumber`, `isObject`, `isString`, `isUndefined`): their
 * functions-export records page them under `core/type-guards`, `functions/factories` and
 * `functions/shared`, and those pages keep serving them.
 *
 * A package-root-paged record whose name a functions-export record of another package already
 * pages gets no page: the public API index already links that name to the functions-export
 * page (the `evaluate` and `parse` rows of the `@danielsimonjr/mathts-expression` section),
 * so a second page would be an unlinked duplicate. The other record must carry a
 * `functionsExport` surface, so a record of a category no wave covers never suppresses one.
 *
 * A record the inventory could not place (the AssemblyScript runtime functions of
 * `@danielsimonjr/mathts-wasm`) is resolved first, by {@link resolveUnresolvedRecord}: the
 * public API index lists the name under one package section, and the record pages as a
 * package-root export of that package.
 *
 * A package-root record of a pair in {@link PACKAGE_ROOT_PAGED_CATEGORIES} whose name another
 * package already exposes through the functions export is skipped: that name pages from its
 * owning package's record, the public name takes one page, and the API.md rows keep linking
 * there (`initializePool` and `terminatePool` — the arithmetic `arith-dispatch` records page
 * them; the same-named parallel `workerpool` records of a different pool add none).
 *
 * @param {object} inventory - The parsed inventory document.
 * @param {Map<string, Set<string>>} [publicApiNames] - The names `docs/api/API.md` lists per
 *   package, from {@link loadPublicApiNames}.
 * @param {Map<string, Set<string>>} [pagesByPair] - The name → pairs map of the committed
 *   pages, from {@link pagePairIndex}. The default reads the committed pages tree.
 * @param {Map<string, Map<string, string>>} [apiEntries] - The names `docs/api/API.md` lists
 *   with their row kind, from {@link loadPublicApiEntries}. Pass 3 reads the kind so an
 *   alias-classified compat record pages only when the index lists the name with a callable
 *   kind. The default reads the committed index document.
 * @param {Map<string, Set<string>>} [packageRootPagedNames] - The package-root names each
 *   wave pages, from {@link loadPackageRootPagedNames}.
 * @returns {object[]} The selected records, one per public function.
 */
export function selectedFunctions(
  inventory,
  publicApiNames = loadPublicApiNames(),
  pagesByPair = pagePairIndex(),
  apiEntries = loadPublicApiEntries(),
  packageRootPagedNames = loadPackageRootPagedNames()
) {
  const wanted = new Set(CATEGORIES);
  const publicApiOnly = new Set(PUBLIC_API_ONLY_CATEGORIES);
  const packageRootPaged = new Set(PACKAGE_ROOT_PAGED_CATEGORIES);
  // The public API index is the authority on what is public. One flat set of the listed
  // names (every package section) decides the create* exception below: a create* name the
  // index lists for ANY package is public API, whatever package declares it.
  const listedAnywhere = new Set();
  for (const names of publicApiNames.values()) {
    for (const name of names) listedAnywhere.add(name);
  }
  const entries = apiEntries;
  // The wave-7 listed-name gate: a record whose public listing sits under the functions
  // re-export (`@danielsimonjr/mathts-functions`) is public too, not only one its own
  // package section lists.
  const reexportAuthority = packageNpmName('functions');
  const isListed = (r) =>
    listedForPackage(packageNpmName(r.package), r.name, publicApiNames) === true ||
    publicApiNames.get(reexportAuthority)?.has(r.name) === true;
  const listedCallable = (r) => {
    if (!isListed(r)) return false;
    const kind =
      entries.get(packageNpmName(r.package))?.get(r.name) ??
      entries.get(reexportAuthority)?.get(r.name);
    return PAGED_KINDS.has(kind);
  };
  const pairOf = (r) => `${r.package}/${r.category}`;
  const isCreateFactoryExcluded = (r) =>
    /^create[A-Z]/.test(r.name) &&
    CREATE_FACTORY_EXCLUDED_CATEGORIES.has(pairOf(r)) &&
    !listedAnywhere.has(r.name);
  const resolved = inventory.records.map((r) => resolveUnresolvedRecord(r, publicApiNames));

  // Pass 1: the functions-export coverage of every earlier wave, unchanged. The wave-6
  // statistics pairs keep their listed-name gate (the wave-7 fix: the listing gate reads their
  // documented subpath sections — see {@link listedForPackage} — and the functions-export set
  // too, not the record's base package section alone); a pair that joins
  // PACKAGE_ROOT_PAGED_CATEGORIES later keeps the functions-export coverage its earlier
  // wave gave (the five unlisted `core/factory-substrate` pages are the case this keeps).
  // A functionsExport record of a package-root-paged pair keeps its own surface's
  // listing route: that surface is the functions package root, so its section may hold
  // the listing (the `clamp` / `sigmoid` / `weightedMean` family of descriptive-measures
  // pages is the precedent — the statistics runtime re-exports them to functions, and
  // only the functions section of API.md lists them).
  const selected = resolved.filter((r) => {
    if (r.classification !== 'function' || !wanted.has(pairOf(r))) return false;
    if (r.surfaces?.functionsExport !== true) return false;
    if (isCreateFactoryExcluded(r)) return false;
    if (publicApiOnly.has(pairOf(r)) && !isListed(r)) return false;
    return true;
  });
  const paged = new Set(selected.map((r) => r.name));

  // Pass 2: the package-root coverage of the pairs that page it. Each record must surface
  // the package root, must be listed by `docs/api/API.md` for its package (the package's own
  // section or one of its documented subpath sections — the `kernels` section holds the
  // listing of the `statistics` kernels lane) or by the functions-export set, must not be
  // an excluded create* factory, and must take a name no page carries yet. A name an
  // earlier wave paged (a functions-export record) is not taken a second time (compat's
  // re-exported `evaluate` is the case). Two wave-7 package-root records of DIFFERENT
  // packages may share a name — compat and core both page `create` — and each takes its own
  // page, which the public API index resolves through its package-scoped `<pkg>|<name>`
  // page keys. The pages root stays name-unique across every earlier-wave pair, which is
  // the invariant the public API index's plain-name fallback (the `buildPageIndexMap`
  // count of one) depends on: a second page for one of those names would silence that
  // fallback and un-link the rows falling back to it. The still-unlinked gate of
  // {@link pagePairIndex} also holds here: a package-root-only record whose name a pair of
  // the committed tree other than the record's own already pages is skipped — the name is
  // detailed elsewhere and a second page would duplicate it. The one documented
  // exception: the wave-7 sibling pairs of {@link PACKAGE_ROOT_PAGED_CATEGORIES} — a
  // same-named page of a wave-7 package-root pair describes that package's own root
  // surface, so it does not make the name detailed elsewhere (compat's `create` beside
  // core's). The public-API-only gate stays whole for the wave-6 statistics pairs, so a
  // pr-only record of one of them pages nothing here. A package key the names
  // file records pages only the names that file holds (wave 7 recorded exactly the
  // AssemblyScript package-root names the API index still left unlinked, so the
  // package-root re-exports the wave did not record — the camelCase typed functions the API
  // index already links through another package's page — page nothing).
  const pass2Owner = new Map(); // name → the package whose record took the page in pass 2
  for (const r of resolved) {
    if (r.classification !== 'function' || !packageRootPaged.has(pairOf(r))) continue;
    if (r.surfaces?.functionsExport !== true) {
      if (
        r.surfaces?.packageRoot === true &&
        wanted.has(pairOf(r)) &&
        isListed(r) &&
        !isCreateFactoryExcluded(r)
      ) {
        const allow = packageRootPagedNames.get(r.package);
        if (allow && !allow.has(r.name)) continue;
        const owner = pass2Owner.get(r.name);
        if (paged.has(r.name) && (owner === undefined || owner === r.package)) continue;
        const pagePairs = pagesByPair.get(r.name);
        // The still-unlinked gate, with the compat sibling exception: a compat record
        // keeps its page beside a same-named page of any other wave-7 package-root pair
        // (core's `create` beside compat's), while a record of the other pairs keeps the
        // strict gate main holds, so a name their committed tree already pages through
        // another package stays suppressed.
        const siblingException = COMPAT_PACKAGE_ROOT_PAGED_CATEGORIES.has(pairOf(r))
          ? packageRootPaged
          : null;
        if (
          pagePairs !== undefined &&
          [...pagePairs].some(
            (p) =>
              p !== pairOf(r) &&
              !(siblingException !== null && siblingException.has(p))
          )
        ) {
          continue;
        }
        paged.add(r.name);
        pass2Owner.set(r.name, r.package);
        selected.push(r);
      }
    }
  }

  // Pass 3: the wave-7 compat package-root pairs also accept an alias-classified record
  // whose `docs/api/API.md` row kind is `function` or `type-guard` (compat's `factory` is
  // the compat-named re-export of the factory helper `compatFactory`, classified `alias`
  // because its declared name differs from the export — the only alias surface a
  // package-root pair pages). The alias takes its own page beside a same-named page of
  // another package, which the public API index resolves through its package-scoped
  // `<pkg>|<name>` page keys; the still-unlinked gate of pass 2 holds here too, with the
  // same wave-7 sibling exception.
  for (const r of inventory.records) {
    if (r.classification === 'function' || !packageRootPaged.has(pairOf(r))) continue;
    if (r.surfaces?.functionsExport === true || r.surfaces?.packageRoot !== true) continue;
    if (!wanted.has(pairOf(r))) continue;
    if (!listedCallable(r) || isCreateFactoryExcluded(r)) continue;
    const pagePairs = pagesByPair.get(r.name);
    const aliasSiblingException = COMPAT_PACKAGE_ROOT_PAGED_CATEGORIES.has(pairOf(r))
      ? packageRootPaged
      : null;
    if (
      pagePairs !== undefined &&
      [...pagePairs].some(
        (p) =>
          p !== pairOf(r) &&
          !(aliasSiblingException !== null && aliasSiblingException.has(p))
      )
    ) {
      continue;
    }
    paged.add(r.name);
    selected.push(r);
  }
  return selected;
}

/**
 * Groups names into first-letter sub-folder buckets, each holding at most `maxFiles` names.
 *
 * Names are bucketed by their lower-cased first character, greedily packing consecutive
 * letters until the next letter would exceed the limit. A bucket whose first and last letter
 * are equal uses that single letter as its folder name; otherwise it uses `first-last`.
 * A single letter that alone holds more than `maxFiles` names (for example the 41
 * `r` names of `geometry/regions`) is chunked into consecutive runs capped at `maxFiles`,
 * named `r-1`, `r-2`, ... — a digit suffix can never collide with a `first-last` letter
 * range.
 *
 * @param {string[]} names - The function names to bucket.
 * @param {number} maxFiles - The maximum number of names one bucket may hold.
 * @returns {{dir: string, names: string[]}[]} The buckets, in alphabetical order.
 */
export function bucketFunctions(names, maxFiles) {
  const byLetter = new Map();
  for (const name of names) {
    const letter = name[0].toLowerCase();
    if (!byLetter.has(letter)) byLetter.set(letter, []);
    byLetter.get(letter).push(name);
  }
  const letters = [...byLetter.keys()].sort();
  const buckets = [];
  for (const letter of letters) {
    const group = byLetter.get(letter).slice().sort();
    if (group.length > maxFiles) {
      // One letter alone over the cap (41 `r` names in geometry/regions): chunk it into
      // runs capped at maxFiles. The digit suffix can never collide with a first-last
      // letter range.
      for (let i = 0; i < group.length; i += maxFiles) {
        buckets.push({
          dir: `${letter}-${i / maxFiles + 1}`,
          count: 0,
          chunked: true,
          names: group.slice(i, i + maxFiles),
        });
      }
      continue;
    }
    const current = buckets[buckets.length - 1];
    if (
      current === undefined ||
      current.count + group.length > maxFiles ||
      current.chunked === true
    ) {
      buckets.push({ first: letter, last: letter, count: 0, chunked: false, names: [] });
    }
    const bucket = buckets[buckets.length - 1];
    bucket.last = letter;
    bucket.count += group.length;
    bucket.names.push(...group);
  }
  return buckets.map((b) => ({
    dir: b.chunked === true ? b.dir : b.first === b.last ? b.first : `${b.first}-${b.last}`,
    names: b.names,
  }));
}

/**
 * Strips the `import("...").` qualification from a rendered type so a signature reads as
 * `(a: Complex): Complex` instead of `(a: import("@danielsimonjr/mathts-core").Complex): ...`.
 *
 * @param {string} text - A rendered type (or full signature) from the inventory.
 * @returns {string} The text with every `import("...").` prefix removed.
 */
export function simplifyType(text) {
  return text.replace(/import\([^)]*\)\./g, '');
}

/**
 * Renders one usage line per signature, prefixed with the function name.
 *
 * A Promise-returning signature is written as a declaration, `function name(...): Promise<T>;`:
 * the declaration form is read as a definition of the fence itself by the async-sample scanner
 * (tests/docs/async-samples.test.ts), which otherwise flags the usage fence of every
 * Promise-returning function as an unawaited call.
 *
 * @param {object} record - A selected function record.
 * @returns {string[]} Usage lines such as `sin(a: number): number` or
 *   `function runScalarSearch(problem: ScalarSearchRunProblem, options: ScalarSearchRunOptions): Promise<ScalarSearchResult>;`.
 */
export function usageLines(record) {
  const signatures = Array.isArray(record.signatures) ? record.signatures : [];
  return signatures.map((sig) => {
    const line = `${record.name}${simplifyType(sig)}`;
    // A Promise-returning signature is written as a declaration, `function name(...): Promise<T>`,
    // so the Usage fence does not read as an unawaited call (tests/docs/async-samples.test.ts).
    return /\):\s*Promise</.test(line) ? `function ${line};` : line;
  });
}

/**
 * Resolves the npm package name for a package directory by reading its manifest `name`.
 *
 * @param {string} pkg - A package directory name under the repository root.
 * @returns {string} The package name, or the directory name when the manifest is absent.
 */
export function packageNpmName(pkg) {
  const manifest = join(REPO, pkg, 'package.json');
  if (existsSync(manifest)) {
    try {
      const { name } = JSON.parse(readFileSync(manifest, 'utf8'));
      if (typeof name === 'string') return name;
    } catch {
      // Fall through to the directory name on a malformed manifest.
    }
  }
  return pkg;
}

/**
 * Renders the `Surfaces` line from a record's surface flags.
 *
 * The package-root surface is stated only when it is the record's only surface: the page
 * already names the package on its `**Package:**` line, so listing the package root beside
 * the other surfaces would restate it on every page of every package.
 *
 * @param {object} record - A selected function record.
 * @returns {string} A ` · `-joined list of the true surface names.
 */
export function surfacesLine(record) {
  const names = [];
  if (record.surfaces?.functionsExport) names.push('functions export');
  if (record.surfaces?.expressionScope) names.push('expression scope');
  if (record.surfaces?.compatAll) names.push('compat `create(all)`');
  if (names.length === 0 && record.surfaces?.packageRoot) names.push('package root');
  return names.length === 0 ? 'none' : names.join(' · ');
}

/**
 * Returns the alias records that point at the given function's DECLARATION: the same
 * `aliasOf` name and the same declaring file. A name alone is not enough — one function
 * name can name different declarations in different packages (matrix's `transpose` and the
 * arithmetic dispatch `transpose` are two functions), and a page must not claim the other
 * one's alias.
 *
 * @param {object} inventory - The parsed inventory document.
 * @param {object} record - A selected function record.
 * @returns {object[]} Alias entries that point at this declaration (usually empty).
 */
export function aliasesFor(inventory, record) {
  return (inventory.aliases ?? []).filter(
    (a) => a.aliasOf === record.name && a.sourceFile === record.sourceFile
  );
}

/**
 * Picks the generated "See Also" sibling names for a record: the other functions in the same
 * category that share the record's source file, capped at `limit`.
 *
 * @param {object} record - A selected function record.
 * @param {object[]} categoryFunctions - All selected records in the same category.
 * @param {number} limit - The maximum number of siblings to return.
 * @returns {string[]} Sibling function names, sorted, excluding the record itself.
 */
export function seeAlsoNames(record, categoryFunctions, limit = 8) {
  return categoryFunctions
    .filter((r) => r.name !== record.name && r.sourceFile === record.sourceFile)
    .map((r) => r.name)
    .sort()
    .slice(0, limit);
}

/**
 * Assigns a unique file stem to each name, disambiguating names that differ only by case.
 *
 * On a case-insensitive file system (Windows, macOS default) two names such as
 * `HadamardMatrix` and `hadamardMatrix` would otherwise write to the same path. Each group of
 * names that fold to the same lower-cased key is sorted, the first keeps its name, and each
 * later one gets a `-2`, `-3`, ... suffix. A `-` is never valid in a function name, so the
 * suffix can never collide with a real name.
 *
 * @param {string[]} names - The function names of one category.
 * @returns {Map<string, string>} A map from each name to its file stem (name, unless a
 *   case-collision appends a numeric suffix).
 */
export function fileStems(names) {
  const byFold = new Map();
  for (const name of names) {
    const fold = name.toLowerCase();
    if (!byFold.has(fold)) byFold.set(fold, []);
    byFold.get(fold).push(name);
  }
  const stems = new Map();
  for (const group of byFold.values()) {
    group.sort();
    group.forEach((name, index) => stems.set(name, index === 0 ? name : `${name}-${index + 1}`));
  }
  return stems;
}

/**
 * Computes the path of a page relative to the pages root, including its bucket sub-folder.
 *
 * @param {object} record - A selected function record.
 * @param {object} ctx - The context of the record's category, from {@link buildContext}.
 * @returns {string} The path such as `trigonometry/trig-dispatch/a/sin.md`.
 */
export function pagePath(record, ctx) {
  return join(
    record.package,
    record.category,
    ctx.nameToDir.get(record.name),
    `${ctx.stemBy.get(record.name)}.md`
  );
}

/**
 * Renders a relative markdown link from one page directory to another page's path.
 *
 * @param {string} fromDir - The directory (relative to the pages root) of the linking page.
 * @param {string} toPath - The target path (relative to the pages root).
 * @returns {string} A relative link such as `../t/tan.md`.
 */
export function relativeLink(fromDir, toPath) {
  return relative(fromDir, toPath).replace(/\\/g, '/');
}

/**
 * Renders the generated facts block for a record, between the BEGIN/END markers. The
 * See Also links list only functions of the same category: functions of other categories
 * are not pages of this category's index.
 *
 * @param {object} record - A selected function record.
 * @param {object} ctx - The context of the record's category, from {@link buildContext}.
 * @returns {string} The markdown block, excluding the surrounding markers.
 */
export function renderFactsBlock(record, ctx) {
  const npmName = packageNpmName(record.package);
  const sourceUrl = record.sourceFile ? `${SOURCE_BASE}/${record.sourceFile}` : SOURCE_BASE;
  const sourceLabel = record.sourceFile ?? '(unresolved)';
  const aliases = aliasesFor(ctx.inventory, record);

  const lines = [];
  lines.push(`**Package:** [\`${npmName}\`](${NPM_BASE}/${npmName})`);
  lines.push('');
  lines.push(`**Source:** [\`${sourceLabel}\`](${sourceUrl})`);
  lines.push('');
  lines.push(`**Surfaces:** ${surfacesLine(record)}`);
  lines.push('');
  lines.push('**Usage**');
  lines.push('');
  lines.push('```ts');
  lines.push(...usageLines(record));
  lines.push('```');
  if (aliases.length > 0) {
    lines.push('');
    lines.push(`**Aliases:** ${aliases.map((a) => `\`${a.name}\``).join(', ')}`);
  }
  const seeAlso = seeAlsoNames(record, ctx.functions);
  if (seeAlso.length > 0) {
    const fromDir = dirname(pagePath(record, ctx));
    const links = seeAlso.map((name) => {
      const target = pagePath(ctx.byName.get(name), ctx);
      return `[\`${name}\`](${relativeLink(fromDir, target)})`;
    });
    lines.push('');
    lines.push(`**See Also:** ${links.join(' · ')}`);
  }
  return lines.join('\n');
}

/**
 * Renders the category `index.md` content, listing every function grouped by bucket folder.
 *
 * @param {object} ctx - The context of one category, produced by {@link buildContext} for it.
 * @returns {string} The index markdown.
 */
export function renderIndex(ctx) {
  const overview = join(PAGES_ROOT, '..', 'functions.md');
  const overviewRel = relative(join(PAGES_ROOT, ctx.category), overview).replace(/\\/g, '/');
  const lines = [`# ${ctx.category.split('/').pop()}`, ''];
  lines.push('Generated index of every function in this category. See');
  lines.push(`[Function Reference](${overviewRel}) for the overview.`);
  lines.push('');
  for (const bucket of ctx.buckets) {
    lines.push(`## ${bucket.dir}`);
    lines.push('');
    for (const name of bucket.names) {
      const target = `${bucket.dir}/${ctx.stemBy.get(name)}.md`;
      lines.push(`- [\`${name}\`](${target})`);
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd() + '\n';
}

/**
 * Builds the shared context that drives both generation and checking: one independent
 * context per covered category. Every category gets its own buckets (so a large category
 * splits by first letter without counting the other categories' names) and its own
 * See-Also set (a page never cites a function from another category).
 *
 * @param {object} inventory - The parsed inventory document.
 * @returns {object} The context: the selected function records, the `package/category`
 *   labels, and one per-category context `{ category, functions, buckets, nameToDir,
 *   byName }`.
 */
export function buildContext(inventory) {
  const functions = selectedFunctions(inventory);
  const categories = [...new Set(functions.map((r) => `${r.package}/${r.category}`))];
  const categoryContexts = new Map();
  for (const category of categories) {
    const categoryFunctions = functions.filter((r) => `${r.package}/${r.category}` === category);
    const buckets = bucketFunctions(
      categoryFunctions.map((r) => r.name),
      MAX_DIRECT_FILES
    );
    const nameToDir = new Map();
    for (const bucket of buckets) {
      for (const name of bucket.names) nameToDir.set(name, bucket.dir);
    }
    const byName = new Map(categoryFunctions.map((r) => [r.name, r]));
    const stemBy = fileStems(categoryFunctions.map((r) => r.name));
    categoryContexts.set(category, {
      inventory,
      category,
      functions: categoryFunctions,
      buckets,
      nameToDir,
      byName,
      stemBy,
    });
  }
  return { inventory, functions, categories, contexts: categoryContexts };
}

/**
 * Format generated Markdown with the repository's Prettier configuration, so a
 * regeneration leaves every page exactly as lint-staged's `prettier --write` does.
 *
 * @param {string} content - Markdown text.
 * @param {string} path - Absolute path of the file, used to resolve the config.
 * @returns {Promise<string>} The formatted Markdown.
 */
async function formatMarkdown(content, path) {
  const prettier = await import('prettier');
  const config = (await prettier.resolveConfig(path)) ?? {};
  return prettier.format(content, { ...config, filepath: path });
}

/**
 * Collects the hand-written prose of every existing page under `root`, keyed by
 * `package/category/name`. The prose of a page is the text before {@link BEGIN} and
 * after {@link END}; the text between the markers is ignored. A page without both
 * markers, or without a leading `# <name>` heading, contributes no entry.
 *
 * @param {string} [root=PAGES_ROOT] - Directory to walk for pages.
 * @returns {Map<string, {relPath: string, head: string, tail: string, consumed?: boolean}>}
 *   Prose entries keyed by `package/category/name`.
 */
export function collectProse(root = PAGES_ROOT) {
  const prose = new Map();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== INDEX_NAME) {
        const text = readFileSync(abs, 'utf8');
        const start = text.indexOf(BEGIN);
        const end = text.indexOf(END);
        if (start === -1 || end === -1) continue;
        const heading = text.slice(0, start).match(/^# (.+)$/m);
        if (!heading) continue;
        const rel = relative(root, abs).replace(/\\/g, '/');
        const [pkg, cat] = rel.split('/');
        prose.set(`${pkg}/${cat}/${heading[1]}`, {
          relPath: rel,
          head: text.slice(0, start),
          tail: text.slice(end + END.length),
        });
      }
    }
  };
  if (existsSync(root)) walk(root);
  return prose;
}

/**
 * Splits a page's text into its key (`<npm package>#<name>`) and its hand-written prose
 * (the text after the {@link END} marker line, empty when the page carries no prose).
 * A page without markers has no key: only a generated block identifies the function.
 *
 * @param {string} text - A page file's full text.
 * @returns {{key: string | null, prose: string}} The key and the hand-written prose.
 */
export function parsePageProse(text) {
  const endI = text.indexOf(END);
  if (endI === -1) return { key: null, prose: '' };
  const endL = text.indexOf('\n', endI);
  const marker = endL === -1 ? text.length : endL + 1;
  const prose = text.slice(marker);
  const h1 = text.match(/^# (.+)$/m)?.[1]?.trim();
  const pkg = text.match(/\*\*Package:\*\* \[`([^`]+)`\]\(/)?.[1];
  if (!h1 || !pkg) return { key: null, prose: '' };
  return { key: `${pkg}#${h1}`, prose };
}

/**
 * Indexes every page under `root` by its {@link parsePageProse} key, for the prose-carry
 * path of {@link writePage}.
 *
 * @param {string} root - Absolute pages root to index.
 * @returns {Map<string, {path: string, prose: string}>} Key to page file and prose.
 */
export function buildProseCarryIndex(root) {
  const index = new Map();
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== INDEX_NAME) {
        const { key, prose } = parsePageProse(readFileSync(abs, 'utf8'));
        if (key) index.set(key, { path: abs, prose });
      }
    }
  };
  if (existsSync(root)) walk(root);
  return index;
}

/**
 * Deletes the old location of every page whose prose carried to a new path: that stale
 * path is an orphan now, and `--check` would flag it. A consumed entry whose path is still
 * expected is never deleted.
 *
 * @param {Map<string, {relPath: string, consumed?: boolean}>} prose - The map {@link collectProse} built.
 * @param {object} ctx - The context of {@link buildContext}, for the expected page paths.
 * @param {string} [root=PAGES_ROOT] - Directory the pages live under.
 */
export function pruneMovedPages(prose, ctx, root = PAGES_ROOT) {
  const expected = new Set(
    ctx.categories.flatMap((category) =>
      ctx.contexts
        .get(category)
        .functions.map((record) => pagePath(record, ctx.contexts.get(category)).replace(/\\/g, '/'))
    )
  );
  for (const entry of prose.values()) {
    if (entry.consumed && !expected.has(entry.relPath)) {
      rmSync(join(root, entry.relPath), { force: true });
    }
  }
}

/** The carry index of the repository's pages root, built on first use. */
let repositoryCarryIndex = null;

/** Drops the cached {@link repositoryCarryIndex}, for tests after a tree changed. */
export function resetProseCarryIndex() {
  repositoryCarryIndex = null;
}

/**
 * Reads the hand-written prose a record's page can carry from a stale page of the same
 * function elsewhere under the generated pages root, and the path of that stale page.
 *
 * @param {object} record - A selected function record.
 * @param {Map<string, {path: string, prose: string}> | null} index - A pre-built carry
 *   index, or `null` to use (and cache) the generated-root index.
 * @returns {{path: string | null, prose: string | null}} The source and its prose.
 */
export function proseCarry(record, index) {
  const key = `${packageNpmName(record.package)}#${record.name}`;
  const hit = (index ?? (repositoryCarryIndex ??= buildProseCarryIndex(PAGES_ROOT)))?.get(key);
  return hit ? { path: hit.path, prose: hit.prose } : { path: null, prose: null };
}

/**
 * Writes (or rewrites) the generated block inside a page, preserving hand-written prose.
 *
 * When the page does not exist yet but a stale page of the same function does (a bucket
 * split or rename moved the function's page between letter folders), the hand-written
 * prose moves with the function: the new page carries that prose and the stale page is
 * removed, so a regeneration never drops hand-written writing on a page move.
 *
 * @param {object} record - A selected function record.
 * @param {object} ctx - The context of the record's category, from {@link buildContext}.
 * @param {string} [root] - Pages root to write into (default: the repository's).
 * @param {Map<string, {path: string, prose: string}>} [index] - Pre-built carry index.
 * @returns {Promise<{carriedFrom: string | null}>} The carried page's old path, if any.
 */
export async function writePage(record, ctx, { root = PAGES_ROOT, index = null } = {}) {
  const path = join(root, pagePath(record, ctx));
  const block = renderFactsBlock(record, ctx);
  // Prettier puts a blank line after an HTML comment, so the block opens with one;
  // otherwise lint-staged's prettier and this generator would rewrite each other.
  const body = `${BEGIN}\n\n${block}\n${END}`;
  let content;
  let carriedFrom = null;
  if (existsSync(path)) {
    const current = readFileSync(path, 'utf8');
    const start = current.indexOf(BEGIN);
    const end = current.indexOf(END);
    if (start === -1 || end === -1) {
      // A page without markers is treated as hand-written-only; place the block at the top.
      content = `# ${record.name}\n\n${body}\n\n${current.trim()}\n`;
    } else {
      content = current.slice(0, start) + body + current.slice(end + END.length);
    }
  } else {
    // A missing page can still have hand-written prose: a stale page of the same
    // function elsewhere under the pages root holds it, and the move carries it.
    const carry = proseCarry(
      record,
      index ?? (root === PAGES_ROOT ? null : buildProseCarryIndex(root))
    );
    if (carry.prose) {
      content = `# ${record.name}\n\n${body}\n${carry.prose}`;
      carriedFrom = carry.path;
    } else {
      content = `# ${record.name}\n\n${body}\n`;
    }
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, await formatMarkdown(content, path));
  if (carriedFrom !== null) rmSync(carriedFrom, { force: true });
  return { carriedFrom };
}

/**
 * Reads the generated block currently present in a page, or `null` when it is absent.
 *
 * @param {string} path - Absolute path to a page.
 * @returns {string | null} The block text between the markers, without them.
 */
export function readGeneratedBlock(path) {
  const current = readFileSync(path, 'utf8');
  const start = current.indexOf(BEGIN);
  const end = current.indexOf(END);
  if (start === -1 || end === -1) return null;
  return current
    .slice(start + BEGIN.length, end)
    .replace(/^\n+/, '')
    .replace(/\n+$/, '');
}

/**
 * Lists every page file under the pages root, mapped to its path relative to that root.
 *
 * @returns {string[]} Relative page paths, excluding `index.md` files.
 */
export function listPages() {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== INDEX_NAME) {
        out.push(relative(PAGES_ROOT, abs).replace(/\\/g, '/'));
      }
    }
  };
  if (existsSync(PAGES_ROOT)) walk(PAGES_ROOT);
  return out;
}

/**
 * Runs generation: rewrites every page's generated block and every category index. A page
 * a bucket change moves keeps its prose at its new path: {@link writePage} carries the
 * prose and removes the page's stale location when it writes the new one.
 */
async function generate() {
  const ctx = buildContext(loadInventory());
  for (const category of ctx.categories) {
    const catCtx = ctx.contexts.get(category);
    for (const record of catCtx.functions) await writePage(record, catCtx);
    const dir = join(PAGES_ROOT, category);
    mkdirSync(dir, { recursive: true });
    const indexPath = join(dir, INDEX_NAME);
    writeFileSync(indexPath, await formatMarkdown(renderIndex(catCtx), indexPath));
  }
}

/**
 * Renders the facts block a page must hold, exactly as {@link writePage} writes it:
 * the raw render run through the same Prettier pass, so a usage line Prettier wraps
 * compares byte-equal against the committed page. Comparison stays strict.
 *
 * @param {string} path - Absolute path of the page, used to resolve the Prettier config.
 * @param {object} record - A selected function record.
 * @param {object} ctx - The context of the record's category, from {@link buildContext}.
 * @returns {Promise<string>} The formatted facts block, without its markers.
 */
async function renderedPageBlock(path, record, ctx) {
  const body = `${BEGIN}\n\n${renderFactsBlock(record, ctx)}\n${END}`;
  const formatted = await formatMarkdown(body, path);
  const start = formatted.indexOf(BEGIN);
  const end = formatted.indexOf(END);
  return formatted
    .slice(start + BEGIN.length, end)
    .replace(/^\n+/, '')
    .replace(/\n+$/, '');
}

/**
 * Runs the check: fails when a generated block is stale, an expected page is missing, or a
 * page exists for a name that is no longer a covered function.
 *
 * @returns {Promise<string[]>} The list of stale/missing/orphan problems (empty means clean).
 */
export async function checkPages() {
  const ctx = buildContext(loadInventory());
  const problems = [];
  const expected = new Map();
  for (const category of ctx.categories) {
    const catCtx = ctx.contexts.get(category);
    for (const record of catCtx.functions) {
      const rel = pagePath(record, catCtx).replace(/\\/g, '/');
      expected.set(rel, record);
      const abs = join(PAGES_ROOT, rel);
      if (!existsSync(abs)) {
        problems.push(`missing page: ${rel}`);
        continue;
      }
      const current = readGeneratedBlock(abs);
      const want = await renderedPageBlock(abs, record, catCtx);
      if (current !== want) problems.push(`stale block: ${rel}`);
    }
  }
  for (const rel of listPages()) {
    if (!expected.has(rel)) problems.push(`orphan page: ${rel}`);
  }
  return problems;
}

/** Parses the process arguments for a `--check` flag. */
function isCheckMode(argv) {
  return argv.includes('--check');
}

// Command entry point.
if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  if (isCheckMode(process.argv.slice(2))) {
    const problems = await checkPages();
    if (problems.length > 0) {
      process.stderr.write(problems.join('\n') + '\n');
      process.exit(1);
    }
    process.stdout.write('function pages up to date\n');
  } else {
    await generate();
    process.stdout.write('function pages generated\n');
  }
}
