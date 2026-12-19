#!/usr/bin/env node
/**
 * Bun test runner for compat.
 *
 * The runner puts the test files into batches (`bun-test-batches.mjs`) and starts one
 * `bun test` process per batch. `COMPAT_TEST_BATCHES` sets the number of batches;
 * `COMPAT_TEST_CONCURRENCY` caps how many processes run at once. Under `--coverage`, the
 * runner defaults to smaller batches with bounded concurrency so per-process isolated VM
 * and coverage memory stays bounded.
 *
 * `tests/dispatch/unary-and-numeric/unary-fast-path.test.ts` always gets its own process: `mock.module('@danielsimonjr/mathts-functions')`
 * must install before the shims load, and the other suites import the real package at top
 * level. That process runs without coverage; the batches measure the src coverage.
 *
 * The runner captures the output of each process and prints it in full, one process after
 * the other in batch order, so the `::group::` blocks and the summary of each process stay
 * whole for `tools/test/check-skip-budget.mjs`. Then it prints one line with the summed counts.
 *
 * With `--coverage`, each batch writes its lcov report to its own folder. The runner merges
 * the reports into `coverage/lcov.info` (`lcov-merge.mjs`) and deletes the batch folders.
 * Every batch runs in the package root, so `bunfig.toml` applies to each of them.
 */
import { spawn } from 'node:child_process';
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
  mkdirSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  assignBatches,
  parseBatchCount,
  parseConcurrency,
  runWithConcurrency,
  parseBunSummary,
  combineSummaries,
  BATCHES_ENV,
  CONCURRENCY_ENV,
  DEFAULT_BATCHES,
  DEFAULT_COVERAGE_BATCHES,
  DEFAULT_COVERAGE_CONCURRENCY,
  parseShard,
  shardBatchIndices,
  SHARD_ENV,
} from './bun-test-batches.mjs';
import { mergeLcov } from './lcov-merge.mjs';

const scriptsDir = fileURLToPath(new URL('.', import.meta.url));
const root = join(scriptsDir, '..', '..');
const testsDir = join(root, 'tests');
const unary = join(testsDir, 'dispatch', 'unary-and-numeric', 'unary-fast-path.test.ts');
const weightsPath = join(scriptsDir, 'bun-test-weights.json');
const isolateFlag = ['--isolate', '--timeout', '240000'];
const extra = process.argv.slice(2);
const hasCoverage = extra.includes('--coverage');
const coverageRoot = join(root, 'coverage');
const batchCoverageRoot = join(coverageRoot, 'batches');

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, acc);
    else if (name.endsWith('.test.ts') && p !== unary) acc.push(relative(root, p));
  }
  return acc;
}

/**
 * Starts one `bun test` process and captures its output.
 * @param {string[]} paths
 * @param {string | null} coverageDir
 * @returns {Promise<{ code: number, output: string }>}
 */
function runBatch(paths, coverageDir) {
  const covArgs = coverageDir ? ['--coverage', '--coverage-dir', coverageDir] : [];
  const bunArgs = [
    'test',
    ...isolateFlag,
    ...extra.filter((a) => a !== '--' && a !== '--coverage'),
    ...covArgs,
    ...paths,
  ];
  return new Promise((resolve) => {
    const child = spawn('bun', bunArgs, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    /** @type {Buffer[]} */
    const chunks = [];
    child.stdout.on('data', (c) => chunks.push(c));
    child.stderr.on('data', (c) => chunks.push(c));
    child.on('error', (err) => {
      chunks.push(Buffer.from(`bun-test: cannot start bun: ${err.message}\n`));
    });
    child.on('close', (code, signal) => {
      if (signal) chunks.push(Buffer.from(`bun-test: bun ended by signal ${signal}\n`));
      resolve({ code: code ?? 1, output: Buffer.concat(chunks).toString('utf8') });
    });
  });
}

async function main() {
  const count = parseBatchCount(
    process.env[BATCHES_ENV],
    hasCoverage ? DEFAULT_COVERAGE_BATCHES : DEFAULT_BATCHES
  );
  const weights = JSON.parse(readFileSync(weightsPath, 'utf8')).weights;
  const batches = assignBatches(walk(testsDir), count, weights);

  if (hasCoverage) {
    rmSync(batchCoverageRoot, { recursive: true, force: true });
    mkdirSync(batchCoverageRoot, { recursive: true });
  }
  const shard = parseShard(process.env[SHARD_ENV]);
  if (shard !== null && !hasCoverage) {
    throw new Error(`${SHARD_ENV} applies only to a --coverage run`);
  }
  const selected = shardBatchIndices(batches.length, shard);
  if (selected.length === 0) {
    throw new Error(
      `${SHARD_ENV}=${process.env[SHARD_ENV]} selects none of the ${batches.length} batches`
    );
  }
  // The unary-fast-path process runs without coverage; shard 1 runs it.
  const runUnary = shard === null || shard.index === 1;
  const covDirs = selected.map((i) => (hasCoverage ? join(batchCoverageRoot, String(i)) : null));
  const jobs = [
    ...selected.map((i, k) => ({
      label: `batch ${i + 1} of ${batches.length}`,
      paths: batches[i],
      cov: covDirs[k],
    })),
    ...(runUnary
      ? [{ label: 'unary-fast-path (own process)', paths: [relative(root, unary)], cov: null }]
      : []),
  ];
  if (shard !== null) {
    console.log(
      `bun-test: coverage shard ${shard.index}/${shard.total}: batches ${selected.map((i) => i + 1).join(', ')}` +
        (runUnary ? ' and unary-fast-path' : '')
    );
  }

  const concurrency = parseConcurrency(
    process.env[CONCURRENCY_ENV],
    hasCoverage ? DEFAULT_COVERAGE_CONCURRENCY : jobs.length
  );

  const started = Date.now();
  const results = await runWithConcurrency(jobs, concurrency, (j) => runBatch(j.paths, j.cov));

  const summaries = [];
  let exitCode = 0;
  results.forEach((r, i) => {
    const job = jobs[i];
    console.log(`bun-test: ${job.label}: ${job.paths.length} files, exit ${r.code}`);
    process.stdout.write(r.output.endsWith('\n') ? r.output : `${r.output}\n`);
    const summary = parseBunSummary(r.output);
    if (summary) summaries.push(summary);
    if (r.code !== 0) {
      console.error(`bun-test: ${job.label} failed with exit code ${r.code}`);
      if (exitCode === 0) exitCode = r.code;
    } else if (!summary) {
      console.error(`bun-test: ${job.label} printed no test summary`);
      exitCode = 1;
    }
  });
  if (shard === null) console.log(combineSummaries(summaries));
  else
    console.log(
      combineSummaries(summaries).replace(
        'compat bun test, all batches:',
        `compat bun test, coverage shard ${shard.index}/${shard.total}:`
      )
    );
  console.log(
    `bun-test: ${jobs.length} processes (concurrency ${concurrency}), ${((Date.now() - started) / 1000).toFixed(1)}s`
  );

  if (hasCoverage) {
    const files = covDirs.map((d) => join(/** @type {string} */ (d), 'lcov.info'));
    const missing = files.filter((f) => !existsSync(f));
    if (missing.length > 0) {
      console.error(
        `bun-test: no lcov report in ${missing.map((f) => relative(root, f)).join(', ')}`
      );
      exitCode = exitCode || 1;
    } else {
      const reports = files.map((f) => readFileSync(f, 'utf8'));
      writeFileSync(join(coverageRoot, 'lcov.info'), mergeLcov(reports));
      console.log(`bun-test: merged ${reports.length} lcov reports into coverage/lcov.info`);
    }
    rmSync(batchCoverageRoot, { recursive: true, force: true });
  }
  process.exitCode = exitCode;
}

main().catch((err) => {
  console.error(`bun-test: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
