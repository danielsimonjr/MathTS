/**
 * Regression tests for AssemblyScript kernel bounds, overflow, and termination guards.
 */
import assert from 'node:assert/strict';
import * as glue from '../build/mathts.js';

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    passed++;
    console.log(`✓ ${name}`);
  } catch (err) {
    failed++;
    console.log(`✗ ${name}: ${err instanceof Error ? err.message : String(err)}`);
  }
}

console.log('AssemblyScript bounds & overflow guards\n=======================================');

// 1. Matrix creation i32 overflow & negative dimension rejection
check('matrix_zeros(65536, 65536) rejects i32 overflow instead of returning length 0', () => {
  assert.throws(() => glue.matrix_zeros(65536, 65536));
});
check('matrix_identity(65536) rejects i32 overflow cleanly', () => {
  assert.throws(() => glue.matrix_identity(65536));
});
check('matrix_ones(-2, -3) rejects negative dimensions', () => {
  assert.throws(() => glue.matrix_ones(-2, -3));
});
check('matrix_fill(46341, 46341, 1) rejects signed i32 product overflow', () => {
  assert.throws(() => glue.matrix_fill(46341, 46341, 1));
});

// 2. Matrix element access & buffer length validation (no unchecked OOB)
check('matrix_get rejects negative or out-of-range row/col', () => {
  const m = new Float64Array([1, 2, 3, 4]);
  assert.equal(glue.matrix_get(m, 2, 1, 1), 4);
  assert.throws(() => glue.matrix_get(m, 2, -2, 0));
  assert.throws(() => glue.matrix_get(m, 2, 0, 2));
  assert.throws(() => glue.matrix_get(m, 2, 2, 0));
  assert.throws(() => glue.matrix_get(m, 0, 0, 0));
});
check('matrix_set rejects negative or out-of-range row/col', () => {
  const m = new Float64Array([1, 2, 3, 4]);
  assert.throws(() => glue.matrix_set(m, 2, -1, 0, 99));
  assert.throws(() => glue.matrix_set(m, 2, 0, 2, 99));
  assert.throws(() => glue.matrix_set(m, 2, 5, 0, 99));
});
check('matrix_multiply rejects undersized operand or result buffers', () => {
  const a = new Float64Array(4).fill(1);
  const bShort = new Float64Array(2).fill(1);
  const out = new Float64Array(4);
  assert.throws(() => glue.matrix_multiply(a, 2, 2, bShort, 2, out));
  assert.throws(() => glue.matrix_multiply(a, 2, 2, a, 2, new Float64Array(2)));
});

// 3. Complex array access & output bounds
check('complex_array_get/set reject negative or out-of-range index', () => {
  const c = new Float64Array([3, 4, 5, 12]);
  assert.equal(glue.complex_array_get_re(c, 1), 5);
  assert.throws(() => glue.complex_array_get(c, -1));
  assert.throws(() => glue.complex_array_get(c, 2));
  assert.throws(() => glue.complex_array_set_parts(c, -1, 0, 0));
  assert.throws(() => glue.complex_array_set_parts(c, 2, 0, 0));
});
check('complex_array_abs/arg/abs_squared do not write past short result buffer', () => {
  const c = new Float64Array([3, 4, 5, 12, 8, 15, 7, 24]);
  const res = new Float64Array(1);
  glue.complex_array_abs(c, res);
  assert.equal(res[0], 5);
  glue.complex_array_arg(c, res);
  assert.ok(Number.isFinite(res[0]));
  glue.complex_array_abs_squared(c, res);
  assert.equal(res[0], 25);
});
check('complex_array_zeros rejects negative and overflowing n', () => {
  assert.throws(() => glue.complex_array_zeros(-1));
  assert.throws(() => glue.complex_array_zeros(0x40000000));
});

// 4. Signal kernels: _nextPow2 termination and negative overlap rejection
check('chirp_z_transform_f64 returns empty quickly for oversized or negative m', () => {
  const t0 = performance.now();
  const oversized = glue.chirp_z_transform_f64(new Float64Array([1]), 1073741825, 1, 0, 1, 0);
  assert.equal(oversized.length, 0);
  const neg = glue.chirp_z_transform_f64(new Float64Array([1, 2]), -4, 1, 0, 1, 0);
  assert.equal(neg.length, 0);
  assert.ok(performance.now() - t0 < 2000, 'chirp_z_transform_f64 took too long');
});
check('welch_psd_f64 rejects negative overlap safely instead of overflowing hop', () => {
  const sig = new Float64Array(16).fill(1);
  const out = glue.welch_psd_f64(sig, 4, -2147483646, 0);
  assert.equal(out.length, 0);
});
check('resample, medfilt, windowFunction handle edge cases safely', () => {
  assert.equal(glue.resample(new Float64Array([1, 2]), 1e20, 1).length, 0);
  const mf = glue.medfilt(new Float64Array([3, 1, 2]), 1000000000);
  assert.deepEqual(Array.from(mf), [2, 2, 2]);
  const w1 = glue.windowFunction(1, 2);
  assert.deepEqual(Array.from(w1), [1]);
});

// 5. Tensor transpose overflow, duplicate axes, and length validation
check('tensorTranspose rejects duplicate perm axes, overflow shapes, and mismatched data', () => {
  assert.equal(
    glue.tensorTranspose(new Float64Array(4), new Float64Array([2, 2]), new Float64Array([0, 0]))
      .length,
    0
  );
  assert.equal(
    glue.tensorTranspose(
      new Float64Array(0),
      new Float64Array([65536, 65536]),
      new Float64Array([1, 0])
    ).length,
    0
  );
  assert.equal(
    glue.tensorTranspose(new Float64Array(2), new Float64Array([2, 2]), new Float64Array([1, 0]))
      .length,
    0
  );
});

// 6. Number theory: O(1) harmonicNumber, bounded partitions, checked chineseRemainder
check('harmonicNumber(1e15) completes in O(1) time with accurate Euler-Maclaurin result', () => {
  const t0 = performance.now();
  const h = glue.harmonicNumber(1e15);
  const dt = performance.now() - t0;
  const expected = Math.log(1e15) + 0.5772156649015329;
  assert.ok(Math.abs(h - expected) < 1e-12, `got ${h}, expected ${expected}`);
  assert.ok(dt < 2000, `harmonicNumber(1e15) took ${dt}ms`);
});
check(
  'partitions(4294967296) returns Infinity promptly instead of truncating or allocating',
  () => {
    const t0 = performance.now();
    assert.equal(glue.partitions(4294967296), Infinity);
    assert.ok(performance.now() - t0 < 2000);
  }
);
check('chineseRemainder returns NaN on i64 product overflow instead of wrapping', () => {
  const cr = glue.chineseRemainder(
    new Float64Array([1, 1, 1]),
    new Float64Array([1000000007, 1000000009, 1000000021])
  );
  assert.ok(Number.isNaN(cr), `expected NaN on overflow, got ${cr}`);
});

// 7. Pointer-ABI memory range checks (direct raw WASM exports)
check('pointer-ABI kernels reject out-of-bounds linear memory ranges and aliasing', () => {
  const memBytes = glue.memory.buffer.byteLength;
  assert.throws(() => glue.array_abs_ptr(memBytes + 64, 0, 16));
  assert.throws(() => glue.array_abs_ptr(0, 0, -1));
  assert.throws(() => glue.matrix_multiply_simd_ptr(0, 65536, 65536, 0, 1, 0));
  assert.throws(() => glue.matrix_multiply_simd_ptr(64, 2, 2, 128, 2, 64)); // cPtr aliases aPtr
  assert.throws(() => glue.pairwise_sq_dist_ptr(memBytes + 64, 0, 0, 2, 2, 2));
});

console.log(`\nbounds: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
