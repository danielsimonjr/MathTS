import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sumShardSummaries } from './merge-coverage-shards.mjs';

const line = (i, n, tests, skip = 0) =>
  `bun-test: done\ncompat bun test, coverage shard ${i}/${n}: ${tests} tests across 3 files: ${tests - skip} pass, ${skip} skip, 0 todo, 0 fail\n`;

test('sumShardSummaries adds every shard once', () => {
  const s = sumShardSummaries([line(1, 2, 10, 1), line(2, 2, 5)]);
  assert.equal(s.tests, 15);
  assert.equal(s.skip, 1);
  assert.equal(s.files, 6);
});

test('sumShardSummaries rejects a missing or repeated shard', () => {
  assert.throws(() => sumShardSummaries([line(1, 3, 10), line(2, 3, 5)]), /shard 3\/3 is missing/);
  assert.throws(() => sumShardSummaries([line(1, 2, 10), line(1, 2, 5)]), /appears twice/);
  assert.throws(() => sumShardSummaries(['no summary']), /0 shard summaries/);
});
