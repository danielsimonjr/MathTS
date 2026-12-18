#!/usr/bin/env node
/**
 * Explain 6,502 (manifests) vs 6,489 (full tree) without trusting the planner's
 * "only add/gcd/subtract are double-counted" sentence.
 *
 * Requires MATHJS_SOURCE_ROOT and a prior
 * `node compat/scripts/run-mathjs-unit-suite.mjs --out <file>`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const scripts = join(here, '../../../scripts');
const suitePath = process.argv[2];
if (!suitePath) {
  console.error('Usage: node reconcile-oracle-counts.mjs /path/to/mathjs-unit-suite.json');
  process.exit(2);
}

const suite = JSON.parse(readFileSync(suitePath, 'utf8'));
const files = Object.fromEntries(suite.files.map((f) => [f.file, f]));
const manifests = {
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

let expectedPass = 0;
let expectedPend = 0;
const owners = new Map();
for (const [name, file] of Object.entries(manifests)) {
  const data = JSON.parse(readFileSync(join(scripts, file), 'utf8'));
  expectedPass += data.expected.passing;
  expectedPend += data.expected.pending;
  for (const path of data.files) {
    if (!owners.has(path)) owners.set(path, []);
    owners.get(path).push(name);
  }
}

const dups = [...owners.entries()].filter(([, v]) => v.length > 1);
const dupPass = dups.reduce((n, [path]) => n + (files[path]?.passing ?? 0), 0);
const simplifyPass = files['test/unit-tests/function/algebra/simplify.test.js']?.passing ?? 0;
const factoryPass = files['test/unit-tests/utils/factory.test.js']?.passing ?? 0;
const mapPass = files['test/unit-tests/utils/map.test.js']?.passing ?? 0;
const eigsPass = files['test/unit-tests/function/matrix/eigs.test.js']?.passing ?? 0;
const factoryPend = files['test/unit-tests/utils/factory.test.js']?.pending ?? 0;

const publicUtilsIncluded = 4;
const eigsManifest = 15;
const algebraTogether = 130;
const algebraIsolated = ['simplify.test.js', 'resolve.test.js'].reduce((n, name) => {
  const hit = Object.keys(files).find((p) => p.endsWith(name));
  return n + (files[hit]?.passing ?? 0);
}, 0);

const predictedUnique =
  expectedPass -
  dupPass +
  simplifyPass +
  (factoryPass + mapPass - publicUtilsIncluded) +
  (eigsPass - eigsManifest);

const out = {
  manifestSumPassing: expectedPass,
  manifestSumPending: expectedPend,
  fullTreePassing: suite.totals.passing,
  fullTreePending: suite.totals.pending,
  fullTreeFailing: suite.totals.failing,
  classified: suite.totals.files,
  ran: suite.totals.filesRan,
  notApplicableStatic: suite.totals.filesNotApplicable,
  crashedAtImport: suite.totals.filesCrashedAtImport,
  internal: suite.totals.internal,
  doubleCountedNamedAndDefault: {
    files: dups.map(([path, suites]) => ({
      path,
      suites,
      passing: files[path]?.passing ?? 0,
    })),
    extraInManifestSum: dupPass,
  },
  simplifyImportedByResolve: {
    simplifyPassingInItsOwnProcess: simplifyPass,
    resolvePlusSimplifyIsolated: algebraIsolated,
    algebraManifestPassing: algebraTogether,
    extraInFullTreeSum: simplifyPass,
    note: 'resolve.test.js imports simplify.test.js, so the per-file full-tree sum counts those tests twice.',
  },
  publicUtilsGrep: {
    includedTests: publicUtilsIncluded,
    factoryPlusMapPassingIsolated: factoryPass + mapPass,
    extraInFullTree: factoryPass + mapPass - publicUtilsIncluded,
    factoryPendingNotInManifest: factoryPend,
  },
  eigsExcludedButPassing: {
    fullTreePassing: eigsPass,
    manifestPassing: eigsManifest,
    extraInFullTree: eigsPass - eigsManifest,
  },
  identity:
    '6502 - 93 (add/gcd/subtract twice) + 63 (simplify via resolve) + 16 (factory/map bodies) + 1 (eigs BigNumber case) = 6489',
  predictedUniquePassing: predictedUnique,
  predictedMatchesFullTree: predictedUnique === suite.totals.passing,
  pendingIdentity:
    '18 manifest pending + 2 factory it.skip not in the grep + 1 duplicate simplify skip via resolve = 21',
  predictedPending: expectedPend + factoryPend + 1,
  inapplicableHidesFailures: suite.totals.failing === 0 && suite.totals.filesWithFailures === 0,
};

console.log(JSON.stringify(out, null, 2));
if (!out.predictedMatchesFullTree) process.exitCode = 1;
if (out.predictedPending !== suite.totals.pending) process.exitCode = 1;
