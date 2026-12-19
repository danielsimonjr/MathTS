#!/usr/bin/env node
/**
 * Merges the compat coverage shards that CI ran on separate runners.
 *
 * Each shard ran `COMPAT_TEST_SHARD=<i>/<n> node scripts/test-runner/bun-test.mjs --coverage`
 * and left `coverage/lcov.info` plus its log. This script takes the shard directories, checks
 * that shards 1..n are all present exactly once and that every shard passed, merges the lcov
 * reports into `compat/coverage/lcov.info` (`lcov-merge.mjs`), and writes one log that holds
 * every shard log followed by the `compat bun test, all batches: ...` summary that
 * `tools/test/check-skip-budget.mjs` reads for the compat suite.
 *
 * Usage: node compat/scripts/test-runner/merge-coverage-shards.mjs <out-log> <shard-dir>...
 * Each shard directory holds `lcov.info` and `shard.log`.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mergeLcov } from './lcov-merge.mjs';

const SHARD_SUMMARY =
  /compat bun test, coverage shard ([1-9]\d*)\/([1-9]\d*): (\d+) tests across (\d+) files: (\d+) pass, (\d+) skip, (\d+) todo, (\d+) fail\b/g;

/**
 * Sums the per-shard compat summaries found in the shard logs.
 * @param {string[]} logs
 * @returns {{ total: number, seen: Set<number>, tests: number, files: number, pass: number, skip: number, todo: number, fail: number }}
 */
export function sumShardSummaries(logs) {
  const sums = {
    total: 0,
    seen: new Set(),
    tests: 0,
    files: 0,
    pass: 0,
    skip: 0,
    todo: 0,
    fail: 0,
  };
  for (const log of logs) {
    // eslint-disable-next-line no-control-regex -- strips ANSI colour escapes from captured output
    const plain = log.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');
    const matches = [...plain.matchAll(SHARD_SUMMARY)];
    if (matches.length !== 1) {
      throw new Error(
        `merge-coverage-shards: a shard log holds ${matches.length} shard summaries, expected 1`
      );
    }
    const [, index, total, tests, files, pass, skip, todo, fail] = matches[0];
    if (sums.total !== 0 && sums.total !== Number(total)) {
      throw new Error('merge-coverage-shards: shard logs disagree on the shard total');
    }
    sums.total = Number(total);
    if (sums.seen.has(Number(index))) {
      throw new Error(`merge-coverage-shards: shard ${index} appears twice`);
    }
    sums.seen.add(Number(index));
    sums.tests += Number(tests);
    sums.files += Number(files);
    sums.pass += Number(pass);
    sums.skip += Number(skip);
    sums.todo += Number(todo);
    sums.fail += Number(fail);
  }
  for (let i = 1; i <= sums.total; i++) {
    if (!sums.seen.has(i))
      throw new Error(`merge-coverage-shards: shard ${i}/${sums.total} is missing`);
  }
  return sums;
}

function main() {
  const [outLog, ...dirs] = process.argv.slice(2);
  if (!outLog || dirs.length === 0) {
    console.error('usage: merge-coverage-shards.mjs <out-log> <shard-dir>...');
    process.exitCode = 1;
    return;
  }
  const logs = dirs.map((d) => {
    const p = join(d, 'shard.log');
    if (!existsSync(p)) throw new Error(`merge-coverage-shards: missing ${p}`);
    return readFileSync(p, 'utf8');
  });
  const reports = dirs.map((d) => {
    const p = join(d, 'lcov.info');
    if (!existsSync(p)) throw new Error(`merge-coverage-shards: missing ${p}`);
    return readFileSync(p, 'utf8');
  });
  const s = sumShardSummaries(logs);
  if (s.seen.size !== dirs.length) {
    throw new Error(
      `merge-coverage-shards: ${dirs.length} shard directories for ${s.seen.size} shards`
    );
  }
  const compatRoot = join(fileURLToPath(new URL('.', import.meta.url)), '..', '..');
  mkdirSync(join(compatRoot, 'coverage'), { recursive: true });
  writeFileSync(join(compatRoot, 'coverage', 'lcov.info'), mergeLcov(reports));
  const summary =
    `compat bun test, all batches: ${s.tests} tests across ${s.files} files: ` +
    `${s.pass} pass, ${s.skip} skip, ${s.todo} todo, ${s.fail} fail`;
  writeFileSync(
    outLog,
    logs.map((l) => (l.endsWith('\n') ? l : l + '\n')).join('') + summary + '\n'
  );
  console.log(
    `merge-coverage-shards: merged ${reports.length} shard reports into compat/coverage/lcov.info`
  );
  console.log(summary);
  if (s.fail > 0) process.exitCode = 1;
}

const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  try {
    main();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  }
}
