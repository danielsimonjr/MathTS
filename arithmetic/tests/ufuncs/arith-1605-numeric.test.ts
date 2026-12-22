/**
 * Differential oracle & full-branch coverage tests for issue #1605 (ARITH-1):
 * float-bits, division/rounding, exp/log/real/power/angle/Bessel ufuncs, and floorDivide arrays.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { BigNumber, Complex, Dual, Fraction, Unit } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { denseOfSize } from '@danielsimonjr/mathts-matrix/internal';
import {
  floorDivide,
  copysign,
  signbit,
  ldexp,
  frexp,
  modf,
  nextafter,
  spacing,
  fmod,
  rem,
  divmod,
  idivide,
  quotient,
  rint,
  around,
  trunc,
  roundTo,
  floorTo,
  ceilTo,
  truncTo,
  integerPart,
  fractionalPart,
  mixedFractionParts,
  exp2,
  logaddexp,
  logaddexp2,
  reciprocal,
  reallog,
  realsqrt,
  realpow,
  ln0,
  fabs,
  realAbs,
  realSign,
  floatPower,
  hypotElementwise,
  i0,
  absArg,
  angle,
  realIfClose,
  vectorAngle,
} from '../../src/index.js';

interface SpecialFloat {
  special: 'NaN' | 'Inf' | '-Inf' | '-0';
  neg?: boolean;
}
type EncodedFloat = number | SpecialFloat;

const HERE = dirname(fileURLToPath(import.meta.url));
const FIXTURE = JSON.parse(readFileSync(join(HERE, 'arith-1605-oracle-ref.json'), 'utf8')) as {
  versions: Record<string, string>;
  copysign: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  signbit: { x: EncodedFloat; out: boolean }[];
  ldexp: { x: EncodedFloat; e: number; out: EncodedFloat }[];
  frexp: { x: EncodedFloat; m: EncodedFloat; e: number }[];
  modf: { x: EncodedFloat; frac: EncodedFloat; int: EncodedFloat }[];
  nextafter: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  spacing: { x: EncodedFloat; out: EncodedFloat }[];
  floorDivide: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  divmod: { a: EncodedFloat; b: EncodedFloat; q: EncodedFloat; r: EncodedFloat }[];
  fmod: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  rint: { x: EncodedFloat; out: EncodedFloat }[];
  around: { x: EncodedFloat; d: number; out: EncodedFloat }[];
  exp2: { x: EncodedFloat; out: EncodedFloat }[];
  logaddexp: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  logaddexp2: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  reciprocal: { x: EncodedFloat; out: EncodedFloat }[];
  floatPower: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  hypotElementwise: { a: EncodedFloat; b: EncodedFloat; out: EncodedFloat }[];
  i0: { x: EncodedFloat; np: EncodedFloat; scipy: EncodedFloat }[];
  angle: { re: number; im: number; rad: number; deg: number }[];
};

function decodeFloat(v: EncodedFloat): number {
  if (typeof v === 'number') return v;
  if (v.special === 'NaN') return NaN;
  if (v.special === 'Inf') return Infinity;
  if (v.special === '-Inf') return -Infinity;
  return -0;
}

function expectFloatMatch(actual: number, expected: EncodedFloat, relTol = 1e-12): void {
  const want = decodeFloat(expected);
  if (Number.isNaN(want)) {
    expect(Number.isNaN(actual)).toBe(true);
    return;
  }
  if (!Number.isFinite(want)) {
    expect(actual).toBe(want);
    return;
  }
  if (want === 0) {
    expect(Object.is(actual, want)).toBe(true);
    return;
  }
  if (relTol === 0) {
    expect(Object.is(actual, want)).toBe(true);
    return;
  }
  const diff = Math.abs(actual - want);
  expect(diff).toBeLessThanOrEqual(Math.max(relTol * Math.abs(want), 1e-15));
}

describe('oracle fixture metadata', () => {
  it('records pinned reference engine versions', () => {
    expect(FIXTURE.versions.numpy).toBe('2.5.5');
    expect(FIXTURE.versions.scipy).toBe('1.18.1');
    expect(FIXTURE.versions.sympy).toBe('1.14.0');
    expect(FIXTURE.versions.mpmath).toBe('1.3.0');
  });
});

describe('ufuncs broadcast and vector guards', () => {
  it('validates broadcast shape mismatches and vector type errors', () => {
    expect(() => divmod([[1, 2, 3]], [[1, 2]])).toThrow(RangeError);
    expect(vectorAngle(new Float32Array([1, 0]), new Float32Array([0, 1]))).toBeCloseTo(
      Math.PI / 2,
      6
    );
    expect(() => vectorAngle(42, [1, 0])).toThrow(TypeError);
    expect(() => vectorAngle([1, 'x'], [1, 0])).toThrow(TypeError);
  });
});

describe('IEEE-754 float-bit ufuncs (float-bits.ts)', () => {
  it('copysign matches NumPy 2.5.5 and supports rich types and collections', () => {
    for (const row of FIXTURE.copysign) {
      const a = decodeFloat(row.a);
      const b = decodeFloat(row.b);
      const got = copysign(a, b) as number;
      if (typeof row.out !== 'number' && row.out.special === 'NaN') {
        expect(Number.isNaN(got)).toBe(true);
      } else {
        expectFloatMatch(got, row.out, 0);
      }
    }
    expect(copysign(-5n, 2n)).toBe(5n);
    expect(copysign(5n, -2n)).toBe(-5n);
    expect((copysign(new BigNumber(-3), new BigNumber(2)) as BigNumber).toString()).toBe('3');
    expect((copysign(new BigNumber(3), new BigNumber(-2)) as BigNumber).toString()).toBe('-3');
    expect(
      (copysign(new Fraction(-3, 2), new Fraction(1, 2)) as Fraction).equals(new Fraction(3, 2))
    ).toBe(true);
    expect(
      (copysign(new Fraction(3, 2), new Fraction(-1, 2)) as Fraction).equals(new Fraction(-3, 2))
    ).toBe(true);
    expect(
      Array.from(copysign(new Float64Array([1, -2]), new Float64Array([-1, 1])) as Float64Array)
    ).toEqual([-1, 2]);
    expect(Array.from(copysign(new Float64Array([1, -2]), -1) as Float64Array)).toEqual([-1, -2]);
    expect(Array.from(copysign(-2, new Float64Array([1, -1])) as Float64Array)).toEqual([2, -2]);
    expect(copysign([[1], [-2]], [1, -1])).toEqual([
      [1, -1],
      [2, -2],
    ]);
    const dm = DenseMatrix.fromArray([
      [1, -2],
      [3, -4],
    ]);
    expect((copysign(dm, -1) as DenseMatrix).toArray()).toEqual([
      [-1, -2],
      [-3, -4],
    ]);
  });

  it('signbit matches NumPy 2.5.5 across all numeric and collection types', () => {
    for (const row of FIXTURE.signbit) {
      expect(signbit(decodeFloat(row.x))).toBe(row.out);
    }
    expect(signbit(-1n)).toBe(true);
    expect(signbit(0n)).toBe(false);
    expect(signbit(new BigNumber(-1))).toBe(true);
    expect(signbit(new BigNumber(1))).toBe(false);
    expect(signbit(new Fraction(-1, 2))).toBe(true);
    expect(signbit(new Fraction(1, 2))).toBe(false);
    expect(signbit(new Float64Array([-0, 0, -2, 3]))).toEqual([true, false, true, false]);
    expect(
      signbit([
        [-1, 2],
        [-0, 0],
      ])
    ).toEqual([
      [true, false],
      [true, false],
    ]);
    const dm = DenseMatrix.fromArray([[-1, 2]]);
    expect((signbit(dm) as { toArray(): unknown }).toArray()).toEqual([[true, false]]);
  });

  it('ldexp matches NumPy 2.5.5 including subnormals, extreme exponents, and collections', () => {
    for (const row of FIXTURE.ldexp) {
      expectFloatMatch(ldexp(decodeFloat(row.x), row.e) as number, row.out, 0);
    }
    expect(ldexp(0.5, 4n)).toBe(8);
    expect(ldexp(0.5, 0)).toBe(0.5);
    expect(ldexp(-1, 3000)).toBe(-Infinity);
    expect(ldexp(1, 3000)).toBe(Infinity);
    expect(Object.is(ldexp(-1, -3000), -0)).toBe(true);
    expect(Object.is(ldexp(1, -3000), 0)).toBe(true);
    expect(ldexp(0.5, NaN)).toBeNaN();
    expect(() => ldexp(1.5, 2.5)).toThrow(RangeError);
    expect(ldexp([0.5, 1], [3, 4])).toEqual([4, 16]);
    expect(Array.from(ldexp(new Float64Array([0.5, 1.5]), 2) as Float64Array)).toEqual([2, 6]);
  });

  it('frexp matches NumPy 2.5.5 on scalars, Float64Array, nested Array, and Matrix', () => {
    for (const row of FIXTURE.frexp) {
      const [m, e] = frexp(decodeFloat(row.x)) as [number, number];
      expectFloatMatch(m, row.m, 0);
      expect(e).toBe(row.e);
    }
    const [mf, ef] = frexp(new Float64Array([8, -0.5, 0])) as [Float64Array, Int32Array];
    expect(Array.from(mf)).toEqual([0.5, -0.5, 0]);
    expect(Array.from(ef)).toEqual([4, 0, 0]);
    expect(
      frexp([
        [8, 2],
        [4, 1],
      ])
    ).toEqual([
      [
        [0.5, 0.5],
        [0.5, 0.5],
      ],
      [
        [4, 2],
        [3, 1],
      ],
    ]);
    expect(frexp([])).toEqual([[], []]);
    const dm = DenseMatrix.fromArray([[8, 2]]);
    const [mm, em] = frexp(dm) as [DenseMatrix, DenseMatrix];
    expect(mm.toArray()).toEqual([[0.5, 0.5]]);
    expect(em.toArray()).toEqual([[4, 2]]);
    const boxed = denseOfSize([8, 2], [2]);
    const [bm, be] = frexp(boxed) as [{ toArray(): unknown }, { toArray(): unknown }];
    expect(bm.toArray()).toEqual([0.5, 0.5]);
    expect(be.toArray()).toEqual([4, 2]);
    const emptyDm = DenseMatrix.zeros(0, 2);
    const [em1, em2] = frexp(emptyDm) as [DenseMatrix, DenseMatrix];
    expect([em1.rows, em1.cols]).toEqual([0, 2]);
    expect([em2.rows, em2.cols]).toEqual([0, 2]);
    expect(() => frexp(['bad'])).toThrow(TypeError);
    expect(() => frexp(denseOfSize(['bad'], [1]))).toThrow(TypeError);
  });

  it('modf matches NumPy 2.5.5 including signed zeros and collections', () => {
    for (const row of FIXTURE.modf) {
      const [fr, ip] = modf(decodeFloat(row.x)) as [number, number];
      expectFloatMatch(fr, row.frac, 0);
      expectFloatMatch(ip, row.int, 0);
    }
    const [ff, fi] = modf(new Float64Array([2.5, -2.5])) as [Float64Array, Float64Array];
    expect(Array.from(ff)).toEqual([0.5, -0.5]);
    expect(Array.from(fi)).toEqual([2, -2]);
    expect(modf([[1.25, -3.5]])).toEqual([[[0.25, -0.5]], [[1, -3]]]);
    const dm = DenseMatrix.fromArray([[1.25, -3.5]]);
    const [mf, mi] = modf(dm) as [DenseMatrix, DenseMatrix];
    expect(mf.toArray()).toEqual([[0.25, -0.5]]);
    expect(mi.toArray()).toEqual([[1, -3]]);
    expect(() => modf(['bad'])).toThrow(TypeError);
    expect(() => modf(denseOfSize(['bad'], [1]))).toThrow(TypeError);
  });

  it('nextafter and spacing match NumPy 2.5.5 bit-for-bit', () => {
    for (const row of FIXTURE.nextafter) {
      expectFloatMatch(nextafter(decodeFloat(row.a), decodeFloat(row.b)) as number, row.out, 0);
    }
    expect(nextafter([1, 0], [2, -1])).toEqual([1 + Number.EPSILON, -Number.MIN_VALUE]);
    for (const row of FIXTURE.spacing) {
      expectFloatMatch(spacing(decodeFloat(row.x)) as number, row.out, 0);
    }
    expect(Array.from(spacing(new Float64Array([1, -1, 0])) as Float64Array)).toEqual([
      Number.EPSILON,
      -Number.EPSILON,
      Number.MIN_VALUE,
    ]);
    expect(spacing([1, 2])).toEqual([Number.EPSILON, 2 * Number.EPSILON]);
  });
});

describe('division, remainder, and rounding ufuncs', () => {
  it('floorDivide matches NumPy 2.5.5 and supports arrays, matrices, and mixed bigint/number', () => {
    for (const row of FIXTURE.floorDivide) {
      expectFloatMatch(floorDivide(decodeFloat(row.a), decodeFloat(row.b)) as number, row.out, 0);
    }
    expect(Object.is(floorDivide(0, Infinity), 0)).toBe(true);
    expect(floorDivide(7, 2n)).toBe(3n);
    expect(floorDivide(7.5, 2n)).toBe(3);
    expect(floorDivide(7n, 2)).toBe(3n);
    expect(floorDivide(7n, 2.5)).toBe(2);
    expect(floorDivide([7, -7, 7], 2)).toEqual([3, -4, 3]);
    expect(floorDivide(7, [2, -2])).toEqual([3, -4]);
    expect(floorDivide([[7], [-7]], [2, -2])).toEqual([
      [3, -4],
      [-4, 3],
    ]);
    expect(
      Array.from(floorDivide(new Float64Array([7, -7]), new Float64Array([2, 2])) as Float64Array)
    ).toEqual([3, -4]);
    expect((floorDivide(DenseMatrix.fromArray([[7, -7]]), 2) as DenseMatrix).toArray()).toEqual([
      [3, -4],
    ]);
    expect(
      (
        floorDivide(SparseMatrix.fromDense(DenseMatrix.fromArray([[7, 0]])), 2) as DenseMatrix
      ).toArray()
    ).toEqual([[3, 0]]);
  });

  it('fmod and rem match NumPy 2.5.5 and MATLAB conventions across all types', () => {
    for (const row of FIXTURE.fmod) {
      expectFloatMatch(fmod(decodeFloat(row.a), decodeFloat(row.b)) as number, row.out, 0);
      expectFloatMatch(rem(decodeFloat(row.a), decodeFloat(row.b)) as number, row.out, 0);
    }
    expect(fmod(-7n, 3n)).toBe(-1n);
    expect(rem(7n, -3n)).toBe(1n);
    expect(() => fmod(7n, 0n)).toThrow(RangeError);
    expect(
      (fmod(new Fraction(-7, 2), new Fraction(3, 2)) as Fraction).equals(new Fraction(-1, 2))
    ).toBe(true);
    expect(() => fmod(new Fraction(1), new Fraction(0))).toThrow(RangeError);
    expect((fmod(new BigNumber(-7), new BigNumber(3)) as BigNumber).toString()).toBe('-1');
    expect((fmod(new BigNumber(5), new BigNumber(Infinity)) as BigNumber).toString()).toBe('5');
    expect((fmod(new BigNumber(5), new BigNumber(0)) as BigNumber).isNaN()).toBe(true);
    expect(fmod([7, -7], 3)).toEqual([1, -1]);
    expect(rem([7, -7], [3, -3])).toEqual([1, -1]);
  });

  it('divmod matches NumPy 2.5.5 across scalars, collections, Float64Array, and Matrices', () => {
    for (const row of FIXTURE.divmod) {
      const [q, r] = divmod(decodeFloat(row.a), decodeFloat(row.b)) as [number, number];
      expectFloatMatch(q, row.q, 0);
      expectFloatMatch(r, row.r, 0);
    }
    expect(divmod(0, Infinity)).toEqual([0, 0]);
    expect(Object.is((divmod(0, -Infinity) as [number, number])[1], -0)).toBe(true);
    expect(divmod(-7n, 2n)).toEqual([-4n, 1n]);
    expect(divmod(7n, 2n)).toEqual([3n, 1n]);
    expect(() => divmod(7n, 0n)).toThrow(RangeError);
    const [fq, fr] = divmod(new Fraction(-7, 2), new Fraction(1, 1)) as [Fraction, Fraction];
    expect(fq.equals(new Fraction(-4))).toBe(true);
    expect(fr.equals(new Fraction(1, 2))).toBe(true);
    expect(() => divmod(new Fraction(1), new Fraction(0))).toThrow(RangeError);
    const [bq, br] = divmod(new BigNumber(-7), new BigNumber(2)) as [BigNumber, BigNumber];
    expect(bq.toString()).toBe('-4');
    expect(br.toString()).toBe('1');
    const [bq0, br0] = divmod(new BigNumber(7), new BigNumber(0)) as [BigNumber, BigNumber];
    expect(bq0.isFinite()).toBe(false);
    expect(br0.isNaN()).toBe(true);
    const [bq00, br00] = divmod(new BigNumber(0), new BigNumber(0)) as [BigNumber, BigNumber];
    expect(bq00.isNaN()).toBe(true);
    expect(br00.isNaN()).toBe(true);

    const [fq2, fr2] = divmod(new Float64Array([7, -7]), new Float64Array([2, 2])) as [
      Float64Array,
      Float64Array,
    ];
    expect(Array.from(fq2)).toEqual([3, -4]);
    expect(Array.from(fr2)).toEqual([1, 1]);
    expect(() => divmod(new Float64Array([1]), new Float64Array([1, 2]))).toThrow(RangeError);
    const [fq3, fr3] = divmod(new Float64Array([7, -7]), 2) as [Float64Array, Float64Array];
    expect(Array.from(fq3)).toEqual([3, -4]);
    expect(Array.from(fr3)).toEqual([1, 1]);
    const [fq4, fr4] = divmod(7, new Float64Array([2, -2])) as [Float64Array, Float64Array];
    expect(Array.from(fq4)).toEqual([3, -4]);
    expect(Array.from(fr4)).toEqual([1, -1]);

    expect(divmod([[7], [-7]], [2, -2])).toEqual([
      [
        [3, -4],
        [-4, 3],
      ],
      [
        [1, -1],
        [1, -1],
      ],
    ]);
    expect(divmod([7, -7], 2)).toEqual([
      [3, -4],
      [1, 1],
    ]);
    expect(divmod(7, [2, -2])).toEqual([
      [3, -4],
      [1, -1],
    ]);
    const dm = DenseMatrix.fromArray([[7, -7]]);
    const [mq, mr] = divmod(dm, 2) as [DenseMatrix, DenseMatrix];
    expect(mq.toArray()).toEqual([[3, -4]]);
    expect(mr.toArray()).toEqual([[1, 1]]);
    const [mq2, mr2] = divmod(dm, DenseMatrix.fromArray([[2, 2]])) as [DenseMatrix, DenseMatrix];
    expect(mq2.toArray()).toEqual([[3, -4]]);
    expect(mr2.toArray()).toEqual([[1, 1]]);
    const sm = SparseMatrix.fromDense(DenseMatrix.fromArray([[7, 2]]));
    const [sq, sr] = divmod(sm, 2) as [{ toArray(): unknown }, { toArray(): unknown }];
    expect(sq.toArray()).toEqual([[3, 1]]);
    expect(sr.toArray()).toEqual([[1, 0]]);
    const [eq1, eq2] = divmod(DenseMatrix.zeros(0, 2), 2) as [DenseMatrix, DenseMatrix];
    expect([eq1.rows, eq1.cols]).toEqual([0, 2]);
    expect([eq2.rows, eq2.cols]).toEqual([0, 2]);
  });

  it('idivide matches MATLAB fix/floor/ceil/round across all scalar and collection types', () => {
    expect(idivide(7, 2)).toBe(3);
    expect(idivide(-7, 2)).toBe(-3);
    expect(idivide(-7, 2, 'fix')).toBe(-3);
    expect(idivide(-7, 2, 'floor')).toBe(-4);
    expect(idivide(7, 2, 'ceil')).toBe(4);
    expect(idivide(-7, 2, 'ceil')).toBe(-3);
    expect(idivide(7, 2, 'round')).toBe(4);
    expect(idivide(-7, 2, 'round')).toBe(-4);
    expect(idivide(5, 2, 'round')).toBe(3);
    expect(idivide(0, 2, 'round')).toBe(0);
    expect(idivide(1, 0, 'round')).toBe(Infinity);
    expect(() => idivide(7, 2, 'bad')).toThrow(RangeError);

    expect(idivide(7n, 2n)).toBe(3n);
    expect(idivide(6n, 2n, 'ceil')).toBe(3n);
    expect(idivide(-7n, 2n, 'fix')).toBe(-3n);
    expect(idivide(-7n, 2n, 'floor')).toBe(-4n);
    expect(idivide(7n, 2n, 'floor')).toBe(3n);
    expect(idivide(7n, 2n, 'ceil')).toBe(4n);
    expect(idivide(-7n, 2n, 'ceil')).toBe(-3n);
    expect(idivide(7n, 2n, 'round')).toBe(4n);
    expect(idivide(-7n, 2n, 'round')).toBe(-4n);
    expect(idivide(7n, 3n, 'round')).toBe(2n);
    expect(() => idivide(7n, 0n)).toThrow(RangeError);

    expect((idivide(new Fraction(7), new Fraction(2)) as Fraction).equals(new Fraction(3))).toBe(
      true
    );
    expect(
      (idivide(new Fraction(-7), new Fraction(2), 'floor') as Fraction).equals(new Fraction(-4))
    ).toBe(true);
    expect(
      (idivide(new Fraction(7), new Fraction(2), 'ceil') as Fraction).equals(new Fraction(4))
    ).toBe(true);
    expect(
      (idivide(new Fraction(7), new Fraction(2), 'round') as Fraction).equals(new Fraction(4))
    ).toBe(true);
    expect(
      (idivide(new Fraction(-7), new Fraction(2), 'round') as Fraction).equals(new Fraction(-4))
    ).toBe(true);
    expect(() => idivide(new Fraction(1), new Fraction(0))).toThrow(RangeError);

    expect((idivide(new BigNumber(7), new BigNumber(2)) as BigNumber).toString()).toBe('3');
    expect((idivide(new BigNumber(-7), new BigNumber(2), 'floor') as BigNumber).toString()).toBe(
      '-4'
    );
    expect((idivide(new BigNumber(7), new BigNumber(2), 'ceil') as BigNumber).toString()).toBe('4');
    expect((idivide(new BigNumber(7), new BigNumber(2), 'round') as BigNumber).toString()).toBe(
      '4'
    );
    expect((idivide(new BigNumber(7), new BigNumber(0), 'round') as BigNumber).isFinite()).toBe(
      false
    );

    expect(
      Array.from(idivide(new Float64Array([7, -7]), new Float64Array([2, 2])) as Float64Array)
    ).toEqual([3, -3]);
    expect(
      Array.from(
        idivide(new Float64Array([7, -7]), new Float64Array([2, 2]), 'floor') as Float64Array
      )
    ).toEqual([3, -4]);
    expect(() => idivide(new Float64Array([1]), new Float64Array([1, 2]))).toThrow(RangeError);
    expect(Array.from(idivide(new Float64Array([7, -7]), 2) as Float64Array)).toEqual([3, -3]);
    expect(Array.from(idivide(new Float64Array([7, -7]), 2, 'ceil') as Float64Array)).toEqual([
      4, -3,
    ]);
    expect(Array.from(idivide(7, new Float64Array([2, -2])) as Float64Array)).toEqual([3, -3]);
    expect(Array.from(idivide(7, new Float64Array([2, -2]), 'round') as Float64Array)).toEqual([
      4, -4,
    ]);

    expect(idivide([7, -7], [2, 2])).toEqual([3, -3]);
    expect(idivide([7, -7], [2, 2], 'floor')).toEqual([3, -4]);
    expect(idivide([7, -7], 2)).toEqual([3, -3]);
    expect(idivide([7, -7], 2, 'ceil')).toEqual([4, -3]);
    expect(idivide(7, [2, -2])).toEqual([3, -3]);
    expect(idivide(7, [2, -2], 'floor')).toEqual([3, -4]);
  });

  it('quotient supports 2-arg and 3-arg offset Mathematica Quotient', () => {
    expect(quotient(17, 5)).toBe(3);
    expect(quotient(-17, 5)).toBe(-4);
    expect(quotient(17, 5, 3)).toBe(2);
    expect(quotient(5, 5, 1)).toBe(0);
    expect(quotient(17n, 5n)).toBe(3n);
    expect(quotient(-17n, 5n)).toBe(-4n);
    expect(quotient(17n, 5n, 3n)).toBe(2n);
    expect(() => quotient(17n, 0n)).toThrow(RangeError);
    expect((quotient(new Fraction(17), new Fraction(5)) as Fraction).equals(new Fraction(3))).toBe(
      true
    );
    expect(
      (quotient(new Fraction(17), new Fraction(5), new Fraction(3)) as Fraction).equals(
        new Fraction(2)
      )
    ).toBe(true);
    expect((quotient(new BigNumber(17), new BigNumber(5)) as BigNumber).toString()).toBe('3');
    expect(
      (quotient(new BigNumber(17), new BigNumber(5), new BigNumber(3)) as BigNumber).toString()
    ).toBe('2');
    expect(quotient([17, -17], 5)).toEqual([3, -4]);
  });

  it('rint, around, and trunc match NumPy 2.5.5 half-to-even and truncation rules', () => {
    for (const row of FIXTURE.rint) {
      expectFloatMatch(rint(decodeFloat(row.x)) as number, row.out, 0);
    }
    expect(rint(5n)).toBe(5n);
    expect((rint(new BigNumber('2.5')) as BigNumber).toString()).toBe('2');
    expect((rint(new BigNumber('3.5')) as BigNumber).toString()).toBe('4');
    expect((rint(new Fraction(5, 2)) as Fraction).equals(new Fraction(2))).toBe(true);
    expect((rint(new Fraction(7, 2)) as Fraction).equals(new Fraction(4))).toBe(true);
    expect((rint(new Fraction(1, 3)) as Fraction).equals(new Fraction(0))).toBe(true);
    expect((rint(new Fraction(2, 3)) as Fraction).equals(new Fraction(1))).toBe(true);
    expect((rint(new Complex(1.5, 2.5)) as Complex).equals(new Complex(2, 2))).toBe(true);
    expect(Array.from(rint(new Float64Array([0.5, 1.5, 2.5])) as Float64Array)).toEqual([0, 2, 2]);
    expect(rint([0.5, 1.5, 2.5])).toEqual([0, 2, 2]);

    for (const row of FIXTURE.around) {
      expectFloatMatch(around(decodeFloat(row.x), row.d) as number, row.out, 1e-14);
    }
    expect(around(2.5)).toBe(2);
    expect(around(2.5, 0)).toBe(2);
    expect(around(1.5, 400)).toBe(1.5);
    expect(around(1.5, 305)).toBe(1.5);
    expect(Object.is(around(-1.5, -400), -0)).toBe(true);
    expect(Object.is(around(1.5, -400), 0)).toBe(true);
    expect(Object.is(around(-0.001, 1), -0)).toBe(true);
    expect(Object.is(around(-1, -2), -0)).toBe(true);
    expect(around(1.5, NaN)).toBeNaN();
    expect(() => around(1.5, 0.5)).toThrow(TypeError);
    expect(around(125n)).toBe(125n);
    expect(around(125n, 2)).toBe(125n);
    expect(around(125n, -1)).toBe(120n);
    expect(around(135n, -1)).toBe(140n);
    expect(() => around(125n, 0.5)).toThrow(TypeError);
    expect((around(new BigNumber('2.5')) as BigNumber).toString()).toBe('2');
    expect((around(new BigNumber('1.25'), 1) as BigNumber).toString()).toBe('1.2');
    expect((around(new BigNumber('125'), -1) as BigNumber).toString()).toBe('120');
    expect((around(new BigNumber('1.5'), NaN) as BigNumber).isNaN()).toBe(true);
    expect(() => around(new BigNumber('1.5'), 0.5)).toThrow(TypeError);
    expect((around(new Fraction(5, 2)) as Fraction).equals(new Fraction(2))).toBe(true);
    expect((around(new Fraction(5, 2), 0) as Fraction).equals(new Fraction(2))).toBe(true);
    expect((around(new Fraction(125, 100), 1) as Fraction).equals(new Fraction(6, 5))).toBe(true);
    expect((around(new Fraction(125), -1) as Fraction).equals(new Fraction(120))).toBe(true);
    expect(() => around(new Fraction(5, 2), 0.5)).toThrow(TypeError);
    expect((around(new Complex(1.5, 2.5)) as Complex).equals(new Complex(2, 2))).toBe(true);
    expect((around(new Complex(1.25, 1.35), 1) as Complex).re).toBeCloseTo(1.2, 14);
    expect(Array.from(around(new Float64Array([1.5, 2.5])) as Float64Array)).toEqual([2, 2]);
    expect(Array.from(around(new Float64Array([1.25, 1.35]), 1) as Float64Array)).toEqual([
      1.2, 1.4,
    ]);
    expect(around([1.5, 2.5])).toEqual([2, 2]);
    expect(around([125, 135], -1)).toEqual([120, 140]);
    expect((around(DenseMatrix.fromArray([[125, 135]]), -1) as DenseMatrix).toArray()).toEqual([
      [120, 140],
    ]);

    expect(trunc(-2.9)).toBe(-2);
    expect(trunc(5n)).toBe(5n);
    expect((trunc(new BigNumber('-2.9')) as BigNumber).toString()).toBe('-2');
    expect((trunc(new Fraction(-7, 3)) as Fraction).equals(new Fraction(-2))).toBe(true);
    expect((trunc(new Complex(2.7, -3.8)) as Complex).equals(new Complex(2, -3))).toBe(true);
    expect(Array.from(trunc(new Float64Array([2.9, -2.9])) as Float64Array)).toEqual([2, -2]);
    expect(trunc([2.9, -2.9])).toEqual([2, -2]);
  });

  it('roundTo, floorTo, ceilTo, truncTo support Mathcad step and 1-arg/2-arg Unit rounding', () => {
    expect(roundTo(5.7)).toBe(6);
    expect(roundTo(5.7, 0.5)).toBe(5.5);
    expect(roundTo(5.75, 0.5)).toBe(6);
    expect(roundTo(-5.75, 0.5)).toBe(-6);
    expect(floorTo(5.7, 0.5)).toBe(5.5);
    expect(floorTo(-5.3, 0.5)).toBe(-5.5);
    expect(ceilTo(5.2, 0.5)).toBe(5.5);
    expect(ceilTo(-5.7, 0.5)).toBe(-5.5);
    expect(truncTo(5.7, 0.5)).toBe(5.5);
    expect(truncTo(-5.7, 0.5)).toBe(-5.5);
    // Edge cases: zero step, non-finite inputs, negative zero
    expect(roundTo(5, 0)).toBeNaN();
    expect(roundTo(NaN, 1)).toBeNaN();
    expect(roundTo(Infinity, 2)).toBe(Infinity);
    expect(floorTo(-5, Infinity)).toBe(-Infinity);
    expect(floorTo(5, Infinity)).toBe(0);
    expect(ceilTo(5, Infinity)).toBe(Infinity);
    expect(ceilTo(-5, Infinity)).toBe(0);
    expect(truncTo(5, Infinity)).toBe(0);
    expect(Object.is(truncTo(-0.2, 1), -0)).toBe(true);

    // BigNumber & Fraction
    expect((roundTo(new BigNumber('5.75')) as BigNumber).toString()).toBe('6');
    expect((roundTo(new BigNumber('5.75'), new BigNumber('0.5')) as BigNumber).toString()).toBe(
      '6'
    );
    expect((floorTo(new BigNumber('5.75'), new BigNumber('0.5')) as BigNumber).toString()).toBe(
      '5.5'
    );
    expect((ceilTo(new BigNumber('5.25'), new BigNumber('0.5')) as BigNumber).toString()).toBe(
      '5.5'
    );
    expect((truncTo(new BigNumber('-5.75'), new BigNumber('0.5')) as BigNumber).toString()).toBe(
      '-5.5'
    );
    expect((roundTo(new BigNumber('5'), new BigNumber('0')) as BigNumber).isNaN()).toBe(true);

    expect((roundTo(new Fraction(11, 2)) as Fraction).equals(new Fraction(6))).toBe(true);
    expect((roundTo(new Fraction(-11, 2)) as Fraction).equals(new Fraction(-6))).toBe(true);
    expect(
      (floorTo(new Fraction(11, 4), new Fraction(1, 2)) as Fraction).equals(new Fraction(5, 2))
    ).toBe(true);
    expect(
      (ceilTo(new Fraction(11, 4), new Fraction(1, 2)) as Fraction).equals(new Fraction(3))
    ).toBe(true);
    expect(
      (truncTo(new Fraction(-11, 4), new Fraction(1, 2)) as Fraction).equals(new Fraction(-5, 2))
    ).toBe(true);
    expect(() => floorTo(new Fraction(1), new Fraction(0))).toThrow(RangeError);

    // Unit 1-arg and 2-arg (Unit step and number step)
    const u = Unit.parse('5.7 m');
    expect((floorTo(u) as Unit).toString()).toBe('5 m');
    expect((ceilTo(u) as Unit).toString()).toBe('6 m');
    expect((roundTo(u) as Unit).toString()).toBe('6 m');
    expect((truncTo(Unit.parse('-5.7 m')) as Unit).toString()).toBe('-5 m');
    expect((floorTo(u, 0.5) as Unit).toString()).toBe('5.5 m');
    expect((floorTo(u, Unit.parse('50 cm')) as Unit).toString()).toBe('550 cm');
    expect((floorTo(u, Unit.parse('m')) as Unit).toString()).toBe('5 m');
    expect(() => floorTo(Unit.parse('m'))).toThrow(TypeError);
    expect(() => floorTo(Unit.parse('m'), Unit.parse('cm'))).toThrow(TypeError);
    expect(() => floorTo(u, Unit.parse('1 s'))).toThrow(/incompatible units/);

    // Collections
    expect(Array.from(roundTo(new Float64Array([1.4, 1.6])) as Float64Array)).toEqual([1, 2]);
    expect(floorTo([5.7, 3.2], 0.5)).toEqual([5.5, 3]);
    expect(ceilTo([5.2, 3.1])).toEqual([6, 4]);
  });

  it('integerPart, fractionalPart, and mixedFractionParts match Mathematica', () => {
    expect(integerPart(2.4)).toBe(2);
    expect(integerPart(-2.4)).toBe(-2);
    expect(integerPart(5n)).toBe(5n);
    expect((integerPart(new BigNumber('-2.4')) as BigNumber).toString()).toBe('-2');
    expect((integerPart(new Fraction(-7, 3)) as Fraction).equals(new Fraction(-2))).toBe(true);
    expect((integerPart(new Complex(2.4, -3.7)) as Complex).equals(new Complex(2, -3))).toBe(true);
    expect(Array.from(integerPart(new Float64Array([2.4, -2.4])) as Float64Array)).toEqual([2, -2]);
    expect(integerPart([2.4, -2.4])).toEqual([2, -2]);

    expect(fractionalPart(2.4) as number).toBeCloseTo(0.4, 14);
    expect(fractionalPart(-2.4) as number).toBeCloseTo(-0.4, 14);
    expect(fractionalPart(Infinity)).toBe(0);
    expect(fractionalPart(NaN)).toBeNaN();
    expect(fractionalPart(5n)).toBe(0n);
    expect((fractionalPart(new BigNumber('-2.4')) as BigNumber).toString()).toBe('-0.4');
    expect((fractionalPart(new Fraction(-7, 3)) as Fraction).equals(new Fraction(-1, 3))).toBe(
      true
    );
    const fc = fractionalPart(new Complex(2.5, -3.25)) as Complex;
    expect(fc.re).toBeCloseTo(0.5, 14);
    expect(fc.im).toBeCloseTo(-0.25, 14);
    expect(Array.from(fractionalPart(new Float64Array([2.5, -2.25])) as Float64Array)).toEqual([
      0.5, -0.25,
    ]);
    expect(fractionalPart([2.5, -2.25])).toEqual([0.5, -0.25]);

    expect(mixedFractionParts(2.5)).toEqual([2, 0.5]);
    expect(mixedFractionParts(-2.5)).toEqual([-2, -0.5]);
    expect(mixedFractionParts(5n)).toEqual([5n, 0n]);
    const [mbI, mbF] = mixedFractionParts(new BigNumber('-2.4')) as [BigNumber, BigNumber];
    expect(mbI.toString()).toBe('-2');
    expect(mbF.toString()).toBe('-0.4');
    const [mfI, mfF] = mixedFractionParts(new Fraction(-7, 3)) as [Fraction, Fraction];
    expect(mfI.equals(new Fraction(-2))).toBe(true);
    expect(mfF.equals(new Fraction(-1, 3))).toBe(true);
    const [mcI, mcF] = mixedFractionParts(new Complex(2.5, -3.25)) as [Complex, Complex];
    expect(mcI.equals(new Complex(2, -3))).toBe(true);
    expect(mcF.equals(new Complex(0.5, -0.25))).toBe(true);
    expect(mixedFractionParts([2.5, -1.5])).toEqual([
      [2, 0.5],
      [-1, -0.5],
    ]);
    const dm = DenseMatrix.fromArray([[2.5, -1.5]]);
    expect((mixedFractionParts(dm) as { toArray(): unknown }).toArray()).toEqual([
      [
        [2, 0.5],
        [-1, -0.5],
      ],
    ]);
  });
});

describe('exp, log, real-domain, power, Bessel, and angle ufuncs', () => {
  it('exp2 matches NumPy 2.5.5 and supports Complex, BigNumber, Fraction, Dual, collections', () => {
    for (const row of FIXTURE.exp2) {
      expectFloatMatch(exp2(decodeFloat(row.x)) as number, row.out, 1e-12);
    }
    expect(exp2(new Fraction(1, 2)) as number).toBeCloseTo(Math.SQRT2, 14);
    expect((exp2(new BigNumber(10)) as BigNumber).toString()).toBe('1024');
    const c = exp2(new Complex(1, 1)) as Complex;
    expect(c.re).toBeCloseTo(2 * Math.cos(Math.LN2), 13);
    expect(c.im).toBeCloseTo(2 * Math.sin(Math.LN2), 13);
    const d = exp2(Dual.variable(3)) as Dual;
    expect(d.value).toBe(8);
    expect(d.deriv).toBeCloseTo(8 * Math.LN2, 14);
    expect(Array.from(exp2(new Float64Array([0, 3])) as Float64Array)).toEqual([1, 8]);
    expect(exp2([0, 1, 2])).toEqual([1, 2, 4]);
  });

  it('logaddexp and logaddexp2 match NumPy 2.5.5 including overflow-safe & BigNumber paths', () => {
    for (const row of FIXTURE.logaddexp) {
      expectFloatMatch(logaddexp(decodeFloat(row.a), decodeFloat(row.b)) as number, row.out, 1e-12);
    }
    for (const row of FIXTURE.logaddexp2) {
      expectFloatMatch(
        logaddexp2(decodeFloat(row.a), decodeFloat(row.b)) as number,
        row.out,
        1e-12
      );
    }
    expect(
      Number((logaddexp(new BigNumber(1), new BigNumber(2)) as BigNumber).toString())
    ).toBeCloseTo(Math.log(Math.E + Math.E * Math.E), 12);
    expect((logaddexp(new BigNumber(2), new BigNumber(2)) as BigNumber).toNumber()).toBeCloseTo(
      2 + Math.LN2,
      12
    );
    expect(
      (logaddexp(new BigNumber(-Infinity), new BigNumber(-Infinity)) as BigNumber).toNumber()
    ).toBe(-Infinity);
    expect((logaddexp(new BigNumber(Infinity), new BigNumber(1)) as BigNumber).toNumber()).toBe(
      Infinity
    );
    expect((logaddexp(new BigNumber(1), new BigNumber(-Infinity)) as BigNumber).toNumber()).toBe(1);
    expect((logaddexp(new BigNumber(NaN), new BigNumber(1)) as BigNumber).isNaN()).toBe(true);

    expect((logaddexp2(new BigNumber(2), new BigNumber(2)) as BigNumber).toNumber()).toBeCloseTo(
      3,
      12
    );
    expect((logaddexp2(new BigNumber(1), new BigNumber(2)) as BigNumber).toNumber()).toBeCloseTo(
      Math.log2(6),
      12
    );
    expect(
      (logaddexp2(new BigNumber(-Infinity), new BigNumber(-Infinity)) as BigNumber).toNumber()
    ).toBe(-Infinity);
    expect((logaddexp2(new BigNumber(Infinity), new BigNumber(1)) as BigNumber).toNumber()).toBe(
      Infinity
    );
    expect((logaddexp2(new BigNumber(1), new BigNumber(-Infinity)) as BigNumber).toNumber()).toBe(
      1
    );
    expect((logaddexp2(new BigNumber(NaN), new BigNumber(1)) as BigNumber).isNaN()).toBe(true);

    expect(logaddexp([0, 1], [0, 1])).toEqual([Math.LN2, 1 + Math.LN2]);
    expect(logaddexp2([0, 1], [0, 1])).toEqual([1, 2]);
  });

  it('reciprocal matches NumPy 2.5.5 across all numeric types', () => {
    for (const row of FIXTURE.reciprocal) {
      expectFloatMatch(reciprocal(decodeFloat(row.x)) as number, row.out, 0);
    }
    expect((reciprocal(new Fraction(3, 4)) as Fraction).equals(new Fraction(4, 3))).toBe(true);
    expect((reciprocal(new BigNumber(4)) as BigNumber).toString()).toBe('0.25');
    expect((reciprocal(new Complex(0, 2)) as Complex).im).toBeCloseTo(-0.5, 14);
    const d = reciprocal(Dual.variable(2)) as Dual;
    expect(d.value).toBe(0.5);
    expect(d.deriv).toBe(-0.25);
    expect(Array.from(reciprocal(new Float64Array([2, 4])) as Float64Array)).toEqual([0.5, 0.25]);
    expect(reciprocal([2, 4])).toEqual([0.5, 0.25]);
  });

  it('reallog, realsqrt, realpow enforce real domain with RangeError and support collections', () => {
    expect(reallog(Math.E) as number).toBeCloseTo(1, 14);
    expect(reallog(0)).toBe(-Infinity);
    expect(reallog(NaN)).toBeNaN();
    expect(() => reallog(-1)).toThrow(RangeError);
    expect(reallog(new Fraction(1))).toBe(0);
    expect((reallog(new BigNumber(1)) as BigNumber).toString()).toBe('0');
    expect(() => reallog(new BigNumber(-1))).toThrow(RangeError);
    expect(Array.from(reallog(new Float64Array([1, Math.E])) as Float64Array)[1]).toBeCloseTo(
      1,
      14
    );
    expect(reallog([1, 1])).toEqual([0, 0]);

    expect(realsqrt(9)).toBe(3);
    expect(realsqrt(0)).toBe(0);
    expect(realsqrt(NaN)).toBeNaN();
    expect(() => realsqrt(-1)).toThrow(RangeError);
    expect(realsqrt(new Fraction(9, 4))).toBe(1.5);
    expect((realsqrt(new BigNumber(9)) as BigNumber).toString()).toBe('3');
    expect(() => realsqrt(new BigNumber(-4))).toThrow(RangeError);
    expect(Array.from(realsqrt(new Float64Array([4, 9])) as Float64Array)).toEqual([2, 3]);
    expect(realsqrt([4, 9])).toEqual([2, 3]);

    expect(realpow(-2, 3)).toBe(-8);
    expect(realpow(4, 0.5)).toBe(2);
    expect(realpow(NaN, 2)).toBeNaN();
    expect(realpow(2, NaN)).toBeNaN();
    expect(() => realpow(-2, 0.5)).toThrow(RangeError);
    expect(realpow(new Fraction(4), new Fraction(1, 2))).toBe(2);
    expect((realpow(new BigNumber(2), new BigNumber(3)) as BigNumber).toString()).toBe('8');
    expect((realpow(new BigNumber(NaN), new BigNumber(2)) as BigNumber).isNaN()).toBe(true);
    expect(() => realpow(new BigNumber(-2), new BigNumber('0.5'))).toThrow(RangeError);
    expect(realpow([2, -2], 3)).toEqual([8, -8]);
  });

  it('ln0, fabs, realAbs, realSign, floatPower, hypotElementwise, i0, absArg, angle, realIfClose', () => {
    // ln0
    expect(ln0(0)).toBe(0);
    expect(ln0(Math.E) as number).toBeCloseTo(1, 14);
    expect(ln0(-1)).toBeNaN();
    expect(ln0(new Fraction(1))).toBe(0);
    expect((ln0(new BigNumber(0)) as BigNumber).toString()).toBe('0');
    expect((ln0(new BigNumber(1)) as BigNumber).toString()).toBe('0');
    expect((ln0(new Complex(0, 0)) as Complex).equals(new Complex(0, 0))).toBe(true);
    expect((ln0(new Complex(Math.E, 0)) as Complex).re).toBeCloseTo(1, 14);
    expect(Array.from(ln0(new Float64Array([0, 1])) as Float64Array)).toEqual([0, 0]);
    expect(ln0([0, 1])).toEqual([0, 0]);

    // fabs, realAbs, realSign
    expect(fabs(-3.5)).toBe(3.5);
    expect(fabs(-5n)).toBe(5);
    expect((fabs(new Fraction(-3, 2)) as Fraction).equals(new Fraction(3, 2))).toBe(true);
    expect((fabs(new BigNumber('-3.5')) as BigNumber).toString()).toBe('3.5');
    expect(Array.from(fabs(new Float64Array([-1, 2])) as Float64Array)).toEqual([1, 2]);
    expect(fabs([-1, 2])).toEqual([1, 2]);
    expect(() => Reflect.apply(fabs, undefined, [new Complex(3, 4)])).toThrow(TypeError);

    expect(realAbs(-3.5)).toBe(3.5);
    expect(realAbs(-5n)).toBe(5n);
    expect(realAbs(5n)).toBe(5n);
    expect((realAbs(new Fraction(-3, 2)) as Fraction).equals(new Fraction(3, 2))).toBe(true);
    expect((realAbs(new BigNumber('-3.5')) as BigNumber).toString()).toBe('3.5');
    expect(realAbs(new Complex(-3, 0))).toBe(3);
    expect(() => realAbs(new Complex(3, 4))).toThrow(RangeError);
    expect(Array.from(realAbs(new Float64Array([-2, 3])) as Float64Array)).toEqual([2, 3]);
    expect(realAbs([-2, 3])).toEqual([2, 3]);

    expect(realSign(-3)).toBe(-1);
    expect(realSign(0)).toBe(0);
    expect(realSign(3)).toBe(1);
    expect(realSign(NaN)).toBeNaN();
    expect(realSign(-3n)).toBe(-1n);
    expect(realSign(0n)).toBe(0n);
    expect(realSign(3n)).toBe(1n);
    expect((realSign(new Fraction(-2, 3)) as Fraction).equals(new Fraction(-1))).toBe(true);
    expect((realSign(new Fraction(0)) as Fraction).equals(new Fraction(0))).toBe(true);
    expect((realSign(new Fraction(2, 3)) as Fraction).equals(new Fraction(1))).toBe(true);
    expect((realSign(new BigNumber(-2)) as BigNumber).toString()).toBe('-1');
    expect((realSign(new BigNumber(0)) as BigNumber).toString()).toBe('0');
    expect((realSign(new BigNumber(2)) as BigNumber).toString()).toBe('1');
    expect((realSign(new BigNumber(NaN)) as BigNumber).isNaN()).toBe(true);
    expect(realSign(new Complex(-2, 0))).toBe(-1);
    expect(() => realSign(new Complex(1, 2))).toThrow(RangeError);
    expect(Array.from(realSign(new Float64Array([-2, 0, 2])) as Float64Array)).toEqual([-1, 0, 1]);
    expect(realSign([-2, 0, 2])).toEqual([-1, 0, 1]);

    // floatPower
    for (const row of FIXTURE.floatPower) {
      expectFloatMatch(
        floatPower(decodeFloat(row.a), decodeFloat(row.b)) as number,
        row.out,
        1e-12
      );
    }
    expect(floatPower(2n, 3n)).toBe(8);
    expect(floatPower(new Fraction(4), new Fraction(1, 2))).toBe(2);
    expect(floatPower(new BigNumber(2), new BigNumber(3))).toBe(8);
    expect((floatPower(new Complex(0, 1), new Complex(2, 0)) as Complex).re).toBeCloseTo(-1, 14);
    expect((floatPower(new Complex(0, 1), 2) as Complex).re).toBeCloseTo(-1, 14);
    expect((floatPower(2, new Complex(1, 0)) as Complex).re).toBeCloseTo(2, 14);
    expect(floatPower([2, 3], [3, 2])).toEqual([8, 9]);

    // hypotElementwise
    for (const row of FIXTURE.hypotElementwise) {
      expectFloatMatch(
        hypotElementwise(decodeFloat(row.a), decodeFloat(row.b)) as number,
        row.out,
        1e-12
      );
    }
    expect((hypotElementwise(new BigNumber(3), new BigNumber(4)) as BigNumber).toString()).toBe(
      '5'
    );
    expect((hypotElementwise(new BigNumber(0), new BigNumber(0)) as BigNumber).toString()).toBe(
      '0'
    );
    expect(
      (hypotElementwise(new BigNumber(Infinity), new BigNumber(NaN)) as BigNumber).toNumber()
    ).toBe(Infinity);
    expect(
      (hypotElementwise(new BigNumber(NaN), new BigNumber(Infinity)) as BigNumber).toNumber()
    ).toBe(Infinity);
    expect((hypotElementwise(new BigNumber(NaN), new BigNumber(1)) as BigNumber).isNaN()).toBe(
      true
    );
    expect(
      (hypotElementwise(new BigNumber(1), new BigNumber(Infinity)) as BigNumber).toNumber()
    ).toBe(Infinity);
    expect(hypotElementwise([3, 5], [4, 12])).toEqual([5, 13]);

    // i0
    for (const row of FIXTURE.i0) {
      expectFloatMatch(i0(decodeFloat(row.x)) as number, row.scipy, 1e-12);
    }
    expect(i0(Infinity)).toBe(Infinity);
    expect(i0(-Infinity)).toBe(Infinity);
    expect(i0(new Fraction(0))).toBe(1);
    expect(i0(new BigNumber(1)) as number).toBeCloseTo(1.2660658777520082, 12);
    expect(Array.from(i0(new Float64Array([0, 1])) as Float64Array)[0]).toBe(1);
    expect((i0([0, 1]) as number[])[0]).toBe(1);

    // absArg
    expect(absArg(-3)).toEqual([3, Math.PI]);
    expect(absArg(3)).toEqual([3, 0]);
    expect(absArg(NaN)).toEqual([NaN, NaN]);
    expect(absArg(-4n)).toEqual([4, Math.PI]);
    expect(absArg(4n)).toEqual([4, 0]);
    expect(absArg(new Fraction(-3, 2))).toEqual([1.5, Math.PI]);
    expect(absArg(new Fraction(3, 2))).toEqual([1.5, 0]);
    expect(absArg(new BigNumber(-5))).toEqual([5, Math.PI]);
    const [am, aa] = absArg(new Complex(3, 4)) as [number, number];
    expect(am).toBeCloseTo(5, 14);
    expect(aa).toBeCloseTo(Math.atan2(4, 3), 14);
    expect(absArg([3, -3])).toEqual([
      [3, 0],
      [3, Math.PI],
    ]);
    expect((absArg(DenseMatrix.fromArray([[3, -3]])) as { toArray(): unknown }).toArray()).toEqual([
      [
        [3, 0],
        [3, Math.PI],
      ],
    ]);

    // angle (NumPy + Mathcad)
    for (const row of FIXTURE.angle) {
      expect(angle(new Complex(row.re, row.im)) as number).toBeCloseTo(row.rad, 13);
      expect(angle(new Complex(row.re, row.im), true) as number).toBeCloseTo(row.deg, 12);
      expect(angle(new Complex(row.re, row.im), { deg: true }) as number).toBeCloseTo(row.deg, 12);
    }
    expect(angle(-1)).toBeCloseTo(Math.PI, 14);
    expect(angle(-1, true)).toBeCloseTo(180, 12);
    expect(angle(NaN)).toBeNaN();
    expect(angle(new BigNumber(-1))).toBeCloseTo(Math.PI, 14);
    expect(angle(new BigNumber(-1), true)).toBeCloseTo(180, 12);
    expect(Array.from(angle(new Float64Array([1, -1])) as Float64Array)[1]).toBeCloseTo(
      Math.PI,
      14
    );
    expect(Array.from(angle(new Float64Array([1, -1]), true) as Float64Array)[1]).toBeCloseTo(
      180,
      12
    );
    expect(angle([1, -1])).toEqual([0, Math.PI]);
    expect(angle([1, -1], true)).toEqual([0, 180]);
    expect((angle(DenseMatrix.fromArray([[1, -1]])) as DenseMatrix).toArray()).toEqual([
      [0, Math.PI],
    ]);
    expect((angle(DenseMatrix.fromArray([[1, -1]]), true) as DenseMatrix).toArray()).toEqual([
      [0, 180],
    ]);
    // Mathcad angle(x, y) in [0, 2*pi)
    expect(angle(1, 0)).toBe(0);
    expect(angle(0, 1)).toBeCloseTo(Math.PI / 2, 14);
    expect(angle(-1, 0)).toBeCloseTo(Math.PI, 14);
    expect(angle(0, -1)).toBeCloseTo((3 * Math.PI) / 2, 14);
    expect(angle(1, -1)).toBeCloseTo((7 * Math.PI) / 4, 14);
    expect(angle(0, 0)).toBeNaN();
    expect(angle(NaN, 1)).toBeNaN();

    // realIfClose
    expect(realIfClose(5)).toBe(5);
    expect(realIfClose(5, 100)).toBe(5);
    expect(realIfClose(5, NaN)).toBeNaN();
    expect(realIfClose(new Complex(2, 1e-15))).toBe(2);
    expect(realIfClose(new Complex(2, 1e-10))).toBeInstanceOf(Complex);
    expect(realIfClose(new Complex(2, 1e-10), 1e-9)).toBe(2);
    expect(realIfClose(new Complex(2, 1e-15), -1)).toBeInstanceOf(Complex);
    expect((realIfClose(new Complex(2, 1e-15), NaN) as Complex).re).toBeNaN();
    expect(realIfClose([new Complex(1, 1e-15), 2])).toEqual([1, 2]);
    expect(
      (realIfClose([new Complex(1, 1e-15), new Complex(2, 1e-8)]) as unknown[])[1]
    ).toBeInstanceOf(Complex);
    expect(realIfClose([new Complex(1, 1e-10)], 1e-9)).toEqual([1]);
    expect(realIfClose([new Complex(1, 1e-15)], NaN)).toEqual([new Complex(1, 1e-15)]);
    const cm = denseOfSize([new Complex(1, 1e-15), 2], [2]);
    expect((realIfClose(cm) as { toArray(): unknown }).toArray()).toEqual([1, 2]);
    const cmBig = denseOfSize([new Complex(1, 1e-5)], [1]);
    expect(realIfClose(cmBig)).toBe(cmBig);
    expect((realIfClose(cmBig, 1e-4) as { toArray(): unknown }).toArray()).toEqual([1]);
  });
});
