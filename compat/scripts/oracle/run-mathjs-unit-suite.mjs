#!/usr/bin/env node
/**
 * Run EVERY mathjs v15.3.0 unit-test file (`test/unit-tests/**\/*.test.js`) against the built
 * compat (`dist/index.js`), one mocha process per file, and write the result of each file.
 *
 * Usage:
 *   MATHJS_SOURCE_ROOT=/path/to/mathjs-15.3.0 \
 *     node compat/scripts/oracle/run-mathjs-unit-suite.mjs --out results.json \
 *       [--file-timeout-ms 180000] [--jobs 1] [--only <substring>] [--baseline results.json]
 *
 * `MATHJS_SOURCE_ROOT` is as for `run-mathjs-unit-oracle.mjs`: the mathjs sources at tag
 * `v15.3.0` (`src/`, `test/`, `tools/`, `package.json`) with mocha and the test dependencies
 * (`sinon`, `decimal.js`, `fraction.js`) in its `node_modules`.
 *
 * The loader (`mathjs-unit-oracle-loader.mjs`) redirects every mathjs `src/` import to
 * compat and refuses the rest, so no mathjs code stands in for compat. Per file the status
 * is one of:
 *
 * - `not-applicable`: the file imports a mathjs-internal module (no export on the mathjs
 *   public API). It is not run; the import and the reason are recorded.
 * - `ran`: mocha reported a tally (passing / pending / failing, with every failure) through
 *   `mathjs-unit-suite-reporter.cjs`. A
 *   failure whose message starts with the loader's not-applicable mark touched a
 *   mathjs-internal name; it is counted as `internal`, not as `failing`.
 * - `crashed-at-import`: mocha reported no tally (a link error, a refused import, an
 *   exception outside a test). The first error line is recorded.
 * - `timed-out`: the file did not end within the per-file limit; only its own process is
 *   stopped.
 *
 * One process per file, so a hang or a crash in one file cannot hide the others.
 *
 * Exit code: 2 when the checkout or compat is unusable (no checkout, no mocha, not 15.3.0,
 * no test file). Without `--baseline`: 0 only when every applicable file ran and nothing
 * failed, and 1 when no test ran at all. With `--baseline`: 0 only when the status and the
 * tally of every file equal those of the baseline file (an earlier `--out`).
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const MATHJS_VERSION = '15.3.0';
const UNIT_TESTS = 'test/unit-tests';
const MESSAGE_LIMIT = 300;

function fail(message) {
  console.error(`[mathjs unit suite] ${message}`);
  process.exit(2);
}

/**
 * Parses the command-line options of the runner.
 * @param {string[]} argv
 */
function parseArgs(argv) {
  const options = { out: '', fileTimeoutMs: 180000, jobs: 1, only: '', baseline: '' };
  const names = {
    '--out': 'out',
    '--file-timeout-ms': 'fileTimeoutMs',
    '--jobs': 'jobs',
    '--only': 'only',
    '--baseline': 'baseline',
  };
  for (let i = 0; i < argv.length; i += 2) {
    const key = names[argv[i]];
    const value = argv[i + 1];
    if (key === undefined || value === undefined) {
      fail(`unknown or incomplete option ${argv[i]} (see the header of this script)`);
    }
    options[key] = typeof options[key] === 'number' ? Number(value) : value;
  }
  if (!(options.fileTimeoutMs > 0) || !Number.isInteger(options.jobs) || options.jobs < 1) {
    fail('--file-timeout-ms must be positive and --jobs a positive integer');
  }
  return options;
}

const options = parseArgs(process.argv.slice(2));

const compatDist = resolve(process.env.MATHTS_COMPAT_DIST ?? join(here, '../../dist/index.js'));
if (!existsSync(compatDist)) fail(`compat dist not found: ${compatDist} (run the compat build)`);

const mathjsRoot = process.env.MATHJS_SOURCE_ROOT;
if (!mathjsRoot) fail(`MATHJS_SOURCE_ROOT must point at a mathjs v${MATHJS_VERSION} checkout`);
const mocha = join(mathjsRoot, 'node_modules/mocha/bin/mocha.js');
const mathjsPackage = join(mathjsRoot, 'package.json');
if (!existsSync(mathjsPackage) || !existsSync(mocha)) {
  fail(
    `${mathjsRoot} is not a mathjs checkout with mocha installed ` +
      '(package.json or node_modules/mocha is missing)'
  );
}
const mathjsVersion = JSON.parse(readFileSync(mathjsPackage, 'utf8')).version;
if (mathjsVersion !== MATHJS_VERSION) {
  fail(`${mathjsRoot} is mathjs ${mathjsVersion}; the suite pins ${MATHJS_VERSION}`);
}

// The loader reads both variables when it is imported.
process.env.MATHTS_COMPAT_DIST = compatDist;
process.env.MATHJS_SOURCE_ROOT = mathjsRoot;
const { classifyModule, NOT_APPLICABLE_MARK } = await import('./mathjs-unit-oracle-loader.mjs');

/**
 * Lists the mathjs test files under a directory.
 * @param {string} dir
 * @returns {string[]} The `*.test.js` files under `dir`, sorted.
 */
function testFiles(dir) {
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...testFiles(path));
    else if (entry.name.endsWith('.test.js')) found.push(path);
  }
  return found.sort();
}

const IMPORT =
  /import\s+(?:[\w$]+\s*,?\s*)?(?:\*\s+as\s+[\w$]+\s*)?(?:\{([^}]*)\}\s*)?from\s+['"](\.[^'"]+)['"]/g;

/**
 * The mathjs-internal import that makes a test file not applicable, if there is one.
 *
 * @param {string} file Absolute path of the test file.
 * @returns {{ module: string, names: string[], reason: string } | undefined}
 */
function notApplicableImport(file) {
  const source = readFileSync(file, 'utf8');
  for (const [, named = '', specifier] of source.matchAll(IMPORT)) {
    const target = relative(mathjsRoot, resolve(dirname(file), specifier)).replaceAll('\\', '/');
    if (!target.startsWith('src/')) continue;
    const path = `/${target}`;
    const names = named
      .replaceAll(/\/\/[^\n]*/g, '')
      .split(',')
      .map((name) =>
        name
          .trim()
          .split(/\s+as\s+/)[0]
          .trim()
      )
      .filter((name) => name !== '');
    const kind = classifyModule(path);
    if (kind.kind === 'not-applicable') return { module: path, names, reason: kind.reason };
    if (kind.kind === 'internal' && !kind.compat) {
      const internal = names.filter((name) => !kind.names.includes(name));
      if (internal.length > 0) {
        return {
          module: path,
          names: internal,
          reason: 'mathjs-internal names of a module with no public export',
        };
      }
    }
  }
  return undefined;
}

const scratch = mkdtempSync(join(tmpdir(), 'mathjs-unit-suite-'));
const register = join(here, 'mathjs-unit-oracle-register.mjs');
const reporter = join(here, 'mathjs-unit-suite-reporter.cjs');

/**
 * Truncates a message to the report limit.
 * @param {string} text
 * @returns {string}
 */
function clip(text) {
  return text.length > MESSAGE_LIMIT ? `${text.slice(0, MESSAGE_LIMIT)}…` : text;
}

/** The error line that explains a run without a tally. */
function crashReason(output) {
  const lines = output.split('\n').map((line) => line.trim());
  const line =
    lines.find((l) => l.startsWith('[mathjs unit oracle]')) ??
    lines.find((l) => /^(\w*Error|SyntaxError)\b.*:/.test(l)) ??
    lines.find((l) => /Error/.test(l)) ??
    lines.find((l) => l !== '') ??
    'no output';
  // Without the location of the checkout, which says nothing and fills the limit.
  return clip(line.replaceAll(`${pathToFileURL(mathjsRoot).href}/`, ''));
}

/**
 * Run one test file in its own mocha process.
 *
 * @param {string} file Path relative to the mathjs root.
 * @param {number} index
 */
function runFile(file, index) {
  const report = join(scratch, `${index}.json`);
  const started = Date.now();
  return new Promise((done) => {
    const child = spawn(
      process.execPath,
      [
        '--import',
        register,
        mocha,
        '--reporter',
        reporter,
        '--reporter-option',
        `output=${report}`,
        file,
      ],
      { cwd: mathjsRoot, env: process.env, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    let output = '';
    const keep = (chunk) => {
      if (output.length < 200000) output += chunk;
    };
    child.stdout.on('data', keep);
    child.stderr.on('data', keep);
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, options.fileTimeoutMs);
    child.on('close', (code) => {
      clearTimeout(timer);
      const base = { file, durationMs: Date.now() - started };
      if (timedOut) {
        done({ ...base, status: 'timed-out', reason: `no end within ${options.fileTimeoutMs} ms` });
        return;
      }
      let json;
      try {
        json = JSON.parse(readFileSync(report, 'utf8'));
      } catch {
        json = undefined;
      }
      if (json === undefined || (json.stats.tests === 0 && code !== 0)) {
        done({ ...base, status: 'crashed-at-import', reason: crashReason(output) });
        return;
      }
      const failures = json.failures.map((failure) => {
        const { name, message, operator, actual, expected } = failure.err;
        const entry = {
          title: failure.fullTitle,
          error: name,
          message: clip(message),
          internal: message.includes(NOT_APPLICABLE_MARK),
        };
        // An assertion carries both sides; they tell a wrong value from a wrong type.
        if (operator !== undefined) entry.operator = operator;
        if (actual !== undefined) entry.actual = clip(actual);
        if (expected !== undefined) entry.expected = clip(expected);
        return entry;
      });
      const internal = failures.filter((failure) => failure.internal).length;
      done({
        ...base,
        status: 'ran',
        passing: json.stats.passes,
        pending: json.stats.pending,
        failing: json.stats.failures - internal,
        internal,
        failures,
      });
    });
  });
}

const unitRoot = join(mathjsRoot, UNIT_TESTS);
if (!existsSync(unitRoot)) fail(`${mathjsRoot} has no ${UNIT_TESTS} folder`);
const files = testFiles(unitRoot)
  .map((file) => relative(mathjsRoot, file).replaceAll('\\', '/'))
  .filter((file) => file.includes(options.only));
if (files.length === 0) fail(`no test file under ${unitRoot} matches`);

const started = Date.now();
/** @type {object[]} */
const results = new Array(files.length);
let next = 0;
async function worker() {
  while (next < files.length) {
    const index = next++;
    const file = files[index];
    const internalImport = notApplicableImport(join(mathjsRoot, file));
    results[index] =
      internalImport === undefined
        ? await runFile(file, index)
        : { file, status: 'not-applicable', import: internalImport };
    const r = results[index];
    const tally = r.status === 'ran' ? ` ${r.passing}/${r.pending}/${r.failing}/${r.internal}` : '';
    console.log(`[${index + 1}/${files.length}] ${r.status}${tally} ${file}`);
  }
}
await Promise.all(Array.from({ length: options.jobs }, worker));
rmSync(scratch, { recursive: true, force: true });

const totals = {
  files: results.length,
  filesRan: 0,
  filesNotApplicable: 0,
  filesCrashedAtImport: 0,
  filesTimedOut: 0,
  filesWithFailures: 0,
  passing: 0,
  pending: 0,
  failing: 0,
  internal: 0,
};
const statusCount = {
  ran: 'filesRan',
  'not-applicable': 'filesNotApplicable',
  'crashed-at-import': 'filesCrashedAtImport',
  'timed-out': 'filesTimedOut',
};
for (const result of results) {
  totals[statusCount[result.status]] += 1;
  if (result.status !== 'ran') continue;
  totals.passing += result.passing;
  totals.pending += result.pending;
  totals.failing += result.failing;
  totals.internal += result.internal;
  if (result.failing > 0) totals.filesWithFailures += 1;
}

const report = {
  mathjsVersion,
  node: process.version,
  fileTimeoutMs: options.fileTimeoutMs,
  durationMs: Date.now() - started,
  totals,
  files: results,
};
if (options.out) writeFileSync(options.out, `${JSON.stringify(report, null, 2)}\n`);

console.log(
  `[mathjs unit suite] ${totals.files} files: ${totals.filesRan} ran, ` +
    `${totals.filesNotApplicable} not applicable, ${totals.filesCrashedAtImport} crashed at ` +
    `import, ${totals.filesTimedOut} timed out`
);
console.log(
  `[mathjs unit suite] ${totals.passing} passing, ${totals.pending} pending, ` +
    `${totals.failing} failing, ${totals.internal} internal (not applicable)`
);

/** The fields of a file result that a baseline pins. */
function pinned(result) {
  const { file, status, passing, pending, failing, internal } = result;
  return JSON.stringify({ file, status, passing, pending, failing, internal });
}

let ok;
if (options.baseline) {
  const baseline = new Map(
    JSON.parse(readFileSync(options.baseline, 'utf8')).files.map((r) => [r.file, pinned(r)])
  );
  const drifted = results.filter((r) => baseline.get(r.file) !== pinned(r));
  for (const result of drifted) {
    console.error(
      `[mathjs unit suite] differs from the baseline: ${pinned(result)}, baseline ` +
        `${baseline.get(result.file) ?? 'has no such file'}`
    );
  }
  ok = drifted.length === 0;
} else {
  const ranATest = totals.passing + totals.failing + totals.pending + totals.internal > 0;
  if (!ranATest) console.error('[mathjs unit suite] no tally: not one test ran');
  ok =
    ranATest &&
    totals.failing === 0 &&
    totals.filesCrashedAtImport === 0 &&
    totals.filesTimedOut === 0;
}
process.exit(ok ? 0 : 1);
