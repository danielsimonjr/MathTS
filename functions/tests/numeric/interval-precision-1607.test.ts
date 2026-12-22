/**
 * Tests for #1607 (NUMBERS-1) functions-layer exports:
 *   - intervalUnion, intervalIntersection, intervalMemberQ (SymPy 1.14.0 oracle)
 *   - CenteredInterval / centeredInterval / isInterval / isCenteredInterval (mpmath 1.3.0 iv oracle)
 *   - computeUncertainty (alias of propagateUncertainty)
 *   - re-exported core precision/machine/predicate/chop utilities from @danielsimonjr/mathts-functions
 *     including Matrix / DenseMatrix integration
 */

import { describe, it, expect } from 'vitest';
import oracle from '../../../core/tests/fixtures/numeric-precision-1607-ref.json';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  Interval,
  interval,
  isInterval,
  CenteredInterval,
  centeredInterval,
  isCenteredInterval,
  intervalUnion,
  intervalIntersection,
  intervalMemberQ,
  computeUncertainty,
  propagateUncertainty,
  machineEpsilon,
  machinePrecision,
  maxMachineNumber,
  minMachineNumber,
  maxNumber,
  minNumber,
  minPrecision,
  maxPrecision,
  maxExtraPrecision,
  precision,
  accuracy,
  setPrecision,
  setAccuracy,
  digits,
  inexactNumberQ,
  realValuedNumberQ,
  realExponent,
  numeratorDenominator,
  chop,
  matrix,
  bignumber,
  type IntervalInput,
} from '../../src/index.js';

function invalidAs<T>(val: unknown): T {
  return val as T;
}

describe('NUMBERS-1 (#1607): intervalUnion & intervalIntersection (SymPy 1.14.0 oracle)', () => {
  it('intervalUnion matches SymPy Union on overlapping, touching, unsorted, and multi-interval sets', () => {
    for (const row of oracle.intervalUnion) {
      const args: IntervalInput[] = row.inputs.map((group) =>
        group.length === 1
          ? interval(group[0]![0]!, group[0]![1]!)
          : group.map(([a, b]) => interval(a!, b!))
      );
      const got = intervalUnion(...args).map((iv) => [iv.lo, iv.hi]);
      expect(got).toEqual(row.expected);
    }

    expect(intervalUnion()).toEqual([]);
    expect(intervalUnion([])).toEqual([]);
    expect(
      intervalUnion(interval(-Infinity, 0), interval(0, Infinity)).map((iv) => [iv.lo, iv.hi])
    ).toEqual([[-Infinity, Infinity]]);
  });

  it('intervalIntersection matches SymPy Intersection on single, disjoint, touching, and union sets', () => {
    for (const row of oracle.intervalIntersection) {
      const args: IntervalInput[] = row.inputs.map((group) =>
        group.length === 1
          ? interval(group[0]![0]!, group[0]![1]!)
          : group.map(([a, b]) => interval(a!, b!))
      );
      const got = intervalIntersection(...args).map((iv) => [iv.lo, iv.hi]);
      expect(got).toEqual(row.expected);
    }

    expect(intervalIntersection()).toEqual([]);
    expect(intervalIntersection(interval(1, 5)).map((iv) => [iv.lo, iv.hi])).toEqual([[1, 5]]);
    expect(intervalIntersection([], interval(1, 5))).toEqual([]);
  });

  it('intervalMemberQ tests scalar membership and sub-interval/union containment', () => {
    const a = interval(1, 4);
    expect(intervalMemberQ(a, 1)).toBe(true);
    expect(intervalMemberQ(a, 2.5)).toBe(true);
    expect(intervalMemberQ(a, 4)).toBe(true);
    expect(intervalMemberQ(a, 0.999)).toBe(false);
    expect(intervalMemberQ(a, 4.001)).toBe(false);
    expect(intervalMemberQ(a, NaN)).toBe(false);
    expect(intervalMemberQ([], 1)).toBe(false);

    // Sub-interval containment
    expect(intervalMemberQ(a, interval(1.5, 3.5))).toBe(true);
    expect(intervalMemberQ(a, interval(1, 4))).toBe(true);
    expect(intervalMemberQ(a, interval(0.5, 3.5))).toBe(false);
    expect(intervalMemberQ(a, [])).toBe(true); // empty set is a subset of every set

    // Coalescing adjacent components before testing sub-interval containment
    const touching = [interval(1, 2), interval(2, 3)];
    expect(intervalMemberQ(touching, interval(1.5, 2.5))).toBe(true);
    expect(intervalMemberQ([interval(1, 2), interval(3, 4)], interval(1.5, 3.5))).toBe(false);

    // Union contained in union
    const host = [interval(0, 2), interval(4, 6)];
    expect(intervalMemberQ(host, [interval(0.5, 1.5), interval(4.5, 5.5)])).toBe(true);
    expect(intervalMemberQ(host, [interval(0.5, 1.5), interval(3.5, 5.5)])).toBe(false);
    expect(intervalMemberQ(host, 5)).toBe(true);
    expect(intervalMemberQ(host, 3)).toBe(false);

    // CenteredInterval interop with interval set functions
    const ci = centeredInterval(2, 1); // encloses [1, 3]
    expect(intervalMemberQ(ci, 1)).toBe(true);
    expect(intervalMemberQ(ci, 3)).toBe(true);
    expect(intervalMemberQ(ci, 3.5)).toBe(false);
    const inter = intervalIntersection(ci, interval(2, 5));
    expect(inter.length).toBe(1);
    expect(inter[0]!.lo).toBe(2);
    expect(inter[0]!.hi).toBeGreaterThanOrEqual(3);
  });

  it('rejects non-interval and NaN inputs cleanly', () => {
    expect(() => interval(NaN, 1)).toThrow(RangeError);
    expect(() => interval(1, NaN)).toThrow(RangeError);
    expect(() => interval(invalidAs<number>('1'), 2)).toThrow(TypeError);
    expect(() => intervalUnion(invalidAs<IntervalInput>(42))).toThrow(TypeError);
    expect(() => intervalIntersection(interval(1, 2), invalidAs<IntervalInput>('bad'))).toThrow(
      TypeError
    );
    expect(() => intervalMemberQ(invalidAs<IntervalInput>(null), 1)).toThrow(TypeError);
    expect(() => intervalMemberQ(interval(1, 2), invalidAs<number>('1.5'))).toThrow(TypeError);
  });
});

describe('NUMBERS-1 (#1607): CenteredInterval & mpmath.iv oracle', () => {
  it('constructs, validates, converts to/from Interval, and exposes guards', () => {
    const c = centeredInterval(10, 1);
    expect(isCenteredInterval(c)).toBe(true);
    expect(isCenteredInterval(interval(9, 11))).toBe(false);
    expect(isInterval(interval(9, 11))).toBe(true);
    expect(isInterval(c)).toBe(false);

    expect(c.center).toBe(10);
    expect(c.radius).toBe(1);
    expect(c.mid()).toBe(10);
    expect(c.width()).toBe(2);
    expect(c.lo).toBeLessThanOrEqual(9);
    expect(c.hi).toBeGreaterThanOrEqual(11);
    expect(c.contains(9)).toBe(true);
    expect(c.contains(11)).toBe(true);
    expect(c.contains(11.1)).toBe(false);

    // Default radius = 0 (degenerate point)
    const pt = centeredInterval(5);
    expect(pt.radius).toBe(0);
    expect(pt.toInterval().lo).toBe(5);
    expect(pt.toInterval().hi).toBe(5);

    // fromInterval round-trip encloses original interval
    const iv = interval(2, 6);
    const fromIv = CenteredInterval.fromInterval(iv);
    expect(fromIv.center).toBe(4);
    expect(fromIv.radius).toBe(2);
    expect(fromIv.lo).toBeLessThanOrEqual(iv.lo);
    expect(fromIv.hi).toBeGreaterThanOrEqual(iv.hi);

    // (-Inf, +Inf) round-trip
    const allReals = CenteredInterval.fromInterval(interval(-Infinity, Infinity));
    expect(allReals.center).toBe(0);
    expect(allReals.radius).toBe(Infinity);
    expect(allReals.toInterval().lo).toBe(-Infinity);
    expect(allReals.toInterval().hi).toBe(Infinity);

    // Validation errors
    expect(() => centeredInterval(1, -0.1)).toThrow(RangeError);
    expect(() => centeredInterval(NaN, 1)).toThrow(RangeError);
    expect(() => centeredInterval(1, NaN)).toThrow(RangeError);
    expect(() => centeredInterval(Infinity, Infinity)).toThrow(RangeError);
    expect(() => centeredInterval(invalidAs<number>('1'), 1)).toThrow(TypeError);
    expect(() => CenteredInterval.fromInterval(interval(0, Infinity))).toThrow(RangeError);
    expect(() => CenteredInterval.fromInterval(invalidAs<Interval>({}))).toThrow(TypeError);
  });

  it('arithmetic enclosures strictly contain mpmath 1.3.0 iv oracle bounds', () => {
    const a = centeredInterval(10, 1); // [9, 11]
    const b = centeredInterval(5, 2); // [3, 7]
    const c = centeredInterval(0.5, 1.5); // [-1, 2]
    const d = centeredInterval(2, 0.5); // [1.5, 2.5]

    const results: Record<string, CenteredInterval> = {
      add_10_1_5_2: a.add(b),
      sub_10_1_5_2: a.sub(b),
      mul_m1_2_3_7: c.mul(b),
      div_9_11_1p5_2p5: a.div(d),
      sqrt_3_7: b.sqrt(),
      exp_m1_1: centeredInterval(0, 1).exp(),
      log_1p5_2p5: d.log(),
      pow2_m1_2: c.pow(2),
    };

    for (const row of oracle.centeredIntervalOps) {
      const got = results[row.op]!;
      // Containment guarantee: outward-rounded bounds enclose the true mpmath.iv bounds
      expect(got.lo, `${row.op} lo containment`).toBeLessThanOrEqual(row.lo + 1e-14);
      expect(got.hi, `${row.op} hi containment`).toBeGreaterThanOrEqual(row.hi - 1e-14);
      // Tightness: within 1e-12 relative of mpmath.iv endpoints
      expect(Math.abs(got.lo - row.lo), `${row.op} lo tightness`).toBeLessThan(
        1e-12 * Math.max(1, Math.abs(row.lo))
      );
      expect(Math.abs(got.hi - row.hi), `${row.op} hi tightness`).toBeLessThan(
        1e-12 * Math.max(1, Math.abs(row.hi))
      );
    }

    expect(a.neg().center).toBe(-10);
    expect(a.neg().radius).toBe(1);
    expect(() => a.div(centeredInterval(0, 1))).toThrow();
  });
});

describe('NUMBERS-1 (#1607): computeUncertainty & functions re-export integration', () => {
  it('computeUncertainty aliases propagateUncertainty cleanly', () => {
    expect(computeUncertainty).toBe(propagateUncertainty);
    const res = computeUncertainty('x * y', { x: 3, y: 4 }, { x: 0.1, y: 0.2 });
    expect(res.value).toBe(12);
    expect(res.sigma).toBeCloseTo(Math.hypot(4 * 0.1, 3 * 0.2), 12);
  });

  it('re-exports core precision utilities and integrates with Matrix and DenseMatrix', () => {
    expect(machineEpsilon).toBe(Number.EPSILON);
    expect(machinePrecision).toBeCloseTo(15.954589770191003, 12);
    expect(maxMachineNumber).toBe(Number.MAX_VALUE);
    expect(minMachineNumber).toBe(2 ** -1022);
    expect(maxNumber.e).toBe(9.007e15);
    expect(minNumber.e).toBe(-9.007e15);
    expect(minPrecision).toBe(1);
    expect(maxPrecision).toBe(1e9);
    expect(maxExtraPrecision).toBe(10);
    expect(digits()).toBe(64);
    expect(inexactNumberQ(1.5)).toBe(true);
    expect(realValuedNumberQ(1.5)).toBe(true);
    expect(realExponent(100)).toBe(2);
    expect(numeratorDenominator(0.5)).toEqual([1n, 2n]);

    // Factory Matrix with chop, precision, accuracy, setPrecision, setAccuracy
    const m = matrix([
      [1e-14, 2.5],
      [-1e-12, 3.0],
    ]);
    const choppedFactory = chop(m);
    expect(choppedFactory.toArray()).toEqual([
      [0, 2.5],
      [0, 3],
    ]);
    expect(precision(m)).toBe(machinePrecision);
    expect(accuracy(m)).toBeCloseTo(machinePrecision - Math.log10(3), 12);

    const highPrecFactory = setPrecision(m, 20);
    expect(precision(highPrecFactory)).toBe(20);

    const accFactory = setAccuracy(matrix([[bignumber('1.23456')]]), 3);
    expect(accuracy(accFactory)).toBe(3);

    // Native float64 DenseMatrix with chop & setPrecision
    const dm = new DenseMatrix([
      [1e-15, 4.0],
      [-2.0, 1e-13],
    ]);
    const choppedDm = chop(dm);
    expect(choppedDm).toBeInstanceOf(DenseMatrix);
    expect(choppedDm.toArray()).toEqual([
      [0, 4],
      [-2, 0],
    ]);

    // Float64-backed DenseMatrix with BigNumber setPrecision returns nested array (never NaN corruption)
    const dmBig = setPrecision(dm, 10);
    expect(Array.isArray(dmBig)).toBe(true);
    expect(precision(dmBig)).toBe(10);
  });
});
