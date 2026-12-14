#!/usr/bin/env node
/**
 * Run a pinned mathjs v15.3.0 mocha file list against the built compat (`dist/index.js`).
 *
 * Usage:
 *   MATHJS_SOURCE_ROOT=/path/to/mathjs-15.3.0 \
 *     node compat/scripts/oracle/run-mathjs-unit-oracle.mjs <suite|all>
 *
 * Use `all` to check every manifest in a separate process, preserving suite isolation.
 *
 * `MATHJS_SOURCE_ROOT` is a checkout of the mathjs sources at tag `v15.3.0` (`src/`, `test/`,
 * `tools/`) with its dependencies and mocha installed. The npm package of mathjs does not
 * contain the tests. `MATHTS_COMPAT_DIST` defaults to `compat/dist/index.js` of this repo.
 *
 * The loader redirects every mathjs `src/` import of the tests to compat and refuses any
 * other one, so no mathjs code stands in for compat (see `mathjs-unit-oracle-loader.mjs`).
 *
 * Exit code 0 only when mocha passed AND its tally equals the `expected` tally of the
 * manifest. A run that prints no tally (a crash before the first test) fails.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyMathjsUnitInventory } from './verify-mathjs-unit-inventory.mjs';

const here = dirname(fileURLToPath(import.meta.url));

const MANIFESTS = {
  extended1855: 'mathjs-extended-oracle-1855-files.json',
  matrix: 'mathjs-matrix-oracle-files.json',
  unit1784: 'mathjs-unit-oracle-1784-files.json',
  arithmetic1787: 'mathjs-arithmetic-oracle-1787-files.json',
  algebra1790: 'mathjs-algebra-oracle-1790-files.json',
  expression1786: 'mathjs-expression-oracle-1786-files.json',
  eigs1855: 'mathjs-eigs-oracle-1855-files.json',
  json1869: 'mathjs-json-oracle-1869-files.json',
  publicUtils1855: 'mathjs-public-utils-oracle-1855-files.json',
};

const suite = process.argv[2];
if (suite === 'all') {
  const mathjsRoot = process.env.MATHJS_SOURCE_ROOT;
  if (!mathjsRoot) {
    console.error('[oracle all] MATHJS_SOURCE_ROOT must point at a MathJS source checkout');
    process.exit(2);
  }
  const readManifest = (file) => JSON.parse(readFileSync(join(here, file), 'utf8'));
  const inventory = verifyMathjsUnitInventory(
    mathjsRoot,
    Object.values(MANIFESTS).map(readManifest),
    readManifest('mathjs-unit-oracle-inapplicable-1855.json')
  );
  console.log(
    `[oracle all] ${inventory.files} upstream files classified: ${inventory.covered} covered, ${inventory.inapplicable} inapplicable`
  );
  const failed = [];
  for (const name of Object.keys(MANIFESTS)) {
    console.log(`[oracle all] Running ${name}`);
    const result = spawnSync(process.execPath, [fileURLToPath(import.meta.url), name], {
      stdio: 'inherit',
    });
    if (result.status !== 0) failed.push(name);
  }
  if (failed.length > 0) {
    console.error(`[oracle all] Failed suites: ${failed.join(', ')}`);
    process.exit(1);
  }
  console.log(`[oracle all] All ${Object.keys(MANIFESTS).length} manifests passed`);
  process.exit(0);
}
if (!Object.hasOwn(MANIFESTS, suite)) {
  console.error(`Usage: node run-mathjs-unit-oracle.mjs <${Object.keys(MANIFESTS).join('|')}|all>`);
  process.exit(2);
}

const manifest = JSON.parse(readFileSync(join(here, MANIFESTS[suite]), 'utf8'));

const compatDist = resolve(process.env.MATHTS_COMPAT_DIST ?? join(here, '../../dist/index.js'));
if (!existsSync(compatDist)) {
  console.error(`[oracle ${suite}] compat dist not found: ${compatDist} (run the compat build)`);
  process.exit(2);
}

const mathjsRoot = process.env.MATHJS_SOURCE_ROOT;
if (!mathjsRoot) {
  console.error(
    `[oracle ${suite}] MATHJS_SOURCE_ROOT must point at a mathjs v15.3.0 source checkout`
  );
  process.exit(2);
}
const mocha = join(mathjsRoot, 'node_modules/mocha/bin/mocha.js');
const mathjsPackage = join(mathjsRoot, 'package.json');
if (!existsSync(mathjsPackage) || !existsSync(mocha)) {
  console.error(
    `[oracle ${suite}] ${mathjsRoot} is not a mathjs checkout with mocha installed ` +
      '(package.json or node_modules/mocha is missing)'
  );
  process.exit(2);
}
const mathjsVersion = JSON.parse(readFileSync(mathjsPackage, 'utf8')).version;
if (mathjsVersion !== manifest.mathjsVersion) {
  console.error(
    `[oracle ${suite}] ${mathjsRoot} is mathjs ${mathjsVersion}; the manifest pins ` +
      `${manifest.mathjsVersion}`
  );
  process.exit(2);
}

const mochaArgs = ['--import', join(here, 'mathjs-unit-oracle-register.mjs'), mocha];
const escapeTitle = (title) => title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
if (manifest.includedTests) {
  if (
    !Array.isArray(manifest.includedTests) ||
    manifest.includedTests.length === 0 ||
    manifest.excludedTest
  ) {
    throw new Error(
      'An upstream manifest must select a nonempty set of tests or exclude one test.'
    );
  }
  const pattern = manifest.includedTests.map(escapeTitle).join('|');
  mochaArgs.push('--grep', `^(?:${pattern})$`);
} else if (manifest.excludedTest) {
  const { title, reason } = manifest.excludedTest;
  console.log(`[oracle ${suite}] Excluding "${title}". ${reason}`);
  mochaArgs.push('--grep', `^${escapeTitle(title)}$`, '--invert');
}
const namedBindings = manifest.namedBindings ?? {};
for (const file of Object.keys(namedBindings)) {
  if (!manifest.files.includes(file))
    throw new Error(`Named binding file missing from suite: ${file}`);
}
const overloadBindings = manifest.arithmeticOverloadBindings;
if (overloadBindings) {
  for (const name of ['add', 'subtract', 'gcd']) {
    const file = `test/unit-tests/function/arithmetic/${name}.test.js`;
    const expected = overloadBindings === 'named' ? name : undefined;
    if (!manifest.files.includes(file) || namedBindings[file] !== expected)
      throw new Error(`Missing ${overloadBindings} overload witness binding for ${file}`);
  }
}
const result = spawnSync(process.execPath, [...mochaArgs, ...manifest.files], {
  cwd: mathjsRoot,
  env: {
    ...process.env,
    MATHTS_COMPAT_DIST: compatDist,
    MATHJS_SOURCE_ROOT: mathjsRoot,
    MATHJS_ORACLE_ARITHMETIC_WITNESSES: overloadBindings ?? '',
    MATHJS_ORACLE_NAMED_BINDINGS: JSON.stringify(namedBindings),
  },
  encoding: 'utf8',
  maxBuffer: 20 * 1024 * 1024,
});

process.stdout.write(result.stdout ?? '');
process.stderr.write(result.stderr ?? '');

const out = `${result.stdout ?? ''}\n${result.stderr ?? ''}`;
const passing = out.match(/(\d+) passing/)?.[1];
const got = {
  passing: passing === undefined ? NaN : Number(passing),
  pending: Number(out.match(/(\d+) pending/)?.[1] ?? 0),
  failing: Number(out.match(/(\d+) failing/)?.[1] ?? 0),
};

const exp = manifest.expected;
let ok = result.status === 0;
if (got.passing !== exp.passing || got.pending !== exp.pending || got.failing !== exp.failing) {
  ok = false;
  console.error(
    `[oracle ${suite}] tally mismatch: got ${got.passing}/${got.pending}/${got.failing}, ` +
      `expected ${exp.passing}/${exp.pending}/${exp.failing} (passing/pending/failing)`
  );
}

process.exit(ok ? 0 : 1);
