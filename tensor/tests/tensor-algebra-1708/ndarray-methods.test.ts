/**
 * Differential & contract tests for GitHub issue #1708 (TENSOR-2):
 * NumPy 2.5.5 ndarray properties & methods on Tensor and free functions.
 *
 * Oracle fixture: `tensor/tests/tensor-algebra-1708/tensor-algebra-1708-ref.json`
 * Regenerate with: `python3 tensor/tests/tensor-algebra-1708/tensor-algebra-1708-ref.py`
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  Tensor,
  all,
  any,
  argmax,
  argmin,
  argpartition,
  argsort,
  bool,
  choose,
  clip,
  complex128,
  complex64,
  compress,
  conjugate,
  float16,
  float32,
  idx,
  int16,
  int32,
  int64,
  int8,
  nonzero,
  partition,
  put,
  ravel,
  repeat,
  searchsorted,
  swapaxes,
  take,
  uint8,
  uint64,
  type NestedTensorValue,
} from '../../src/index';

interface EncodedComplex {
  readonly re: number | string;
  readonly im: number | string;
}

type EncodedValue = number | boolean | string | EncodedComplex | ReadonlyArray<EncodedValue>;

interface OracleFixture {
  readonly engines: { readonly numpy: string; readonly sympy: string };
  readonly transpose: Record<string, EncodedValue>;
  readonly boolReductions: Record<string, EncodedValue>;
  readonly argExtremum: Record<string, EncodedValue>;
  readonly sorting: Record<string, EncodedValue>;
  readonly elementwise: Record<string, EncodedValue>;
  readonly cumulativeAndStats: Record<string, EncodedValue>;
  readonly indexing: Record<string, EncodedValue>;
}

const here = dirname(fileURLToPath(import.meta.url));
const REF: OracleFixture = JSON.parse(
  readFileSync(join(here, 'tensor-algebra-1708-ref.json'), 'utf8')
);

function decodeNum(v: number | string): number {
  if (v === 'NaN') return NaN;
  if (v === 'Infinity') return Infinity;
  if (v === '-Infinity') return -Infinity;
  if (v === '-0') return -0;
  if (typeof v === 'number') return v;
  throw new Error(`Unexpected encoded scalar: ${v}`);
}

function expectMatchesOracle(
  actual: NestedTensorValue,
  expected: EncodedValue,
  relTol = 1e-12
): void {
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual)).toBe(true);
    const actArr = actual as NestedTensorValue[];
    expect(actArr.length).toBe(expected.length);
    for (let i = 0; i < expected.length; i++) {
      expectMatchesOracle(actArr[i]!, expected[i]!, relTol);
    }
    return;
  }
  if (typeof expected === 'boolean') {
    expect(actual).toBe(expected);
    return;
  }
  if (typeof expected === 'object' && expected !== null && 're' in expected && 'im' in expected) {
    expect(isComplex(actual)).toBe(true);
    const c = actual as Complex;
    expectScalarClose(c.re, decodeNum(expected.re), relTol);
    expectScalarClose(c.im, decodeNum(expected.im), relTol);
    return;
  }
  const expNum = decodeNum(expected as number | string);
  const actNum = typeof actual === 'bigint' ? Number(actual) : (actual as number);
  expectScalarClose(actNum, expNum, relTol);
}

function expectScalarClose(actual: number, expected: number, relTol: number): void {
  if (Number.isNaN(expected)) {
    expect(Number.isNaN(actual)).toBe(true);
    return;
  }
  if (!Number.isFinite(expected)) {
    expect(actual).toBe(expected);
    return;
  }
  if (expected === 0 && Object.is(expected, -0)) {
    expect(Object.is(actual, -0)).toBe(true);
    return;
  }
  const tol = Math.max(relTol * Math.abs(expected), 1e-12);
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tol);
}

const m23 = Tensor.fromArray([
  [1, 2, 3],
  [4, 5, 6],
]);
const t234 = Tensor.arange(1, 25).reshape([2, 3, 4]);
const mMix = Tensor.fromArray([
  [0, 2, -3],
  [4, 0, 6],
]);
const mNaN = Tensor.fromArray([
  [1, NaN, 3],
  [4, 5, NaN],
]);
const cA = complex128([
  [new Complex(1, 2), new Complex(3, -1)],
  [new Complex(0, 4), new Complex(-2, 1)],
]);

describe('ndarray properties (.T, .mT, .ndim, .size, .dtype, .astype, .real, .imag) (#1708)', () => {
  it('matches NumPy 2.5.5 oracle metadata', () => {
    expect(REF.engines.numpy).toBe('2.5.5');
    expect(REF.engines.sympy).toBe('1.14.0');
  });

  it('.T returns a zero-copy view reversing all axes and preserves axisLabels', () => {
    const labeled = new Tensor([2, 3], new Float64Array([1, 2, 3, 4, 5, 6]), [
      idx(2, 'i'),
      idx(3, 'j'),
    ]);
    const t = labeled.T;
    expect(t.shape).toEqual([3, 2]);
    expect(t.rawBuffer).toBe(labeled.rawBuffer);
    expect(t.axisLabels?.map((l) => l.name)).toEqual(['j', 'i']);
    expectMatchesOracle(m23.T.toArray(), REF.transpose.m23_T!);
    expectMatchesOracle(t234.T.toArray(), REF.transpose.t234_T!);
    // Rank-0 and rank-1 .T
    const s = Tensor.fromArray(7);
    expect(s.T.shape).toEqual([]);
    expect(s.T.item()).toBe(7);
    const v = Tensor.fromArray([1, 2, 3]);
    expect(v.T.toArray()).toEqual([1, 2, 3]);
  });

  it('.mT swaps the last two axes as a zero-copy view and throws for ndim < 2', () => {
    const mt = t234.mT;
    expect(mt.shape).toEqual([2, 4, 3]);
    expect(mt.rawBuffer).toBe(t234.rawBuffer);
    expectMatchesOracle(mt.toArray(), REF.transpose.t234_mT!);
    expectMatchesOracle(m23.mT.toArray(), REF.transpose.m23_T!);
    expect(() => Tensor.fromArray([1, 2, 3]).mT).toThrow(RangeError);
    expect(() => Tensor.fromArray(5).mT).toThrow(RangeError);
  });

  it('swapaxes swaps arbitrary positive/negative axes as a zero-copy view', () => {
    const sw = t234.swapaxes(0, 2);
    expect(sw.rawBuffer).toBe(t234.rawBuffer);
    expectMatchesOracle(sw.toArray(), REF.transpose.t234_swap_0_2!);
    expectMatchesOracle(swapaxes(t234, -3, -1).toArray(), REF.transpose.t234_swap_neg!);
    const labeled = new Tensor([2, 3], new Float64Array([1, 2, 3, 4, 5, 6]), [
      idx(2, 'a'),
      idx(3, 'b'),
    ]);
    expect(labeled.swapaxes(0, 1).axisLabels?.map((l) => l.name)).toEqual(['b', 'a']);
    expect(() => t234.swapaxes(5, 0)).toThrow(RangeError);
    expect(() => t234.swapaxes(0.5, 1)).toThrow(TypeError);
    expect(() => Reflect.apply(swapaxes, null, ['bad', 0, 1])).toThrow(TypeError);
  });

  it('preserves #1707 dtype, ndim, size, astype, real, imag contracts', () => {
    expect(t234.ndim).toBe(3);
    expect(t234.size).toBe(24);
    expect(t234.dtype).toBe('float64');
    expect(t234.astype('int32').dtype).toBe('int32');
    expect(cA.real().toArray()).toEqual([
      [1, 3],
      [0, -2],
    ]);
    expect(cA.imag().toArray()).toEqual([
      [2, -1],
      [4, 1],
    ]);
  });
});

describe('all & any boolean reductions (#1708)', () => {
  it('matches NumPy 2.5.5 across axes, keepDims, NaN truthiness, and empty tensors', () => {
    expect(mMix.all().dtype).toBe('bool');
    expectMatchesOracle(mMix.all().toArray(), REF.boolReductions.all_mix_global!);
    expectMatchesOracle(mMix.all(0).toArray(), REF.boolReductions.all_mix_axis0!);
    expectMatchesOracle(
      all(mMix, 1, { keepDims: true }).toArray(),
      REF.boolReductions.all_mix_axis1_keep!
    );
    expectMatchesOracle(mMix.any().toArray(), REF.boolReductions.any_mix_global!);
    expectMatchesOracle(any(mMix, 0).toArray(), REF.boolReductions.any_mix_axis0!);
    expectMatchesOracle(
      Tensor.fromArray([1, NaN, -2]).all().toArray(),
      REF.boolReductions.all_nan_truthy!
    );
    expectMatchesOracle(
      Tensor.fromArray([0, -0, NaN]).any().toArray(),
      REF.boolReductions.any_nan_truthy!
    );
    expectMatchesOracle(Tensor.zeros([0]).all().toArray(), REF.boolReductions.all_empty!);
    expectMatchesOracle(Tensor.zeros([0]).any().toArray(), REF.boolReductions.any_empty!);
  });

  it('supports negative axes, multi-axis, axisLabels, complex, bigint, and rejects invalid inputs', () => {
    const labeled = new Tensor([2, 3], new Float64Array([1, 2, 3, 4, 0, 6]), [
      idx(2, 'r'),
      idx(3, 'c'),
    ]);
    const r = labeled.all(-1);
    expect(r.toArray()).toEqual([true, false]);
    expect(r.axisLabels?.map((l) => l.name)).toEqual(['r']);
    expect(t234.all([0, 2]).toArray()).toEqual([true, true, true]);
    expect(
      complex128([new Complex(0, 0), new Complex(0, 1)])
        .any()
        .item()
    ).toBe(true);
    expect(int64([0n, 0n]).any().item()).toBe(false);
    expect(bool([true, true]).all().item()).toBe(true);
    expect(() => mMix.all([0, 0])).toThrow(RangeError);
    expect(() => mMix.all(5)).toThrow(RangeError);
    expect(() => Reflect.apply(all, null, [123])).toThrow(TypeError);
    expect(() => Reflect.apply(any, null, [null])).toThrow(TypeError);
  });
});

describe('argmax & argmin (#1708)', () => {
  it('matches NumPy 2.5.5 for flat, axis, keepDims, ties, NaN-wins, and complex', () => {
    expect(mMix.argmax().dtype).toBe('int32');
    expectMatchesOracle(mMix.argmax().toArray(), REF.argExtremum.argmax_flat!);
    expectMatchesOracle(mMix.argmin().toArray(), REF.argExtremum.argmin_flat!);
    expectMatchesOracle(argmax(mMix, 0).toArray(), REF.argExtremum.argmax_axis0!);
    expectMatchesOracle(
      argmin(mMix, 1, { keepDims: true }).toArray(),
      REF.argExtremum.argmin_axis1_keep!
    );
    expectMatchesOracle(mNaN.argmax().toArray(), REF.argExtremum.argmax_nan_flat!);
    expectMatchesOracle(mNaN.argmin().toArray(), REF.argExtremum.argmin_nan_flat!);
    expectMatchesOracle(mNaN.argmax(1).toArray(), REF.argExtremum.argmax_nan_axis1!);
    expectMatchesOracle(mNaN.argmin(0).toArray(), REF.argExtremum.argmin_nan_axis0!);
    expectMatchesOracle(
      Tensor.fromArray([2, 5, 5, 1, 5]).argmax().toArray(),
      REF.argExtremum.argmax_ties!
    );
    expectMatchesOracle(
      Tensor.fromArray([2, -3, -3, 1]).argmin().toArray(),
      REF.argExtremum.argmin_ties!
    );
    const cT = complex128([
      new Complex(1, 5),
      new Complex(2, 1),
      new Complex(2, 3),
      new Complex(2, 3),
    ]);
    expectMatchesOracle(cT.argmax().toArray(), REF.argExtremum.argmax_complex!);
    const cNaN = complex128([new Complex(1, 5), new Complex(1, NaN), new Complex(9, 0)]);
    expectMatchesOracle(cNaN.argmax().toArray(), REF.argExtremum.argmax_complex_nan!);
    expect(cNaN.argmin().item()).toBe(1);
  });

  it('handles keepDims on flat reduction, negative axis, views, int64, and throws on empty', () => {
    expect(mMix.argmax(undefined, { keepDims: true }).shape).toEqual([1, 1]);
    expect(mMix.argmax(-1).toArray()).toEqual([1, 2]);
    expect(m23.T.argmax(0).toArray()).toEqual([2, 2]);
    expect(int64([5n, -10n, 3n]).argmin().item()).toBe(1);
    expect(Tensor.fromArray([NaN, 1, 2]).argmax().item()).toBe(0);
    expect(() => Tensor.zeros([0]).argmax()).toThrow(RangeError);
    expect(() => Tensor.zeros([2, 0]).argmin(1)).toThrow(RangeError);
    expect(() => Reflect.apply(argmax, null, [42])).toThrow(TypeError);
    expect(() => Reflect.apply(argmin, null, [42])).toThrow(TypeError);
  });
});

describe('sort, argsort, partition, argpartition, searchsorted, nonzero (#1708)', () => {
  const vSort = Tensor.fromArray([3.5, -1.0, NaN, 2.0, 2.0, -0.0, 0.0, NaN, -5.0]);
  const cSort = complex128([
    new Complex(2, 1),
    new Complex(1, 5),
    new Complex(1, NaN),
    new Complex(NaN, 0),
    new Complex(NaN, NaN),
    new Complex(1, 2),
    new Complex(2, NaN),
    new Complex(NaN, -1),
  ]);

  it('sort and argsort match NumPy 2.5.5 stable ordering with NaN last (real & complex)', () => {
    expectMatchesOracle(vSort.sort().toArray(), REF.sorting.v_sort_sorted!);
    expectMatchesOracle(vSort.argsort().toArray(), REF.sorting.v_sort_argsort!);
    expectMatchesOracle(cSort.sort().toArray(), REF.sorting.c_sort_sorted!);
    expectMatchesOracle(
      argsort(cSort, -1, { kind: 'stable' }).toArray(),
      REF.sorting.c_sort_argsort!
    );
    expectMatchesOracle(mMix.sort(0).toArray(), REF.sorting.m_mix_sort_ax0!);
    expectMatchesOracle(mMix.argsort(1).toArray(), REF.sorting.m_mix_argsort_ax1!);
    expectMatchesOracle(mMix.argsort(null).toArray(), REF.sorting.m_mix_argsort_flat!);
    expect(mMix.sort(null).toArray()).toEqual([-3, 0, 0, 2, 4, 6]);
    // Rank-0 with axis=null vs default axis=-1
    expect(Tensor.fromArray(5).argsort(null).toArray()).toEqual([0]);
    expect(Tensor.fromArray(5).sort(null).toArray()).toEqual([5]);
    expect(() => Tensor.fromArray(5).argsort()).toThrow(RangeError);
    // Multi-dtype sort
    expect(int64([3n, -1n, 2n]).sort().toArray()).toEqual([-1n, 2n, 3n]);
    expect(bool([true, false, true, false]).sort().toArray()).toEqual([false, false, true, true]);
    expect(() => Reflect.apply(vSort.sort, vSort, [-1, { kind: 'bogus' }])).toThrow(TypeError);
  });

  it('partition and argpartition satisfy quickselect invariants for single, negative, and multi kth', () => {
    const p = Tensor.fromArray([7, 2, 5, 1, 9, 3, 6]);
    const p2 = partition(p, 2);
    const p2Arr = p2.toArray() as number[];
    const refP2 = REF.sorting.partition_1d_k2 as number[];
    expect(p2Arr[2]).toBe(refP2[2]);
    for (let i = 0; i < 2; i++) expect(p2Arr[i]!).toBeLessThanOrEqual(p2Arr[2]!);
    for (let i = 3; i < p2Arr.length; i++) expect(p2Arr[i]!).toBeGreaterThanOrEqual(p2Arr[2]!);

    const pMulti = p.partition([1, 4]);
    const pMultiArr = pMulti.toArray() as number[];
    const refMulti = REF.sorting.partition_multi_k as number[];
    expect(pMultiArr[1]).toBe(refMulti[1]);
    expect(pMultiArr[4]).toBe(refMulti[4]);
    expect(pMultiArr[0]!).toBeLessThanOrEqual(pMultiArr[1]!);
    for (let i = 2; i < 4; i++) {
      expect(pMultiArr[i]!).toBeGreaterThanOrEqual(pMultiArr[1]!);
      expect(pMultiArr[i]!).toBeLessThanOrEqual(pMultiArr[4]!);
    }
    for (let i = 5; i < pMultiArr.length; i++) {
      expect(pMultiArr[i]!).toBeGreaterThanOrEqual(pMultiArr[4]!);
    }

    const pNeg = Tensor.fromArray([7, 2, 5, 1, 9]).partition(-2);
    expect((pNeg.toArray() as number[])[3]).toBe((REF.sorting.partition_neg_k as number[])[3]);

    // argpartition matches partition
    const ap = argpartition(mMix, 1, 1);
    expect(ap.shape).toEqual([2, 3]);
    expect(ap.dtype).toBe('int32');
    const pm = mMix.partition(1, 1);
    expect(pm.get(0, 1)).toBe(0);
    expect(pm.get(1, 1)).toBe(4);
    expect(mMix.argpartition(2, null).shape).toEqual([6]);
    expect(mMix.partition(2, null).get(2)).toBe(0);

    expect(() => p.partition(10)).toThrow(RangeError);
    expect(() => p.argpartition(1.5)).toThrow(TypeError);
    expect(() => Reflect.apply(partition, null, ['bad', 0])).toThrow(TypeError);
  });

  it('searchsorted matches NumPy 2.5.5 for left/right, NaNs, 2-D queries, and sorter', () => {
    const base = Tensor.fromArray([1, 2, 2, 3, 5, NaN, NaN]);
    const q = Tensor.fromArray([
      [0, 2, 2.5],
      [5, 6, NaN],
    ]);
    expectMatchesOracle(base.searchsorted(q, 'left').toArray(), REF.sorting.searchsorted_left!);
    expectMatchesOracle(searchsorted(base, q, 'right').toArray(), REF.sorting.searchsorted_right!);
    expect(base.searchsorted(2, 'left').item()).toBe(1);
    expect(base.searchsorted(2, 'right').item()).toBe(3);

    const unsorted = Tensor.fromArray([40, 10, 30, 20, 20]);
    const sorter = unsorted.argsort();
    expectMatchesOracle(
      unsorted.searchsorted([5, 20, 35, 50], 'left', sorter).toArray(),
      REF.sorting.searchsorted_sorter_left!
    );
    expectMatchesOracle(
      unsorted.searchsorted([5, 20, 35, 50], 'right', sorter.toArray() as number[]).toArray(),
      REF.sorting.searchsorted_sorter_right!
    );

    expect(() => m23.searchsorted(1)).toThrow(RangeError);
    expect(() => Reflect.apply(base.searchsorted, base, [1, 'middle'])).toThrow(TypeError);
    expect(() => base.searchsorted(1, 'left', [0, 1])).toThrow(RangeError);
    expect(() => base.searchsorted(1, 'left', [0, 1, 2, 3, 4, 5, 99])).toThrow(RangeError);
  });

  it('nonzero matches NumPy 2.5.5 including NaN truthiness and throws on 0-D', () => {
    const nz = nonzero(mMix);
    const ref2d = REF.sorting.nonzero_2d as EncodedValue[];
    expect(nz.length).toBe(2);
    expect(nz[0]!.dtype).toBe('int32');
    expectMatchesOracle(nz[0]!.toArray(), ref2d[0]!);
    expectMatchesOracle(nz[1]!.toArray(), ref2d[1]!);

    const nzNaN = Tensor.fromArray([0, -0, NaN, 3]).nonzero();
    const refNaN = REF.sorting.nonzero_nan as EncodedValue[];
    expectMatchesOracle(nzNaN[0]!.toArray(), refNaN[0]!);

    expect(
      Tensor.zeros([2, 2])
        .nonzero()
        .map((t) => t.toArray())
    ).toEqual([[], []]);
    expect(() => Tensor.fromArray(5).nonzero()).toThrow(RangeError);
    expect(() => Reflect.apply(nonzero, null, [[1, 2]])).toThrow(TypeError);
  });
});

describe('clip, round, conj/conjugate (#1708)', () => {
  it('clip matches NumPy 2.5.5 for scalar, one-sided, min>max, NaN, and broadcasted Tensor bounds', () => {
    expectMatchesOracle(mMix.clip(-1, 4).toArray(), REF.elementwise.clip_both!);
    expectMatchesOracle(clip(mMix, 1, null).toArray(), REF.elementwise.clip_min_only!);
    expectMatchesOracle(mMix.clip(undefined, 2).toArray(), REF.elementwise.clip_max_only!);
    expectMatchesOracle(mMix.clip(5, 2).toArray(), REF.elementwise.clip_min_gt_max!);
    expectMatchesOracle(mNaN.clip(2, 4).toArray(), REF.elementwise.clip_nan!);
    expectMatchesOracle(
      m23.clip(Tensor.fromArray([[2], [5]]), Tensor.fromArray([2.5, 4.5, 5.5])).toArray(),
      REF.elementwise.clip_broadcast!
    );
    // Null/null returns independent copy
    const c = m23.clip(null, null);
    expect(c.toArray()).toEqual(m23.toArray());
    expect(c.rawBuffer).not.toBe(m23.rawBuffer);
    // Int dtype stays int with integer bounds, promotes with float bound
    expect(int32([1, 5, 10]).clip(2, 8).dtype).toBe('int32');
    expect(int32([1, 5, 10]).clip(2.5, 8).dtype).toBe('float64');
    expect(() => Reflect.apply(m23.clip, m23, ['bad', 5])).toThrow(TypeError);
  });

  it('round uses IEEE-754 half-to-even rounding across decimals and dtypes', () => {
    const rVals = Tensor.fromArray([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.14159, -3.14159]);
    const rBig = Tensor.fromArray([-135, -125, 125, 135, 1250, 1350]);
    expectMatchesOracle(rVals.round(0).toArray(), REF.elementwise.round_0!);
    expectMatchesOracle(rVals.round(2).toArray(), REF.elementwise.round_2!);
    expectMatchesOracle(rBig.round(-1).toArray(), REF.elementwise.round_neg1!);
    expectMatchesOracle(rBig.round(-2).toArray(), REF.elementwise.round_neg2!);

    const ri = int32([-135, -125, 125, 135]).round(-1);
    expect(ri.dtype).toBe('int32');
    expectMatchesOracle(ri.toArray(), REF.elementwise.round_int32_neg1!);

    const rc = complex128([new Complex(1.5, 2.5), new Complex(-0.5, -3.5)]).round();
    expect(rc.dtype).toBe('complex128');
    expectMatchesOracle(rc.toArray(), REF.elementwise.round_complex!);

    const rb = bool([true, false]).round();
    expect(rb.dtype).toBe('float16');
    expect(rb.toArray()).toEqual([1, 0]);

    // 64-bit bigint negative decimals exact half-to-even
    expect(int64([-135n, -125n, 125n, 135n]).round(-1).toArray()).toEqual([
      -140n,
      -120n,
      120n,
      140n,
    ]);
    // Non-finite preservation
    const nf = Tensor.fromArray([NaN, Infinity, -Infinity]).round();
    expect(Number.isNaN(nf.get(0) as number)).toBe(true);
    expect(nf.get(1)).toBe(Infinity);
    expect(nf.get(2)).toBe(-Infinity);
    expect(() => rVals.round(1.5)).toThrow(TypeError);
  });

  it('conj and conjugate negate imaginary parts for complex and clone real dtypes', () => {
    expectMatchesOracle(cA.conj().toArray(), REF.elementwise.conj_complex!);
    expectMatchesOracle(conjugate(cA).toArray(), REF.elementwise.conj_complex!);
    const c64 = complex64([new Complex(1.5, -2.5)]);
    expect(c64.conjugate().dtype).toBe('complex64');
    expect((c64.conjugate().get(0) as Complex).im).toBeCloseTo(2.5, 6);
    const rCopy = m23.conj();
    expect(rCopy.toArray()).toEqual(m23.toArray());
    expect(rCopy.rawBuffer).not.toBe(m23.rawBuffer);
    expect(() => Reflect.apply(conjugate, null, [5])).toThrow(TypeError);
  });
});

describe('cumsum, cumprod, var, std (#1708)', () => {
  it('cumsum and cumprod match NumPy 2.5.5 across axes and dtypes', () => {
    expectMatchesOracle(m23.cumsum().toArray(), REF.cumulativeAndStats.cumsum_flat!);
    expectMatchesOracle(m23.cumsum(0).toArray(), REF.cumulativeAndStats.cumsum_ax0!);
    expectMatchesOracle(m23.cumsum(-1).toArray(), REF.cumulativeAndStats.cumsum_ax1!);
    expectMatchesOracle(m23.cumprod().toArray(), REF.cumulativeAndStats.cumprod_flat!);
    expectMatchesOracle(m23.cumprod(0).toArray(), REF.cumulativeAndStats.cumprod_ax0!);
    expectMatchesOracle(m23.cumprod(1).toArray(), REF.cumulativeAndStats.cumprod_ax1!);
    expectMatchesOracle(cA.cumsum(1).toArray(), REF.cumulativeAndStats.cumsum_complex!);
    expectMatchesOracle(cA.cumprod(0).toArray(), REF.cumulativeAndStats.cumprod_complex!);

    // NumPy integer accumulation promotion rules
    expect(int8([100, 100]).cumsum().dtype).toBe('int64');
    expect(int8([100, 100]).cumsum().toArray()).toEqual([100n, 200n]);
    expect(uint8([200, 200]).cumsum().dtype).toBe('uint64');
    expect(uint8([200, 200]).cumsum().toArray()).toEqual([200n, 400n]);
    expect(bool([true, true, false]).cumsum().toArray()).toEqual([1n, 2n, 2n]);
    expect(int32([2, 3, 4]).cumprod(undefined, { dtype: 'float32' }).dtype).toBe('float32');
    expect(float16([1, 2, 3]).cumsum().dtype).toBe('float16');
    expect(Tensor.zeros([0]).cumsum().shape).toEqual([0]);
    expect(Tensor.zeros([2, 0]).cumprod(1).shape).toEqual([2, 0]);
  });

  it('var and std match NumPy 2.5.5 for ddof, multi-axis, keepDims, complex, and edge cases', () => {
    expectMatchesOracle(t234.var().toArray(), REF.cumulativeAndStats.var_global!);
    expectMatchesOracle(
      t234.var(undefined, { ddof: 1 }).toArray(),
      REF.cumulativeAndStats.var_ddof1!
    );
    expectMatchesOracle(t234.var(1).toArray(), REF.cumulativeAndStats.var_ax1!);
    expectMatchesOracle(
      t234.var([0, 2], { ddof: 1, keepDims: true }).toArray(),
      REF.cumulativeAndStats.var_axes_02_keep!
    );
    expectMatchesOracle(t234.std().toArray(), REF.cumulativeAndStats.std_global!);
    expectMatchesOracle(
      t234.std(undefined, { ddof: 1 }).toArray(),
      REF.cumulativeAndStats.std_ddof1!
    );
    expectMatchesOracle(t234.std(0).toArray(), REF.cumulativeAndStats.std_ax0!);

    // Complex var/std produce real float dtype
    const cv = cA.var();
    expect(cv.dtype).toBe('float64');
    expectMatchesOracle(cv.toArray(), REF.cumulativeAndStats.var_complex!);
    expectMatchesOracle(cA.std(1).toArray(), REF.cumulativeAndStats.std_complex_ax1!);
    expect(complex64([new Complex(1, 2), new Complex(3, 4)]).var().dtype).toBe('float32');
    expect(float32([1, 2, 3]).var().dtype).toBe('float32');
    expect(int16([1, 2, 3]).var().dtype).toBe('float64');
    // Edge cases: empty / ddof >= count -> NaN, negative ddof throws
    expect(Number.isNaN(Tensor.zeros([0]).var().item() as number)).toBe(true);
    expect(Number.isNaN(Tensor.fromArray([5]).var(undefined, { ddof: 1 }).item() as number)).toBe(
      true
    );
    expect(Number.isNaN(mNaN.var().item() as number)).toBe(true);
    expect(() => t234.var(undefined, { ddof: -1 })).toThrow(RangeError);
  });
});

describe('choose, compress, put, ravel, repeat, resize, squeeze, take (#1708)', () => {
  it('choose matches NumPy 2.5.5 with broadcasting and raise/wrap/clip modes', () => {
    const idxT = int32([
      [0, 1, 2],
      [2, 0, 1],
    ]);
    const choices = [
      [10, 20, 30],
      [40, 50, 60],
      [70, 80, 90],
    ];
    expectMatchesOracle(idxT.choose(choices).toArray(), REF.indexing.choose_raise!);
    // Tensor choices (leading axis indexes choice)
    const choiceTensor = Tensor.fromArray(choices);
    expectMatchesOracle(choose(idxT, choiceTensor).toArray(), REF.indexing.choose_raise!);
    expectMatchesOracle(
      int32([-1, 3, 2])
        .choose(
          [
            [10, 20, 30],
            [40, 50, 60],
          ],
          { mode: 'wrap' }
        )
        .toArray(),
      REF.indexing.choose_wrap!
    );
    expectMatchesOracle(
      int32([-5, 0, 9])
        .choose(
          [
            [10, 20, 30],
            [40, 50, 60],
          ],
          { mode: 'clip' }
        )
        .toArray(),
      REF.indexing.choose_clip!
    );
    expect(() =>
      int32([-1, 0]).choose([
        [10, 20],
        [30, 40],
      ])
    ).toThrow(RangeError);
    expect(() => int32([0]).choose([])).toThrow(RangeError);
    expect(() => Reflect.apply(choose, null, [idxT, choices, { mode: 'bad' }])).toThrow(TypeError);
  });

  it('compress matches NumPy 2.5.5 for flat, axis, bool Tensor condition, and trailing falses', () => {
    expectMatchesOracle(
      m23.compress([false, true, false, true, true]).toArray(),
      REF.indexing.compress_flat!
    );
    expectMatchesOracle(
      compress(m23, bool([true, false, true]), 1).toArray(),
      REF.indexing.compress_ax1!
    );
    expectMatchesOracle(
      m23.compress([false, true, false, false], 0).toArray(),
      REF.indexing.compress_ax0_trailing_false!
    );
    expect(() => m23.compress([true, false, true], 0)).toThrow(RangeError);
    expect(() => m23.compress(Tensor.zeros([2, 2]))).toThrow(RangeError);
    expect(() => Reflect.apply(compress, null, [m23, 'bad'])).toThrow(TypeError);
  });

  it('put mutates in place (contiguous & strided views) with cycling values and modes', () => {
    const a = Tensor.fromArray([10, 20, 30, 40, 50]);
    const ret = a.put([-1, 1, 3], [99, 88]);
    expect(ret).toBe(a);
    expectMatchesOracle(a.toArray(), REF.indexing.put_raise!);

    const b = Tensor.fromArray([10, 20, 30, 40]);
    put(b, [5, -6], [7, 8], 'wrap');
    expectMatchesOracle(b.toArray(), REF.indexing.put_wrap!);

    const c = Tensor.fromArray([10, 20, 30, 40]);
    c.put([-5, 10], [1, 9], 'clip');
    expectMatchesOracle(c.toArray(), REF.indexing.put_clip!);

    // Strided transposed view put mutates backing storage at logical C-order index
    const mat = Tensor.fromArray([
      [1, 2],
      [3, 4],
    ]);
    const view = mat.T; // logical [[1, 3], [2, 4]]
    view.put([1], [99]); // logical (0, 1) -> parent (1, 0)
    expect(mat.get(1, 0)).toBe(99);

    expect(() => Tensor.fromArray([1, 2]).put([5], [9])).toThrow(RangeError);
    expect(() => Tensor.fromArray([1, 2]).put([0], [])).toThrow(RangeError);
  });

  it('ravel returns zero-copy view for contiguous/1-D/0-D and copy for non-contiguous 2-D views', () => {
    const r = m23.ravel();
    expect(r.shape).toEqual([6]);
    expect(r.rawBuffer).toBe(m23.rawBuffer);
    expect(ravel(m23).toArray()).toEqual([1, 2, 3, 4, 5, 6]);

    // 0-D and 1-D sliced view
    expect(Tensor.fromArray(42).ravel().shape).toEqual([1]);
    const sliced1d = Tensor.arange(0, 10).slice([{ start: 1, stop: 9, step: 2 }]);
    const r1d = sliced1d.ravel();
    expect(r1d.rawBuffer).toBe(sliced1d.rawBuffer);
    expect(r1d.toArray()).toEqual([1, 3, 5, 7]);

    // Non-contiguous 2-D view copies in row-major logical order
    const tView = m23.T;
    const rt = tView.ravel();
    expect(rt.rawBuffer).not.toBe(tView.rawBuffer);
    expect(rt.toArray()).toEqual([1, 4, 2, 5, 3, 6]);
  });

  it('repeat matches NumPy 2.5.5 for scalar & vector repeats, flat and axis', () => {
    expectMatchesOracle(m23.repeat(2).toArray(), REF.indexing.repeat_flat_scalar!);
    expectMatchesOracle(repeat(m23, [2, 3], 0).toArray(), REF.indexing.repeat_ax0_vec!);
    expectMatchesOracle(m23.repeat(int32([1, 0, 2]), -1).toArray(), REF.indexing.repeat_ax1_vec!);
    expect(m23.repeat([2], 0).shape).toEqual([4, 3]);
    expect(() => m23.repeat(-1)).toThrow(RangeError);
    expect(() => m23.repeat([1, 2, 3], 0)).toThrow(RangeError);
    expect(() => Reflect.apply(repeat, null, [m23, 'bad'])).toThrow(TypeError);
  });

  it('resize matches NumPy np.resize cyclic data repetition and zero-fills empty source', () => {
    expectMatchesOracle(m23.resize([3, 3]).toArray(), REF.indexing.resize_larger!);
    expectMatchesOracle(m23.resize([2, 2]).toArray(), REF.indexing.resize_smaller!);
    expectMatchesOracle(Tensor.zeros([0]).resize([2, 2]).toArray(), REF.indexing.resize_empty_src!);
    expect(int32([1, 2]).resize([0, 3]).shape).toEqual([0, 3]);
    expect(() => m23.resize([-1, 2])).toThrow(RangeError);
    expect(() => Reflect.apply(m23.resize, m23, ['bad'])).toThrow(TypeError);
  });

  it('squeeze removes length-1 axes as a zero-copy view and validates explicit axes', () => {
    const a = Tensor.arange(0, 6).reshape([1, 2, 1, 3, 1]);
    const sqAll = a.squeeze();
    expect(sqAll.shape).toEqual([2, 3]);
    expect(sqAll.rawBuffer).toBe(a.rawBuffer);
    expect(a.squeeze([0, -1]).shape).toEqual([2, 1, 3]);
    expect(Tensor.ones([1, 1]).squeeze().shape).toEqual([]);
    expect(() => a.squeeze(1)).toThrow(RangeError);
    expect(() => a.squeeze(10)).toThrow(RangeError);
  });

  it('take matches NumPy 2.5.5 for arbitrary-rank indices, flat/axis, and modes', () => {
    expectMatchesOracle(
      m23
        .take([
          [0, -1],
          [2, 3],
        ])
        .toArray(),
      REF.indexing.take_flat_2d!
    );
    expectMatchesOracle(
      take(
        m23,
        int32([
          [2, 0],
          [1, -1],
        ]),
        1
      ).toArray(),
      REF.indexing.take_ax1_2d!
    );
    expectMatchesOracle(
      Tensor.fromArray([10, 20, 30]).take([-4, 5], undefined, { mode: 'wrap' }).toArray(),
      REF.indexing.take_wrap!
    );
    expectMatchesOracle(
      Tensor.fromArray([10, 20, 30]).take([-4, 5], undefined, { mode: 'clip' }).toArray(),
      REF.indexing.take_clip!
    );
    expect(m23.take(2).shape).toEqual([]);
    expect(m23.take(2).item()).toBe(3);
    expect(uint64([10n, 20n, 30n]).take([2, 0]).toArray()).toEqual([30n, 10n]);
    expect(() => Tensor.fromArray([10, 20]).take([5])).toThrow(RangeError);
    expect(() => Tensor.fromArray([10, 20]).take(1.5)).toThrow(TypeError);
  });
});
