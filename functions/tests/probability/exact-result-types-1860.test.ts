import { describe, it, expect } from 'vitest';
import {
  bernoulli,
  combinations,
  nthRoot,
  pow,
  unit,
  matrix,
  sparse,
  bignumber,
  fraction,
} from '@danielsimonjr/mathts-functions';
import { BigNumber, Fraction } from '@danielsimonjr/mathts-core';

/**
 * #1860 work package 2: an exact input keeps an exact result type. A bigint stays a bigint when the
 * result is an integer; a rational result of a bigint or a Fraction is an exact Fraction; a
 * BigNumber input gives a BigNumber at the configured precision. The reference values are exact
 * (the Bernoulli recurrence B_m = -1/(m+1) Σ_{k<m} C(m+1,k) B_k in Python `fractions`, SymPy
 * `bernoulli`, and the binomial coefficient in bigint).
 */

/** B_60, exact (Python `fractions` recurrence; SymPy `bernoulli(60)`). */
const B60 = new Fraction(-1215233140483755572040304994079820246041491n, 56786730n);

describe('#1860 bernoulli keeps the exact type', () => {
  it('a bigint index gives the exact Fraction', () => {
    const b2 = bernoulli(2n) as unknown;
    expect(b2 instanceof Fraction).toBe(true);
    expect((b2 as Fraction).equals(new Fraction(1n, 6n))).toBe(true);
    expect((bernoulli(0n) as Fraction).equals(new Fraction(1n, 1n))).toBe(true);
    expect((bernoulli(1n) as Fraction).equals(new Fraction(-1n, 2n))).toBe(true);
    expect((bernoulli(3n) as Fraction).equals(new Fraction(0n, 1n))).toBe(true);
    expect((bernoulli(20n) as Fraction).equals(new Fraction(-174611n, 330n))).toBe(true);
    expect((bernoulli(60n) as Fraction).equals(B60)).toBe(true);
  });

  it('a Fraction index gives the exact Fraction', () => {
    expect((bernoulli(fraction(4)) as Fraction).equals(new Fraction(-1n, 30n))).toBe(true);
    expect((bernoulli(fraction(60)) as Fraction).equals(B60)).toBe(true);
  });

  it('a BigNumber index gives the BigNumber of the exact value at the precision', () => {
    const b2 = bernoulli(bignumber(2)) as unknown;
    expect(b2 instanceof BigNumber).toBe(true);
    expect((b2 as BigNumber).equals(new BigNumber(1).div(6))).toBe(true);
    // The exact quotient rounded once to the 64 digits of the precision.
    const b60 = bernoulli(bignumber(60)) as BigNumber;
    expect(b60.toString()).toBe(
      '-21399949257225333665810744765191097.39267415116172387457421830769'
    );
  });

  it('an index that is not a non-negative integer is refused', () => {
    expect(() => bernoulli(-2n)).toThrow(RangeError);
    expect(() => bernoulli(fraction(5, 2))).toThrow(RangeError);
    expect(() => bernoulli(bignumber(2.5))).toThrow(RangeError);
  });

  it('a number index stays a number', () => {
    expect(bernoulli(2)).toBeCloseTo(1 / 6, 15);
  });
});

describe('#1860 combinations keeps the exact type', () => {
  it('two bigints give the exact bigint', () => {
    expect(combinations(6n, 4n)).toBe(15n);
    expect(combinations(100n, 50n)).toBe(100891344545564193334812497256n);
  });

  it('a Fraction gives the exact Fraction', () => {
    const r = combinations(fraction(6), fraction(4)) as unknown;
    expect(r instanceof Fraction).toBe(true);
    expect((r as Fraction).equals(new Fraction(15n, 1n))).toBe(true);
    expect((combinations(6n, fraction(4)) as Fraction).equals(new Fraction(15n, 1n))).toBe(true);
  });

  it('a number argument keeps the number result', () => {
    expect(combinations(6n, 4)).toBe(15);
    expect(combinations(6, 4n)).toBe(15);
  });
});

describe('#1860 nthRoot of a collection with a BigNumber root keeps BigNumber', () => {
  it('each element is the BigNumber root at the precision', () => {
    const r = nthRoot([1, 2], bignumber(2)) as BigNumber[];
    expect(r[0] instanceof BigNumber).toBe(true);
    expect(r[1].equals(new BigNumber(2).sqrt())).toBe(true);
    const m = nthRoot(matrix([8, 27]), bignumber(3)) as { toArray(): BigNumber[] };
    expect(m.toArray().map((x) => x.toString())).toEqual(['2', '3']);
    const s = nthRoot(
      sparse([
        [4, 0],
        [0, 9],
      ]),
      bignumber(2)
    ) as { toArray(): unknown[][] };
    const cells = s.toArray();
    expect((cells[0][0] as BigNumber).toString()).toBe('2');
    expect((cells[1][1] as BigNumber).toString()).toBe('3');
  });
});

describe('#1860 pow of a unit with a BigNumber exponent keeps BigNumber', () => {
  it('the value is the BigNumber power', () => {
    const r = pow(unit('2 m'), bignumber(2)) as { value: unknown; formatUnits(): string };
    expect(r.value instanceof BigNumber).toBe(true);
    expect((r.value as BigNumber).toString()).toBe('4');
    expect(r.formatUnits()).toBe('m^2');
  });
});
