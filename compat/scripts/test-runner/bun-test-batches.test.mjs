import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  assignBatches,
  parseBatchCount,
  parseBunSummary,
  combineSummaries,
  DEFAULT_BATCHES,
  DEFAULT_COVERAGE_BATCHES,
  DEFAULT_COVERAGE_CONCURRENCY,
  parseConcurrency,
  parseShard,
  shardBatchIndices,
  runWithConcurrency,
} from './bun-test-batches.mjs';

const files = Array.from({ length: 20 }, (_, i) => `tests/f${String(i).padStart(2, '0')}.test.ts`);

test('parseBatchCount: unset or empty gives the default', () => {
  assert.equal(parseBatchCount(undefined), DEFAULT_BATCHES);
  assert.equal(parseBatchCount(''), DEFAULT_BATCHES);
  assert.ok(Number.isInteger(DEFAULT_BATCHES) && DEFAULT_BATCHES >= 1);
});

test('parseBatchCount: accepts a positive integer', () => {
  assert.equal(parseBatchCount('1'), 1);
  assert.equal(parseBatchCount(' 6 '), 6);
});

test('parseBatchCount: a malformed value throws', () => {
  for (const bad of ['0', '-1', '2.5', 'abc', '3x', '1e2', '65']) {
    assert.throws(() => parseBatchCount(bad), /COMPAT_TEST_BATCHES/, bad);
  }
});

test('assignBatches: every file once, in exactly one batch', () => {
  for (const n of [1, 2, 3, 4, 7, 25]) {
    const batches = assignBatches(files, n, {});
    const flat = batches.flat();
    assert.equal(flat.length, files.length);
    assert.deepEqual([...flat].sort(), [...files].sort());
    assert.ok(batches.length <= Math.min(n, files.length));
    assert.ok(batches.every((b) => b.length > 0));
  }
});

test('assignBatches: one batch keeps all files', () => {
  assert.deepEqual(assignBatches(files, 1, {}), [[...files].sort()]);
});

test('assignBatches: the result does not depend on input order', () => {
  const weights = { 'tests/f03.test.ts': 9, 'tests/f11.test.ts': 4 };
  const a = assignBatches(files, 3, weights);
  const b = assignBatches([...files].reverse(), 3, weights);
  assert.deepEqual(a, b);
});

test('assignBatches: a heavy file gets a batch with fewer other files', () => {
  const heavy = 'tests/f05.test.ts';
  const batches = assignBatches(files, 3, { [heavy]: 10 });
  const own = batches.find((b) => b.includes(heavy));
  assert.ok(own);
  const others = batches.filter((b) => b !== own);
  // Total weight 29: the heavy batch holds 10 units, each other batch holds about 9 to 10.
  assert.ok(own.length < Math.min(...others.map((b) => b.length)));
  const load = (b) => b.reduce((s, f) => s + (f === heavy ? 10 : 1), 0);
  const loads = batches.map(load);
  assert.ok(Math.max(...loads) - Math.min(...loads) <= 1, String(loads));
});

test('assignBatches: Windows separators match the weight keys', () => {
  const batches = assignBatches(['tests\\a.test.ts', 'tests\\b.test.ts'], 2, {
    'tests/b.test.ts': 5,
  });
  assert.deepEqual(batches, [['tests/b.test.ts'], ['tests/a.test.ts']]);
});

test('assignBatches: a bad weight throws', () => {
  assert.throws(() => assignBatches(files, 2, { 'tests/f00.test.ts': -1 }), /weight/);
  assert.throws(() => assignBatches(files, 2, { 'tests/f00.test.ts': 'x' }), /weight/);
});

const sample = [
  ' 120 pass',
  ' 3 skip',
  ' 1 todo',
  ' 0 fail',
  ' 400 expect() calls',
  'Ran 124 tests across 7 files. [12.34s]',
].join('\n');

test('parseBunSummary: reads the counts of one bun test run', () => {
  assert.deepEqual(parseBunSummary(sample), {
    pass: 120,
    skip: 3,
    todo: 1,
    fail: 0,
    tests: 124,
    files: 7,
  });
});

test('parseBunSummary: no summary gives null', () => {
  assert.equal(parseBunSummary('error: crashed'), null);
});

test('combineSummaries: sums counts, and its line holds no skip line the skip parser counts', () => {
  const s = parseBunSummary(sample);
  const line = combineSummaries([s, s]);
  assert.equal(
    line,
    'compat bun test, all batches: 248 tests across 14 files: 240 pass, 6 skip, 2 todo, 0 fail'
  );
  assert.doesNotMatch(line, /^\s*\d+ (skip|todo)\s*$/m);
  assert.doesNotMatch(line, /^\s*Ran \d+/m);
});

test('parseBatchCount: accepts a custom defaultCount for coverage runs', () => {
  assert.equal(parseBatchCount(undefined, DEFAULT_COVERAGE_BATCHES), DEFAULT_COVERAGE_BATCHES);
  assert.equal(parseBatchCount('4', DEFAULT_COVERAGE_BATCHES), 4);
});

test('parseConcurrency: unset gives default, positive int overrides, bad throws', () => {
  assert.equal(
    parseConcurrency(undefined, DEFAULT_COVERAGE_CONCURRENCY),
    DEFAULT_COVERAGE_CONCURRENCY
  );
  assert.equal(parseConcurrency(' 3 ', DEFAULT_COVERAGE_CONCURRENCY), 3);
  for (const bad of ['0', '-1', 'abc', '65']) {
    assert.throws(() => parseConcurrency(bad, 2), /COMPAT_TEST_CONCURRENCY/, bad);
  }
});

test('runWithConcurrency: caps in-flight work and preserves input order', async () => {
  let inFlight = 0;
  let peak = 0;
  const out = await runWithConcurrency([30, 10, 20, 5, 15], 2, async (ms, idx) => {
    inFlight++;
    if (inFlight > peak) peak = inFlight;
    await new Promise((r) => setTimeout(r, ms));
    inFlight--;
    return `${idx}:${ms}`;
  });
  assert.equal(peak, 2);
  assert.deepEqual(out, ['0:30', '1:10', '2:20', '3:5', '4:15']);
});

test('parseShard: unset gives null, <index>/<total> parses, bad values throw', () => {
  assert.equal(parseShard(undefined), null);
  assert.equal(parseShard(''), null);
  assert.deepEqual(parseShard(' 3/4 '), { index: 3, total: 4 });
  for (const bad of ['0/4', '5/4', '1', 'a/4', '1/0', '1/65', '1/4/2']) {
    assert.throws(() => parseShard(bad), /COMPAT_TEST_SHARD/, bad);
  }
});

test('shardBatchIndices: the shards partition every batch', () => {
  assert.deepEqual(shardBatchIndices(5, null), [0, 1, 2, 3, 4]);
  const seen = [];
  for (let index = 1; index <= 4; index++) seen.push(...shardBatchIndices(24, { index, total: 4 }));
  assert.deepEqual(
    seen.sort((a, b) => a - b),
    Array.from({ length: 24 }, (_, i) => i)
  );
  assert.deepEqual(shardBatchIndices(24, { index: 2, total: 4 }), [1, 5, 9, 13, 17, 21]);
});
