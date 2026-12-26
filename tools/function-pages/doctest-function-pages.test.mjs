/**
 * Doc-test for the per-function reference pages.
 *
 * Runs every `ts` fenced example under `docs/reference/functions/` against the built
 * packages and checks each `// =>` expected value. Float comparisons use a tolerance of
 * {@link TOL} (1e-12) so `sin(Math.PI) === 1.22e-16` still counts as `0`.
 *
 * An example block is a sequence of single-line statements. A line ending in
 * `// => <value>` checks the value of the expression before the semicolon; any other line
 * is a setup statement (for example `const p = cart2sph(1, 2, 3);`).
 *
 * Run with `node --test tools/function-pages/doctest-function-pages.test.mjs` after
 * `bun run build`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_REF, DEFAULT_REPO_FILE, repositoryUrl } from '../site-config.mjs';

import * as trig from '@danielsimonjr/mathts-trigonometry';
import * as trigInternal from '@danielsimonjr/mathts-trigonometry/internal';
import * as geo from '@danielsimonjr/mathts-geometry';
import * as geoInternal from '@danielsimonjr/mathts-geometry/internal';
import * as knots from '@danielsimonjr/mathts-knots';
import * as lie from '@danielsimonjr/mathts-lie';
import * as fusion from '@danielsimonjr/mathts-fusion';
import * as topology from '@danielsimonjr/mathts-topology';
import * as algebra from '@danielsimonjr/mathts-algebra';
import * as arithmetic from '@danielsimonjr/mathts-arithmetic';
import * as autograd from '@danielsimonjr/mathts-autograd';
import { Tensor } from '@danielsimonjr/mathts-tensor';
import * as functions from '@danielsimonjr/mathts-functions';
import * as core from '@danielsimonjr/mathts-core';
import * as coreInternal from '@danielsimonjr/mathts-core/internal';
import * as coreFactorySubstrate from '@danielsimonjr/mathts-core/factory-substrate';
import * as coreSpecial from '@danielsimonjr/mathts-core/special';
import * as statistics from '@danielsimonjr/mathts-statistics';
import * as mx from '@danielsimonjr/mathts-matrix';
import * as typedFunction from '@danielsimonjr/mathts-typed-function';
import * as expr from '@danielsimonjr/mathts-expression';
import * as parallel from '@danielsimonjr/mathts-parallel';
import {
  assertArrayData,
  canUseSharedMemory,
  canUseWasm,
  chunkPairTyped,
  chunkTyped,
  createSharedBuffer,
  createSharedFloat64Array,
  forEachMultiIndex,
  getCapabilities,
  getPoolStats,
  getWasmFeatures,
  initWorkerWasm,
  isSharedBuffer,
  isWorkerWasmAvailable,
  matmulSequential,
  resolveDefaultWorkerScript,
  tensordotRange,
  toArrayData,
  toFloat64Data,
  toInt32Data,
  transferArrayBuffer,
  transferFloat64,
  transferTypedArray,
  viteDepsWorkerFallback,
} from '@danielsimonjr/mathts-parallel';
import * as plot from '@danielsimonjr/mathts-plot';
import * as gpu from '@danielsimonjr/mathts-gpu';
import * as workbook from '@danielsimonjr/mathts-workbook';
import { BigNumber, Complex, Fraction, mathTyped as typed } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as wasm from '@danielsimonjr/mathts-wasm';

import { loadInventory, selectedFunctions } from './generate-function-pages.mjs';

/** The directory that holds this test file. */
const HERE = dirname(fileURLToPath(import.meta.url));
/** Repository root (two levels above this test file). */
const REPO = resolve(HERE, '..', '..');
/** Root under which every per-function page lives. */
const PAGES_ROOT = join(REPO, 'docs', 'reference', 'functions');

/** Absolute tolerance for float comparisons. */
const TOL = 1e-12;

/** The category index file name, skipped by page discovery. */
const INDEX_NAME = 'index.md';

/** The generated-block markers; usage signatures between them are not runnable examples. */
const BEGIN = '<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->';
const END = '<!-- END GENERATED -->';

/**
 * Names available to every example block: the trigonometry (root and the `create*`
 * trig factories of `/internal`), geometry, arithmetic, functions, gpu, autograd, matrix,
 * parallel, expression and plot exports, the core exports (root, `/internal`,
 * `/factory-substrate` and `/special`), the statistics root exports, the core numeric types (`Complex`, `BigNumber`,
 * `Fraction`, `DenseMatrix`, `SparseMatrix`, `Tensor`) and `typed` (the shared
 * typed-function instance), plus the package exports the package-root paged set binds (gpu
 * for `gpu/(root)`, autograd for `autograd/(root)`, parallel for its four wave-7 pairs,
 * and the statistics root for `statistics/(root)`). When the root core surface and a core
 * subpath export the same name, the root surface wins: every core-category example is
 * written against it. The WASM module name space spreads in
 * first — the assembly package-root kernels of the wave-7 `assembly/*` pages — so the
 * later package spreads keep overriding every name a JS-side package also exports, and an
 * assembly page that documents such a name (the `erfi`, `powerSpectrum` and
 * `tensorTranspose` kernels) calls it as `wasm.<name>`. `wasm` stays in the scope as its
 * own key for exactly that. The scope holds no `Math`/`Number` binding; `Math`, `Number`
 * and the non-finite literals stay usable: `NaN`/`Infinity` resolve to the
 * WebAssembly globals of the wasm entry, whose numeric value every example already reads
 * as the non-finite primitive. The body runs inside a `with` scope, so a local
 * `const`/`let` in an
 * example shadows a same-named export instead of colliding with it.
 */
/** `laplacianMatrix` is exported from geometry's internal entry only. */
const trigFactories = Object.fromEntries(
  Object.entries(trigInternal).filter(([name]) => name.startsWith('create'))
);

/**
 * The wave-7 worker-pool surface of `@danielsimonjr/mathts-parallel`, read as one object
 * instead of spread into the scope: the base namespace also exports `bitAnd`, `bitOr`,
 * `shouldParallelize` and friends, and a full spread would shadow the same-named functions
 * the earlier-wave pages document.
 *
 * Only the names of the `parallel/workerpool` reference pages enter the scope; each example
 * calls a function of this object by its own name.
 */
const parallelWorker = {
  assertArrayData,
  canUseSharedMemory,
  canUseWasm,
  chunkPairTyped,
  chunkTyped,
  createSharedBuffer,
  createSharedFloat64Array,
  forEachMultiIndex,
  getCapabilities,
  getPoolStats,
  getWasmFeatures,
  initWorkerWasm,
  isSharedBuffer,
  isWorkerWasmAvailable,
  matmulSequential,
  resolveDefaultWorkerScript,
  tensordotRange,
  toArrayData,
  toFloat64Data,
  toInt32Data,
  transferArrayBuffer,
  transferFloat64,
  transferTypedArray,
  viteDepsWorkerFallback,
};

const scope = {
  // Spread first: the later package spreads keep overriding every JS-side name, and the
  // `wasm` key below keeps the name space addressable directly for the assembly pages.
  ...wasm,
  // The autograd namespace object first, so a page example can write
  // `const { derivative } = autograd;` and disambiguate the functions-package
  // `derivative`/`jacobian` from its same-named autograd exports. The non-colliding
  // autograd exports spread as bare names; `derivative` and `jacobian` are NOT spread,
  // so the functions-package exports those two names resolve as before.
  autograd,
  // The parallel surface joins first: the ten names it shares with the arithmetic
  // pool-lifecycle and the typed bitwise dispatch (bitAnd, bitNot, bitOr, bitXor,
  // leftShift, rightArithShift, rightLogShift, shouldParallelize, initializePool,
  // terminatePool) keep the earlier binding, and examples are written against it.
  ...parallel,
  ...coreInternal,
  ...coreFactorySubstrate,
  ...coreSpecial,
  ...core,
  ...expr,
  ...functions,
  ...trig,
  ...geo,
  ...statistics,
  ...trigFactories,
  ...arithmetic,
  ...geoInternal,
  ...gpu,
  ...mx,
  ...plot,
  ...expr,
  ...functions,
  // Wave 7: the autograd exports with no scope-name collision spread as bare names.
  // `derivative` and `jacobian` stay bound to the functions package (see above);
  // their autograd pages disambiguate through the `autograd` namespace object.
  ...Object.fromEntries(
    Object.entries(autograd).filter(([name]) => name !== 'derivative' && name !== 'jacobian')
  ),
  ...parallelWorker,
  DenseMatrix,
  SparseMatrix,
  BigNumber,
  Complex,
  Fraction,
  Tensor,
  typed,
  // The two package namespaces as objects: a page whose name another package exports
  // under the same spelling (the `compile` / `parse` pair of expression and functions)
  // qualifies through it, because a bare name in an example fence reads the last spread.
  expr,
  wasm, // own key: the assembly pages call wasm.<name> for names a JS package exports too
};
// Wave 7: the @danielsimonjr/mathts-typed-function pages need their package's exports in the
// scope. A name the earlier surfaces already bind keeps that binding (`typed` stays the
// core `mathTyped` instance; its call semantics are the vendored typed-function's, so the
// examples read the same), and a name no earlier surface binds takes the package's export.
for (const [name, value] of Object.entries(typedFunction)) {
  if (scope[name] === undefined) scope[name] = value;
}

/**
 * The workbook page scope: the base scope extended with the workbook package's exports.
 * The workbook functions sit on the package-root surface only, so the base scope has none
 * of them — except `addCell`, which the functions/pde page documents the functions
 * declaration of. A workbook page resolves each name through {@link workbookScope}, so its
 * examples run the workbook declaration; a page of any other package keeps the base scope,
 * so the functions/pde `addCell` example keeps running the functions declaration.
 */
const workbookScope = {
  ...scope,
  ...workbook,
};

/** Page-relative paths under the workbook package resolve their names through the workbook scope. */
const WORKBOOK_PAGE_PREFIX = 'workbook/';

/** A scope for the pages whose path is under a package: base scope plus the workbook exports. */
function pageScopeFor(rel) {
  return rel.startsWith(WORKBOOK_PAGE_PREFIX) ? workbookScope : scope;
}

/**
 * Per-package exports for the page-scoped example runner: the first path segment of a page
 * names its declaring package, and that package's root exports win over the base scope, so
 * two packages that export the same name (geometry's shape `area`, the control `step` and
 * the plot `step`; the statistics `histogram` and the plot `histogram`) each keep working
 * examples. Algebra adds its own package-only exports, and plot overrides names that
 * other packages export in the base scope.
 */
const packageSurfaces = {
  arithmetic,
  core,
  expression: expr,
  trigonometry: trig,
  packages: typedFunction,
  algebra,
  plot,
  knots: { ...algebra, ...knots },
  lie: { ...algebra, ...lie },
  fusion: { ...algebra, ...fusion },
  topology: { ...algebra, ...topology },
};

/**
 * The example scope of one page: the page's base scope (the workbook scope for a workbook
 * page, the base scope otherwise) with the page's own package root exports on top. Pages
 * outside a package directory run against their base scope.
 *
 * @param {string} rel - The page path relative to the pages root.
 * @returns {object} The scope object for that page.
 */
function scopeFor(rel) {
  const base = pageScopeFor(rel);
  const extra = packageSurfaces[rel.split('/')[0]];
  return extra ? { ...base, ...extra } : base;
}

/**
 * Recursively lists every page `.md` file under a directory, skipping index files.
 *
 * @param {string} dir - Directory to walk.
 * @returns {string[]} Absolute paths of page files.
 */
function discoverPages(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...discoverPages(abs));
    else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== INDEX_NAME) {
      out.push(abs);
    }
  }
  return out;
}

/**
 * Extracts every `ts` fenced code block from a markdown document.
 *
 * @param {string} md - Markdown source.
 * @returns {string[]} The code of each ```ts block.
 */
function extractTsBlocks(md) {
  const start = md.indexOf(BEGIN);
  const end = start === -1 ? -1 : md.indexOf(END, start + BEGIN.length);
  // Strip the generated facts block (usage signatures are not runnable) before scanning.
  const prose = start === -1 || end === -1 ? md : md.slice(0, start) + md.slice(end + END.length);
  const blocks = [];
  const re = /```ts\n([\s\S]*?)```/g;
  let match;
  while ((match = re.exec(prose)) !== null) blocks.push(match[1]);
  return blocks;
}

/**
 * Parses an expected `// =>` literal into a value. Supports numbers, `NaN`, `Infinity`,
 * `-Infinity`, `-0`, strings, booleans, arrays and plain object literals.
 *
 * @param {string} literal - The text after `// =>`.
 * @returns {*} The parsed value.
 */
function parseExpected(literal) {
  return new Function(`return (${literal});`)();
}

/**
 * Compares two values with a relative float tolerance of {@link TOL}.
 *
 * @param {*} a - The actual value produced by an example.
 * @param {*} b - The expected value parsed from the `// =>` literal.
 * @returns {boolean} True when the values agree within tolerance.
 */
function approxEqual(a, b) {
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
    if (a === b) return true;
    if (a === 0 && b === 0) return true;
    const scale = Math.max(1, Math.abs(a), Math.abs(b));
    return Math.abs(a - b) <= TOL * scale;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!approxEqual(a[i], b[i])) return false;
    return true;
  }
  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) {
    const A = Array.from(a);
    const B = Array.from(b);
    if (A.length !== B.length) return false;
    for (let i = 0; i < A.length; i++) if (!approxEqual(A[i], B[i])) return false;
    return true;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a).sort();
    const kb = Object.keys(b).sort();
    if (ka.join() !== kb.join()) return false;
    for (const k of ka) if (!approxEqual(a[k], b[k])) return false;
    return true;
  }
  return a === b;
}

/**
 * Renders a value for a failure message, unwrapping `Complex` into `Complex(re, im)`.
 *
 * @param {*} value - Any value.
 * @returns {string} A compact representation.
 */
function format(value) {
  if (value && typeof value === 'object' && value.type === 'Complex') {
    return `Complex(${value.re}, ${value.im})`;
  }
  if (typeof value === 'number') return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * Counts the bracket depth of `text` outside string literals, so a statement that Prettier
 * wrapped across several lines can be joined back. Tracks single, double and template
 * quotes; escapes and `//` line comments inside code are left alone.
 *
 * @param {string} text - The accumulated statement text.
 * @returns {number} Net depth (0 when the braces, brackets and parentheses are balanced).
 */
function bracketDepth(text) {
  let depth = 0;
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote !== null) {
      if (ch === '\\') i++;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
    } else if (ch === '(' || ch === '[' || ch === '{') {
      depth++;
    } else if (ch === ')' || ch === ']' || ch === '}') {
      depth--;
    }
  }
  return depth;
}

/**
 * A line that Prettier broke after an operator. The statement continues on the next line,
 * even though the bracket depth is already zero.
 */
const INCOMPLETE_END = /(?:===|!==|==|!=|=>|<=|>=|&&|\|\||\?\?|[-+*/%<>=?:,])$/;

/**
 * Returns true when a line ends with an operator that continues on the next line.
 *
 * @param {string} text - The accumulated statement text.
 * @returns {boolean} True when the next line belongs to this statement.
 */
function endsIncomplete(text) {
  return INCOMPLETE_END.test(text.trim());
}

/**
 * Runs one example block, recording every `// =>` mismatch into `failures`.
 *
 * An example line is a single-line statement. A statement that Prettier wrapped across
 * several lines is joined back: lines accumulate while the bracket depth of the pending
 * text is non-zero or the line ends with a continuing operator, and the complete
 * statement is then parsed as before.
 *
 * @param {string} block - The example block code.
 * @param {string} label - The page path for error messages.
 * @param {string[]} failures - Accumulated failure strings.
 */
export async function runBlock(block, label, failures, pageScope = scope) {
  // Prettier wraps a method chain with the `.` on the next line. Join that continuation to
  // the statement before it, as with a bracket-wrapped call.
  const lines = [];
  for (const line of block.split('\n')) {
    const previous = lines[lines.length - 1];
    if (/^\s*\./.test(line) && previous !== undefined && !previous.includes('// =>')) {
      lines[lines.length - 1] = `${previous}\n${line}`;
    } else {
      lines.push(line);
    }
  }
  const body = [];
  let pending = null;
  let startLine = 0;
  lines.forEach((line, index) => {
    const text = pending === null ? line : `${pending}\n${line}`;
    if (bracketDepth(text) > 0 || endsIncomplete(text)) {
      if (pending === null) startLine = index + 1;
      pending = text;
      return;
    }
    pending = null;
    const lineNo = startLine || index + 1;
    startLine = 0;
    if (text.trim() === '') return;

    const check = /^([\s\S]*);\s*\/\/\s*=>\s*(.*)$/.exec(text);
    if (check) {
      const expr = check[1];
      const expected = JSON.stringify(check[2]);
      body.push(`__check((${expr}), ${expected}, ${JSON.stringify(`${label}:${lineNo}`)});`);
    } else {
      body.push(text);
    }
  });
  if (pending !== null) {
    throw new SyntaxError(`${label}: example statement starting at line ${startLine} is left open`);
  }

  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
  const runner = new AsyncFunction('__scope', '__check', `with (__scope) {\n${body.join('\n')}\n}`);
  let checks = 0;
  await runner(pageScope, (actual, expectedLiteral, loc) => {
    checks++;
    const expected = parseExpected(expectedLiteral);
    if (!approxEqual(actual, expected)) {
      failures.push(`${loc}: ${format(actual)} !== ${format(expected)}`);
    }
  });
  const expectedChecks = block.match(/\/\/\s*=>/g)?.length ?? 0;
  if (checks === 0) failures.push(`${label}: no // => assertion ran in this example`);
  else if (checks !== expectedChecks)
    failures.push(`${label}: ran ${checks} of ${expectedChecks} // => assertions`);
}

async function runPageBlock(block, rel, failures) {
  const pageScope = scopeFor(rel);
  if (!rel.startsWith('plot/') || !rel.endsWith('/update.md') || 'DOMParser' in globalThis) {
    return runBlock(block, rel, failures, pageScope);
  }
  // Borrow plot's DOM test dependency only for the SVG mounting example.
  const requirePlot = createRequire(new URL('../../plot/package.json', import.meta.url));
  globalThis.DOMParser = requirePlot('@xmldom/xmldom').DOMParser;
  try {
    await runBlock(block, rel, failures, pageScope);
  } finally {
    delete globalThis.DOMParser;
  }
}

test('every function-page example matches its // => value', async () => {
  const pages = discoverPages(PAGES_ROOT);
  assert.ok(pages.length > 0, 'no function pages found under docs/reference/functions');

  const failures = [];
  // These examples deliberately shut down the shared pool. Run them last so
  // subsequent dispatch examples still see a fresh, lazily initialized pool.
  const lifecycle = [];
  for (const page of pages) {
    const md = readFileSync(page, 'utf8');
    const rel = relative(PAGES_ROOT, page).replace(/\\/g, '/');
    const blocks = extractTsBlocks(md);
    assert.ok(blocks.length > 0, `${rel}: expected a runnable example`);
    if (/\):\s*Promise</.test(md.split(END, 1)[0])) {
      const name = md.split('\n', 1)[0].slice(2).trim();
      const call = new RegExp(`\\bawait\\s+${name}\\s*\\(`);
      assert.ok(
        blocks.some((block) => call.test(block.replace(/\/\/.*$/gm, ''))),
        `${rel}: expected a runnable example awaiting ${name}`
      );
    }
    for (const block of blocks) {
      if (/await terminate(?:Statistics|Signal|ParallelMatrix|Pool)\(/.test(block)) {
        lifecycle.push({ block, rel });
      } else {
        await runPageBlock(block, rel, failures);
      }
    }
  }
  for (const { block, rel } of lifecycle) {
    await runBlock(block, rel, failures, scopeFor(rel));
  }

  assert.deepEqual(failures, [], `${failures.length} doc-test failure(s)`);
});

test('every documented function name resolves in the doc-test scope', () => {
  for (const { name, package: pkg } of selectedFunctions(loadInventory())) {
    const pageScope = scopeFor(`${pkg}/category/name.md`);
    assert.ok(
      pageScope[name] !== undefined,
      `${name} is documented but missing from the doc-test scope`
    );
  }
});

test('core examples distinguish the base dispatcher from the MathTS instance', () => {
  const local = scopeFor('core/typed-function/c-t/typed.md');
  assert.strictEqual(local.typed, core.typed);
  assert.notStrictEqual(local.typed, local.mathTyped);
});

test('a workbook page and a functions page resolve addCell to different declarations', () => {
  assert.notStrictEqual(workbookScope.addCell, scope.addCell);
  assert.strictEqual(workbookScope.addCell, workbook.addCell);
  assert.strictEqual(scope.addCell, functions.addCell);
});

/**
 * Lists a directory once and caches the exact-case entry names (no case folding), so a
 * target whose basename differs only in case from the real file is detected even on a
 * case-insensitive file system.
 *
 * @param {string} dir - Directory to list (absolute or resolved path).
 * @returns {Set<string>} Exact-case entry names of that single directory.
 */
const exactCaseEntries = new Map();
function entriesExactCase(dir) {
  let names = exactCaseEntries.get(dir);
  if (names === undefined) {
    names = new Set(readdirSync(dir));
    exactCaseEntries.set(dir, names);
  }
  return names;
}

/**
 * Resolves a relative link target against a page directory without case folding.
 *
 * Every path segment — not just the basename — is matched against the exact-case listing
 * of the directory it occurs in, so a link that only `existsSync` would accept (Windows
 * resolves `meijerG.md` to `MeijerG.md`) fails. A missing entry at any level fails too,
 * which `existsSync` also caught.
 *
 * @param {string} pageDir - Absolute directory of the page holding the link.
 * @param {string} linkText - The link target as written (undecoded is fine; callers
 *   decode first).
 * @returns {boolean} True when every segment exists with the exact case as written.
 */
function targetExistsExactCase(pageDir, linkText) {
  let dir = pageDir;
  const segments = decodeURIComponent(linkText).split(/[/\\]+/);
  const file = segments.pop();
  for (const segment of segments) {
    if (segment === '.' || segment === '') continue;
    if (segment === '..') {
      dir = dirname(dir);
      continue;
    }
    if (!entriesExactCase(dir).has(segment)) return false;
    dir = join(dir, segment);
  }
  return entriesExactCase(dir).has(file);
}

test('relative and repository Markdown links resolve with exact case', () => {
  const failures = [];
  const blob = `${repositoryUrl(join(REPO, DEFAULT_REPO_FILE))}/blob/${DEFAULT_REF}/`;
  for (const page of discoverPages(PAGES_ROOT)) {
    const md = readFileSync(page, 'utf8');
    const rel = relative(PAGES_ROOT, page).replace(/\\/g, '/');
    for (const match of md.matchAll(/\]\((?:<([^>\n#]+\.md)>|([^\n)#]+\.md))\)/g)) {
      const target = match[1] ?? match[2];
      // GitHub folds owner and repository case, but paths in the tree are case-sensitive.
      const inRepo = target.slice(0, blob.length).toLowerCase() === blob.toLowerCase();
      const dir = inRepo ? REPO : dirname(page);
      if (!targetExistsExactCase(dir, inRepo ? target.slice(blob.length) : target)) {
        failures.push(`${rel} -> ${target}`);
      }
    }
  }
  assert.deepEqual(failures, [], `${failures.length} broken page link(s)`);
});

test('the exact-case link check rejects a case-only mismatch', () => {
  // Real page on disk; the reference is written with different case.
  const pageDir = resolve(PAGES_ROOT, 'functions/special/m-1');
  assert.ok(entriesExactCase(pageDir).has('MeijerG.md'), 'real page MeijerG.md listed');
  assert.ok(targetExistsExactCase(pageDir, 'MeijerG.md'), 'exact-case target resolves');
  assert.ok(!targetExistsExactCase(pageDir, 'meijerG.md'), 'case-only mismatch is rejected');
  assert.ok(
    !targetExistsExactCase(pageDir, '../m-1/MeijerG.MD'),
    'wrong extension case is rejected'
  );
  assert.ok(
    !targetExistsExactCase(pageDir, '.missing/MeijerG.md'),
    'missing directory is rejected'
  );
  assert.ok(!targetExistsExactCase(pageDir, '../..//no-such-page.md'), 'missing page is rejected');
});

test('a Prettier-wrapped operator continues on the next line', async () => {
  const failures = [];
  await runBlock('const x = [1, 2];\nx[0] + x[1] ===\n  3; // => true', 'wrap-test', failures);
  assert.deepEqual(failures, []);
});

test('setup alone and unreachable assertions do not verify an example', async () => {
  const failures = [];
  await runBlock('await Promise.resolve(2);', 'setup', failures);
  await runBlock('return;\n1; // => 1', 'unreachable', failures);
  await runBlock('1; // => 1\n2;\n// => 2', 'detached', failures);
  assert.deepEqual(failures, [
    'setup: no // => assertion ran in this example',
    'unreachable: no // => assertion ran in this example',
    'detached: ran 1 of 2 // => assertions',
  ]);
});

test('async examples await setup and check the resolved value', async () => {
  const failures = [];
  await runBlock(
    'const x = await Promise.resolve(2);\nawait Promise.resolve(x + 1); // => 3',
    'await',
    failures
  );
  assert.deepEqual(failures, []);
  await runBlock('await Promise.resolve(2); // => 4', 'await', failures);
  assert.deepEqual(failures, ['await:1: 2 !== 4']);
  await assert.rejects(
    runBlock("await Promise.reject(new Error('bad example'));", 'await', failures),
    /bad example/
  );
});
