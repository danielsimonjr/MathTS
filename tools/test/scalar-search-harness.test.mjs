/**
 * Unit tests for the scalar-search benchmark harness helpers (SR-11).
 *
 *   node --test tools/test/scalar-search-harness.test.mjs
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'node:test';
import {
  buildScalarSearchBundle,
  assertBundleRelativeImportsResolve,
} from '../benchmark/scalar-search/bundle.mjs';
import pinnedFixture from '../benchmark/scalar-search/pinned-rows.json' with { type: 'json' };
import {
  COS_QUAD_NOISY_COEFFICIENTS,
  cosQuadNoisyDataset,
  measurePair,
  median,
  nodeBinary,
  parseArgs,
} from '../benchmark/scalar-search/lib.mjs';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Matches `functions/tests/scalar/scalar-search.test.ts` PINNED_ROWS — do not edit the test copy. */
const TEST_PINNED_ROWS = [
  { complexity: 1, loss: 4.870097681877825, key: '{"k":"s","v":"x"}' },
  {
    complexity: 5,
    loss: 6.317050217590134e-32,
    key: '{"k":"*","a":[{"k":"+","a":[{"k":"n","v":"1"},{"k":"s","v":"x"}]},{"k":"s","v":"x"}]}',
  },
  {
    complexity: 7,
    loss: 0,
    key: '{"k":"+","a":[{"k":"^","b":{"k":"s","v":"x"},"e":{"k":"n","v":"2"}},{"k":"s","v":"x"}]}',
  },
];

describe('median()', () => {
  test('odd and even sample counts', () => {
    assert.equal(median([3, 1, 2]), 2);
    assert.equal(median([4, 1, 3, 2]), 2.5);
    assert.equal(median([5]), 5);
  });

  test('empty input is NaN, input order does not matter, input not mutated', () => {
    assert.ok(Number.isNaN(median([])));
    assert.equal(median([9, 1]), 5);
    const input = [3, 1];
    median(input);
    assert.deepEqual(input, [3, 1]);
  });
});

describe('parseArgs()', () => {
  test('defaults to node unless --engine bun is passed', () => {
    assert.deepEqual(parseArgs([], { node: true }), { reps: 5, engine: 'node' });
    assert.deepEqual(parseArgs([], { bun: true }), { reps: 5, engine: 'node' });
    assert.deepEqual(parseArgs([], {}), { reps: 5, engine: 'node' });
  });

  test('--reps accepts an integer >= 2 and rejects the rest', () => {
    assert.equal(parseArgs(['--reps', '12']).reps, 12);
    assert.equal(parseArgs(['--reps', '2']).reps, 2);
    assert.throws(() => parseArgs(['--reps']), /--reps needs a number/);
    assert.throws(() => parseArgs(['--reps', '1']), /integer >= 2/);
    assert.throws(() => parseArgs(['--reps', '2.5']), /integer >= 2/);
    assert.throws(() => parseArgs(['--reps', 'abc']), /integer >= 2/);
  });

  test('--engine accepts node and bun, rejects anything else', () => {
    assert.equal(parseArgs(['--engine', 'bun']).engine, 'bun');
    assert.equal(parseArgs(['--engine', 'node']).engine, 'node');
    assert.throws(() => parseArgs(['--engine', 'deno']), /must be "node" or "bun"/);
    assert.throws(() => parseArgs(['--engine']), /must be "node" or "bun"/);
  });

  test('unknown flags are errors; --reps and --engine compose', () => {
    assert.throws(() => parseArgs(['--quick']), /unknown argument --quick/);
    const parsed = parseArgs(['--reps', '9', '--engine', 'bun']);
    assert.deepEqual(parsed, { reps: 9, engine: 'bun' });
  });

  test('--help is recognized', () => {
    assert.equal(parseArgs(['--help']).help, true);
  });
});

describe('pinned-rows.json', () => {
  test('matches the seed-7 contract in functions/tests/scalar/scalar-search.test.ts', () => {
    assert.deepEqual(pinnedFixture.rows, TEST_PINNED_ROWS);
    assert.equal(pinnedFixture.expectedEvaluations, 120);
    assert.equal(pinnedFixture.expectedSeed, 7);
    assert.equal(pinnedFixture.expectedStopReason, 'max-evaluations');
    assert.deepEqual(
      pinnedFixture.progressEvaluations,
      Array.from({ length: 15 }, (_, i) => 8 * (i + 1))
    );
  });
});

describe('measurePair()', () => {
  const slowMs = 12;
  const fastMs = 1;

  // The time of a thunk is the value that the thunk gives. No clock is read, so the
  // resolution of the system timer cannot change the result.
  async function timeFn(fn) {
    return fn();
  }

  function takes(ms) {
    return async () => ms;
  }

  test('records each sample in the lane of the thunk that ran (even reps)', async () => {
    const { aMs, bMs } = await measurePair(takes(fastMs), takes(slowMs), 4, timeFn, 0);
    assert.deepEqual({ aMs, bMs }, { aMs: fastMs, bMs: slowMs });
  });

  test('records each sample in the lane of the thunk that ran (odd reps)', async () => {
    const { aMs, bMs } = await measurePair(takes(fastMs), takes(slowMs), 5, timeFn, 0);
    assert.deepEqual({ aMs, bMs }, { aMs: fastMs, bMs: slowMs });
  });
});

describe('node bundle', () => {
  test('resolves workspace packages to dist (no core/src paths in the bundle)', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'scalar-search-bundle-'));
    const outfile = join(dir, 'scalar-search.mjs');
    await buildScalarSearchBundle(repoRoot, outfile);
    const text = readFileSync(outfile, 'utf8');
    assert.ok(!text.includes('core/src'), 'bundle must not embed core/src sources');
    assert.ok(!text.includes('functions/src'), 'bundle must not embed functions/src sources');
  });

  test('every relative import in the production bundle path resolves on disk', async () => {
    const outfile = join(repoRoot, 'functions', '.bench', 'scalar-search.mjs');
    await buildScalarSearchBundle(repoRoot, outfile);
    assertBundleRelativeImportsResolve(outfile);
    const text = readFileSync(outfile, 'utf8');
    assert.match(text, /from\s+['"]\.\.\/dist\/scalar-batch-parallel\.js['"]/);
  });
});

describe('nodeBinary()', () => {
  test('PERF_NODE wins over everything', () => {
    assert.equal(nodeBinaryWithEnv({ PERF_NODE: '/opt/node/bin/node' }), '/opt/node/bin/node');
  });

  test('on Node the current executable is a real node', () => {
    if (process.versions.bun) return;
    assert.equal(nodeBinaryWithEnv({}), process.execPath);
  });
});

/** Calls nodeBinary() with a patched environment. */
function nodeBinaryWithEnv(env) {
  const savedPath = process.env.PATH;
  const savedPerf = process.env.PERF_NODE;
  try {
    process.env.PATH = env.PATH ?? savedPath;
    if (env.PERF_NODE === undefined) delete process.env.PERF_NODE;
    else process.env.PERF_NODE = env.PERF_NODE;
    return nodeBinary();
  } finally {
    process.env.PATH = savedPath;
    if (savedPerf === undefined) delete process.env.PERF_NODE;
    else process.env.PERF_NODE = savedPerf;
  }
}

describe('cosQuadNoisyDataset()', () => {
  test('is deterministic and evaluates x0^2 + 2.5071*cos(x3) - 0.3691 on noiseless rows', () => {
    const a = cosQuadNoisyDataset({ rows: 50, seed: 42, noiseStd: 0 });
    const b = cosQuadNoisyDataset({ rows: 50, seed: 42, noiseStd: 0 });
    assert.equal(a.name, 'cos_quad_noisy');
    assert.deepEqual(a.variables, ['x0', 'x1', 'x2', 'x3', 'x4']);
    assert.equal(a.columns.length, 5);
    assert.equal(a.observed.length, 50);
    for (let i = 0; i < 50; i++) {
      const expected =
        a.columns[0][i] ** 2 +
        COS_QUAD_NOISY_COEFFICIENTS.cos * Math.cos(a.columns[3][i]) +
        COS_QUAD_NOISY_COEFFICIENTS.offset;
      assert.equal(a.clean[i], expected);
      assert.equal(a.observed[i], expected);
      assert.equal(a.observed[i], b.observed[i]);
    }
  });

  test('adds deterministic finite noise when noiseStd > 0 and rejects bad arguments', () => {
    const noisy1 = cosQuadNoisyDataset({ rows: 100, seed: 0, noiseStd: 0.1 });
    const noisy2 = cosQuadNoisyDataset({ rows: 100, seed: 0, noiseStd: 0.1 });
    let sumSq = 0;
    for (let i = 0; i < 100; i++) {
      assert.ok(Number.isFinite(noisy1.observed[i]));
      assert.equal(noisy1.observed[i], noisy2.observed[i]);
      const diff = noisy1.observed[i] - noisy1.clean[i];
      sumSq += diff * diff;
    }
    const rms = Math.sqrt(sumSq / 100);
    assert.ok(rms > 0.05 && rms < 0.2, `expected noise RMS near 0.1, got ${rms}`);
    assert.throws(() => cosQuadNoisyDataset({ rows: 0 }), RangeError);
    assert.throws(() => cosQuadNoisyDataset({ noiseStd: -1 }), RangeError);
  });
});
