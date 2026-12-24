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
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

import * as trig from '@danielsimonjr/mathts-trigonometry';
import * as trigInternal from '@danielsimonjr/mathts-trigonometry/internal';
import * as geo from '@danielsimonjr/mathts-geometry';
import * as arithmetic from '@danielsimonjr/mathts-arithmetic';
import * as functions from '@danielsimonjr/mathts-functions';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { BigNumber, Complex, Fraction, mathTyped as typed } from '@danielsimonjr/mathts-core';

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
 * Shared names available to every example block: the factory dependencies exported by
 * `functions`, the core numeric types, and `typed` (the shared typed-function instance).
 * `Math`, `Number`, `NaN` and `Infinity` are already globals of the function body.
 */
const trigFactories = Object.fromEntries(
  Object.entries(trigInternal).filter(([name]) => name.startsWith('create'))
);

const shared = {
  ...functions,
  ...trigFactories,
  DenseMatrix,
  SparseMatrix,
  BigNumber,
  Complex,
  Fraction,
  typed,
};

/**
 * Per-package scope overlays. A category's own package wins the names it shares with
 * `functions` (for example `sin` comes from trigonometry on a trigonometry page, and
 * `sum` comes from arithmetic on an arithmetic page), while the `create*` factories
 * stay available from `functions` everywhere.
 */
const PACKAGE_SCOPES = {
  arithmetic: {
    ...shared,
    ...trig,
    ...geo,
    ...arithmetic,
    matrix: functions.matrix,
    DenseMatrix,
    SparseMatrix,
  },
  trigonometry: {
    ...shared,
    ...arithmetic,
    ...geo,
    ...trig,
    matrix: functions.matrix,
    DenseMatrix,
    SparseMatrix,
  },
  geometry: {
    ...shared,
    ...arithmetic,
    ...trig,
    ...geo,
    matrix: functions.matrix,
    DenseMatrix,
    SparseMatrix,
  },
};

/** The scope keys that are valid JavaScript identifiers and can be passed as parameters. */
const IDENTIFIER = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Scope names per package, injected as function parameters in that order. */
const NAMES = new Map(
  Object.entries(PACKAGE_SCOPES).map(([pkg, scope]) => [
    pkg,
    Object.keys(scope)
      .filter((n) => IDENTIFIER.test(n))
      .sort(),
  ])
);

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
 * @param {string} pkg - The package directory of the page (`arithmetic`, `trigonometry`,
 *   `geometry`), which selects the scope overlay.
 */
export function runBlock(block, label, failures, pkg) {
  const lines = block.split('\n');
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

  const names = NAMES.get(pkg) ?? NAMES.get('geometry');
  const scope = PACKAGE_SCOPES[pkg] ?? PACKAGE_SCOPES.geometry;
  // A block keeps an example's own `const`/`let` declarations from colliding with a
  // scope parameter of the same name (for example `const hull = ...`).
  const runner = new Function(...names, '__check', `{\n${body.join('\n')}\n}`);
  runner(...names.map((n) => scope[n]), (actual, expectedLiteral, loc) => {
    const expected = parseExpected(expectedLiteral);
    if (!approxEqual(actual, expected)) {
      failures.push(`${loc}: ${format(actual)} !== ${format(expected)}`);
    }
  });
}

test('every function-page example matches its // => value', () => {
  const pages = discoverPages(PAGES_ROOT);
  assert.ok(pages.length > 0, 'no function pages found under docs/reference/functions');

  const failures = [];
  for (const page of pages) {
    const md = readFileSync(page, 'utf8');
    const rel = relative(PAGES_ROOT, page).replace(/\\/g, '/');
    const pkg = rel.split('/')[0];
    for (const block of extractTsBlocks(md)) runBlock(block, rel, failures, pkg);
  }

  assert.deepEqual(failures, [], `${failures.length} doc-test failure(s)`);
});

test('a Prettier-wrapped operator continues on the next line', () => {
  const failures = [];
  runBlock(
    'const x = [1, 2];\nx[0] + x[1] ===\n  3; // => true',
    'wrap-test',
    failures,
    'arithmetic'
  );
  assert.deepEqual(failures, []);
});
