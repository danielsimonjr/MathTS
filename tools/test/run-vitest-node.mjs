#!/usr/bin/env node
/**
 * Run the WHOLE MathTS test suite under vitest on real Node — concurrently.
 *
 * `bun run test` executes every package script on the Bun runtime (`[run] bun = true`), so it
 * never proves that the tests pass on the Node versions that consumers use. This script runs on
 * the Node that starts it and spawns every child with `process.execPath`, so each test process
 * is that same Node:
 *
 * 1. `vitest run` in every workspace package that has a `vitest.config.ts`. The package config
 *    supplies the vitest equivalent of its Bun-only setup (`define` for `__PKG_VERSION__`, and
 *    a separate snapshot path in `plot`). The full CI matrix uses four shards each for functions
 *    and compat. Outside that matrix on Node 24+, `functions` runs first as one unsharded
 *    process with `--maxWorkers` equal to the job's CPU budget. On Node 22
 *    it is four `--shard=k/4` runs mixed with the other packages at the same concurrency (do
 *    not fill every slot with shards first: that serializes the rest of the suite). Every test
 *    file still runs exactly once. `compat`, the longest item (CI Test 24.x: 1320 s as one
 *    process on one worker), is cut into `--shard=k/4` runs in the pool on every Node, so no
 *    slot of the pool is empty while it runs. `RUN_VITEST_NODE_POOL_SHARDS` (`name=N`, comma
 *    separated) sets the count of a package; `name=1` runs it unsharded.
 * 2. `vitest run` with the root `vitest.config.ts` (`tests/integration`, `tests/wasm`).
 * 3. The standalone Node test scripts of packages without a vitest config (`assembly`): every
 *    `node <file>` command in its `test` and `test:diff` scripts.
 *
 * `RUN_VITEST_NODE_CPUS` limits the job to part of the runner's available CPUs.
 * After `functions`, remaining items run CONCURRENTLY, capped by RUN_VITEST_NODE_CONCURRENCY
 * (default 4 on CI). Those vitest children get `--maxWorkers` so
 * `concurrency × workers ≤ os.availableParallelism()`. Each child's output is captured to a
 * temp file and printed inside its `::group::` when the batch completes, in item order, with
 * stdout drain so CI pipes never truncate the summary.
 *
 * `--changed <base>` limits every vitest item to the test files that the changes since the
 * commit `<base>` affect (vitest `--changed`), and an item with no such file passes. A pull
 * request uses it. Without the argument, every test file runs.
 *
 * `RUN_VITEST_NODE_LANE` limits the run to one lane of the suite (see `LANES`), so that CI splits
 * it over several jobs.
 *
 * Prerequisite: `bun run build:wasm && bun run build`.
 */
import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { repoRoot, workspaceDirs } from './workspaces.mjs';

if (typeof globalThis.Bun !== 'undefined') {
  console.error('run-vitest-node: this script must run on Node, not Bun.');
  process.exit(1);
}

const vitestBin = join(repoRoot, 'node_modules', 'vitest', 'vitest.mjs');

/**
 * Reads the base commit of `--changed <base>` or `--changed=<base>` from the arguments.
 * @param {string[]} argv the arguments after the script path
 * @returns {string | undefined} the base, or undefined when every test file must run
 * @throws {Error} on an unknown argument or a missing base
 */
function changedBase(argv) {
  let base;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--changed') base = argv[++i] ?? '';
    else if (arg.startsWith('--changed=')) base = arg.slice('--changed='.length);
    else throw new Error(`run-vitest-node: unknown argument "${arg}"`);
    if (base === '' || base.startsWith('-')) {
      throw new Error('run-vitest-node: --changed needs a base commit');
    }
  }
  return base;
}

const changedSince = changedBase(process.argv.slice(2));
/** The vitest flags of the changed-files mode; empty when every test file runs. */
const changedFlags =
  changedSince === undefined ? [] : [`--changed=${changedSince}`, '--passWithNoTests'];
const FUNCTION_SHARDS = 4;
const lane = process.env.RUN_VITEST_NODE_LANE ?? 'all';
const singleFunctionsShard = /^functions-[1-4]$/.test(lane);
const splitFunctions =
  lane === 'functions-first' || lane === 'functions-last' || singleFunctionsShard;
const singleCompatShard = /^compat-[1-4]$/.test(lane);
const singleShard = singleFunctionsShard || singleCompatShard;
const defaultConcurrency =
  splitFunctions || lane === 'compat-first' || lane === 'compat-last' ? 2 : 4;
const machineCpus = availableParallelism();
const requested = Number(process.env.RUN_VITEST_NODE_CPUS);
const budget =
  Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, machineCpus) : machineCpus;
// A single functions or compat shard can use the full worker budget of its job.
const concurrency = singleShard
  ? 1
  : Math.min(
      budget,
      Math.max(
        1,
        Number.parseInt(process.env.RUN_VITEST_NODE_CONCURRENCY ?? '', 10) || defaultConcurrency
      )
    );
const vitestWorkersPerItem = Math.max(1, Math.floor(budget / concurrency));
const nodeMajor = Number.parseInt(process.versions.node, 10);
const shardFunctions = nodeMajor < 24 || splitFunctions;
/** Packages cut into shards in the concurrent pool on every Node: workspace dir -> count. */
const DEFAULT_POOL_SHARDS = { compat: 4 };

/**
 * The pool shard counts: the defaults, with the entries of `RUN_VITEST_NODE_POOL_SHARDS`.
 * @param {string | undefined} spec `name=N` entries, comma separated
 * @returns {Record<string, number>}
 * @throws {Error} when an entry is not `name=<positive integer>`
 */
function poolShards(spec) {
  const shards = { ...DEFAULT_POOL_SHARDS };
  for (const entry of (spec ?? '').split(',').map((part) => part.trim())) {
    if (entry === '') continue;
    const match = /^([^=\s]+)=([1-9]\d*)$/.exec(entry);
    if (!match) {
      throw new Error(`RUN_VITEST_NODE_POOL_SHARDS: "${entry}" is not name=<positive integer>`);
    }
    shards[match[1]] = Number(match[2]);
  }
  return shards;
}

/**
 * Vitest worker flags so total worker slots stay within machine parallelism.
 * @returns {string[]}
 */
function vitestWorkerArgs() {
  return [`--maxWorkers=${vitestWorkersPerItem}`, ...changedFlags];
}

/**
 * Writes to stdout and waits for drain when the pipe buffer is full (CI captures stdout).
 * @param {string} text
 * @returns {Promise<void>}
 */
function writeStdout(text) {
  if (!text) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const ok = process.stdout.write(text, (err) => (err ? reject(err) : undefined));
    if (ok) resolve();
    else process.stdout.once('drain', resolve);
  });
}

/**
 * One unit of work: a command run with the current Node binary in a working directory.
 * @typedef {{ label: string, cwd: string, args: string[], isVitest: boolean }} Item
 */

/**
 * Collects every work item of the suite, in the deterministic order the summary prints.
 * @returns {Item[]}
 */
function collectItems() {
  const workerFlags = vitestWorkerArgs();
  const shardsByDir = poolShards(process.env.RUN_VITEST_NODE_POOL_SHARDS);
  /** @type {Item[]} */
  const items = [];
  for (const dir of workspaceDirs()) {
    const cwd = join(repoRoot, dir);
    if (existsSync(join(cwd, 'vitest.config.ts'))) {
      if (dir === 'functions' && shardFunctions) {
        for (let shard = 1; shard <= FUNCTION_SHARDS; shard++) {
          items.push({
            label: `vitest ${dir} (shard ${shard}/${FUNCTION_SHARDS})`,
            cwd,
            args: [vitestBin, 'run', `--shard=${shard}/${FUNCTION_SHARDS}`, ...workerFlags],
            isVitest: true,
          });
        }
      } else if (dir === 'functions') {
        items.push({
          label: `vitest ${dir}`,
          cwd,
          args: [vitestBin, 'run', `--maxWorkers=${budget}`, ...changedFlags],
          isVitest: true,
        });
      } else if ((shardsByDir[dir] ?? 1) > 1) {
        const count = shardsByDir[dir];
        for (let shard = 1; shard <= count; shard++) {
          items.push({
            label: `vitest ${dir} (shard ${shard}/${count})`,
            cwd,
            args: [vitestBin, 'run', `--shard=${shard}/${count}`, ...workerFlags],
            isVitest: true,
          });
        }
      } else {
        items.push({
          label: `vitest ${dir}`,
          cwd,
          args: [vitestBin, 'run', ...workerFlags],
          isVitest: true,
        });
      }
      continue;
    }
    const scripts = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')).scripts ?? {};
    const nodeFiles = [scripts.test, scripts['test:diff']]
      .filter(Boolean)
      .flatMap((script) => script.split('&&').map((part) => part.trim()))
      .filter((part) => /^node \S+$/.test(part))
      .map((part) => part.slice('node '.length));
    if (nodeFiles.length === 0) {
      items.push({
        label: `${dir}: no vitest config and no node test scripts`,
        cwd,
        args: [],
        isVitest: false,
      });
      continue;
    }
    for (const file of nodeFiles) {
      items.push({
        label: `node ${dir}/${file}`,
        cwd,
        args: [file],
        isVitest: false,
      });
    }
  }
  items.push({
    label: 'vitest root (tests/integration, tests/wasm)',
    cwd: repoRoot,
    args: [vitestBin, 'run', ...workerFlags],
    isVitest: true,
  });
  return items;
}

/**
 * Runs one item, capturing its output to a file.
 * @param {Item} item
 * @param {string} logPath where the child's stdout+stderr is captured
 * @returns {Promise<{ status: number | string, durationMs: number }>}
 */
async function runItem(item, logPath) {
  if (item.args.length === 0) {
    return { status: 'no test command', durationMs: 0 };
  }
  const started = performance.now();
  const out = openSync(logPath, 'w');
  try {
    const child = spawn(process.execPath, item.args, {
      cwd: item.cwd,
      stdio: ['ignore', out, out],
    });
    const status = await new Promise((resolve) => {
      child.on('error', (err) => resolve(`spawn error: ${err.message}`));
      child.on('close', (code) => resolve(code));
    });
    return { status, durationMs: performance.now() - started };
  } finally {
    closeSync(out);
  }
}

/**
 * Human-readable duration for summary output.
 * @param {number} ms
 */
function formatDuration(ms) {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

console.log(
  `[runtime-probe] runner process.version=${process.version} typeof Bun=${typeof globalThis.Bun} ` +
    `cpus=${machineCpus} budget=${budget} concurrency=${concurrency} vitestWorkersPerItem=${vitestWorkersPerItem} ` +
    `shardFunctions=${shardFunctions} changedSince=${changedSince ?? 'none (every test file)'}`
);

const inFunctions = (item) => item.cwd === join(repoRoot, 'functions');
const inCompat = (item) => item.cwd === join(repoRoot, 'compat');
// These four packages account for about half the files outside functions and compat.
const largePackages = new Set(
  ['core', 'matrix', 'expression', 'statistics'].map((dir) => join(repoRoot, dir))
);
const inLargePackage = (item) => largePackages.has(item.cwd);
function shardNumber(item) {
  const shard = item.args.find((arg) => arg.startsWith('--shard='));
  const match = /^--shard=([1-4])\/4$/.exec(shard ?? '');
  if (!match) throw new Error('Split lanes require four shards');
  return Number(match[1]);
}
const isFirstHalf = (item) => shardNumber(item) <= 2;
/**
 * The work items of each lane. A job matrix (`plan-node-test-lanes.mjs`) combines lanes that
 * together run every item once: `rest` + `functions`, `without-compat` + the two compat lanes, or
 * `others` + `large-packages` + both functions lanes + all four individual compat shards.
 * @type {Record<string, (item: Item) => boolean>}
 */
const LANES = {
  all: () => true,
  functions: inFunctions,
  'functions-first': (item) => inFunctions(item) && isFirstHalf(item),
  'functions-last': (item) => inFunctions(item) && !isFirstHalf(item),
  rest: (item) => !inFunctions(item),
  'without-compat': (item) => !inCompat(item),
  'compat-first': (item) => inCompat(item) && isFirstHalf(item),
  'compat-last': (item) => inCompat(item) && !isFirstHalf(item),
  'large-packages': inLargePackage,
  others: (item) => !inFunctions(item) && !inCompat(item) && !inLargePackage(item),
};
for (const index of [1, 2, 3, 4]) {
  LANES[`functions-${index}`] = (item) => inFunctions(item) && shardNumber(item) === index;
  LANES[`compat-${index}`] = (item) => inCompat(item) && shardNumber(item) === index;
}
if (!Object.hasOwn(LANES, lane)) throw new Error(`Unknown Node test lane "${lane}"`);
const items = collectItems().filter(LANES[lane]);
if (items.length === 0) throw new Error(`No test work items in lane ${lane}`);
const tempDir = mkdtempSync(join(tmpdir(), 'run-vitest-node-'));
/** @type {{ label: string, ok: boolean, status: number | string, durationMs: number }[]} */
const results = new Array(items.length);
/**
 * Node 24+ outside the split lanes runs `functions` first with the full job budget.
 * Node 22: every item in one pool so shards overlap short packages (workflow wall is max(22,24)).
 */
const isFunctionsItem = (item) => item.label.startsWith('vitest functions');
const functionIdx = items.map((_, i) => i).filter((i) => isFunctionsItem(items[i]));
const restIdx = items.map((_, i) => i).filter((i) => !isFunctionsItem(items[i]));
const allIdx = items.map((_, i) => i);
const suiteStarted = performance.now();

async function runIndices(indices, phaseConcurrency) {
  let next = 0;
  async function worker() {
    while (next < indices.length) {
      const i = indices[next++];
      const { status, durationMs } = await runItem(items[i], join(tempDir, `item-${i}.log`));
      results[i] = { label: items[i].label, ok: status === 0, status, durationMs };
    }
  }
  const n = Math.min(phaseConcurrency, indices.length);
  if (n > 0) await Promise.all(Array.from({ length: n }, () => worker()));
}

if (shardFunctions) {
  await runIndices(allIdx, concurrency);
} else {
  await runIndices(functionIdx, 1);
  await runIndices(restIdx, concurrency);
}
const suiteMs = performance.now() - suiteStarted;

for (let i = 0; i < items.length; i++) {
  await writeStdout(`\n::group::${items[i].label} (node ${process.version})\n`);
  const body = readFileSync(join(tempDir, `item-${i}.log`), 'utf8');
  await writeStdout(body);
  if (!body.endsWith('\n')) await writeStdout('\n');
  await writeStdout('::endgroup::\n');
}
rmSync(tempDir, { recursive: true, force: true });

const failed = results.filter((r) => !r.ok).length;

await writeStdout(
  `\nrun-vitest-node summary (node ${process.version}, wall ${formatDuration(suiteMs)}):\n`
);
const labelWidth = Math.max(...results.map((r) => r.label.length), 'label'.length);
await writeStdout(`${'status'.padEnd(6)} ${'time'.padStart(8)}  ${'item'.padEnd(labelWidth)}\n`);
await writeStdout(`${'-'.repeat(6)} ${'-'.repeat(8)}  ${'-'.repeat(labelWidth)}\n`);
for (const r of results) {
  const status = r.ok ? 'ok' : 'FAIL';
  const suffix = r.ok ? '' : ` (exit ${r.status})`;
  await writeStdout(
    `${status.padEnd(6)} ${formatDuration(r.durationMs).padStart(8)}  ${r.label}${suffix}\n`
  );
}
for (const r of results) {
  await writeStdout(`  ${r.ok ? 'ok  ' : 'FAIL'} ${r.label}${r.ok ? '' : ` (exit ${r.status})`}\n`);
}
await writeStdout(`run-vitest-node: ${results.length - failed} passed, ${failed} failed\n`);

process.exitCode = failed > 0 ? 1 : 0;
