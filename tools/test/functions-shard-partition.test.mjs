import { createHash } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from './workspaces.mjs';

/**
 * The Node vitest runner shards `functions` (on Node 22) into `FUNCTION_SHARDS = 4` runs of
 * `vitest run --shard=k/4`, and `compat` (on every Node) into `COMPAT_SHARDS = 4` runs. Sharding only preserves "every test file runs exactly
 * once" if the four shards PARTITION the collected file set.
 *
 * These tests pin that property against the real `functions/tests` tree, using the same
 * rule vitest applies (`BaseSequencer.shard` in vitest 5: sort the spec paths by the hex
 * SHA-1 of the path relative to the config root, then cut four contiguous ranges whose
 * sizes differ by at most one). A file added later is picked up by the same walk, so a new
 * file that a hand-written list forgot would fail here.
 *
 * They read the tree, they do not run it: no vitest process starts.
 */

const FUNCTION_SHARDS = 4;
const FUNCTIONS_DIR = join(repoRoot, 'functions');
// `compat` is cut the same way on every Node. Its config also collects `*.vitest-spec.ts`
// and excludes the Bun-only `tests/dispatch/unary-and-numeric/unary-fast-path.test.ts`.
const COMPAT_SHARDS = 4;
const COMPAT_DIR = join(repoRoot, 'compat');
const isFunctionsSpec = (name) => name.endsWith('.test.ts');
const isCompatSpec = (name, rel) =>
  (name.endsWith('.test.ts') || name.endsWith('.vitest-spec.ts')) &&
  rel !== 'tests/dispatch/unary-and-numeric/unary-fast-path.test.ts';

/**
 * Every test file vitest would collect for `functions`, relative to the package root.
 * `functions/vitest.config.ts` includes `tests/**\/*.test.ts` and excludes
 * `**\/*.browser.test.ts` and `node_modules/**`.
 * @param {string} [packageDir] absolute package directory
 * @param {(name: string, rel: string) => boolean} [accept] the include rule of its config
 * @returns {string[]} slash-separated paths such as `tests/wasm/poly/algebra.test.ts`
 */
function collectedSpecs(packageDir = FUNCTIONS_DIR, accept = isFunctionsSpec) {
  /** @type {string[]} */
  const specs = [];
  /** @param {string} dir absolute directory */
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue;
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
        continue;
      }
      const rel = abs
        .slice(packageDir.length + 1)
        .split('\\')
        .join('/');
      if (entry.name.endsWith('.browser.test.ts') || !accept(entry.name, rel)) continue;
      specs.push(rel);
    }
  };
  walk(join(packageDir, 'tests'));
  return specs.sort();
}

/**
 * Reimplements vitest 5's `BaseSequencer.calculateShardRange`.
 * @param {number} filesCount
 * @param {number} index 1-based shard index
 * @param {number} count
 * @returns {[number, number]}
 */
function calculateShardRange(filesCount, index, count) {
  const baseShardSize = Math.floor(filesCount / count);
  const remainder = filesCount % count;
  if (remainder >= index) {
    const shardSize = baseShardSize + 1;
    return [shardSize * (index - 1), shardSize * index];
  }
  const start = remainder * (baseShardSize + 1) + (index - remainder - 1) * baseShardSize;
  return [start, start + baseShardSize];
}

/** The specs of shard `index` of `count`, assigned the way vitest 5 assigns them. */
function shardSpecs(specs, index, count) {
  const hashed = specs
    .map((spec) => ({ spec, hash: createHash('sha1').update(`/${spec}`).digest('hex') }))
    .sort((a, b) => (a.hash < b.hash ? -1 : a.hash > b.hash ? 1 : 0));
  const [start, end] = calculateShardRange(hashed.length, index, count);
  return hashed.slice(start, end).map((entry) => entry.spec);
}

test('the four functions shards partition every test file exactly once', () => {
  const specs = collectedSpecs();
  assert.ok(specs.length > 0, 'the fixture walk must find the functions test files');

  /** @type {Map<string, number[]>} */
  const assignments = new Map();
  for (let shard = 1; shard <= FUNCTION_SHARDS; shard++) {
    for (const spec of shardSpecs(specs, shard, FUNCTION_SHARDS)) {
      assignments.set(spec, [...(assignments.get(spec) ?? []), shard]);
    }
  }

  const duplicated = [...assignments].filter(([, shards]) => shards.length > 1);
  assert.deepEqual(duplicated, [], 'no test file may run in more than one shard');

  const missing = specs.filter((spec) => !assignments.has(spec));
  assert.deepEqual(missing, [], 'every collected test file must run in some shard');

  // The shard sizes are balanced to within one file, which is what makes the split useful.
  const sizes = [];
  for (let shard = 1; shard <= FUNCTION_SHARDS; shard++) {
    sizes.push(shardSpecs(specs, shard, FUNCTION_SHARDS).length);
  }
  assert.ok(
    Math.max(...sizes) - Math.min(...sizes) <= 1,
    `shard sizes must differ by at most one file, got ${sizes.join(', ')}`
  );
});

test('the four compat shards partition every test file exactly once', () => {
  const specs = collectedSpecs(COMPAT_DIR, isCompatSpec);
  assert.ok(specs.length > 0, 'the fixture walk must find the compat test files');
  assert.ok(
    !specs.includes('tests/dispatch/unary-and-numeric/unary-fast-path.test.ts'),
    'the Bun-only file is excluded'
  );

  /** @type {string[]} */
  const assigned = [];
  const sizes = [];
  for (let shard = 1; shard <= COMPAT_SHARDS; shard++) {
    const part = shardSpecs(specs, shard, COMPAT_SHARDS);
    sizes.push(part.length);
    assigned.push(...part);
  }
  assert.deepEqual(assigned.toSorted(), specs, 'every file runs in exactly one shard');
  assert.ok(
    Math.max(...sizes) - Math.min(...sizes) <= 1,
    `shard sizes must differ by at most one file, got ${sizes.join(', ')}`
  );
});
