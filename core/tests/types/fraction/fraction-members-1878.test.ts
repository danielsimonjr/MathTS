import { describe, it, expect } from 'vitest';
import { Fraction } from '../../../src/index.js';

/**
 * #1878: the `Fraction` members `gcd`, `lcm`, `simplify(eps)` and `pow(fraction)`. Every result
 * is checked as an exact rational (numerator and denominator as bigints). The expected values
 * are worked by hand in the comments, and `simplify` is also checked against a brute-force
 * search over denominators.
 */
const q = (n: bigint | number, d: bigint | number = 1n): Fraction =>
  new Fraction(BigInt(n), BigInt(d));

function expectExact(actual: Fraction | null, n: bigint, d: bigint = 1n): void {
  expect(actual).not.toBeNull();
  expect([actual?.numerator, actual?.denominator]).toEqual([n, d]);
}

describe('Fraction#gcd and Fraction#lcm (#1878)', () => {
  it('gcd of rationals is the gcd of the numerators over the lcm of the denominators', () => {
    expectExact(q(3, 4).gcd(q(1, 6)), 1n, 12n); // gcd(3, 1) / lcm(4, 6) = 1/12
    expectExact(q(1, 2).gcd(q(1, 3)), 1n, 6n);
    expectExact(q(4).gcd(q(6)), 2n);
    expectExact(q(2, 3).gcd(q(4, 9)), 2n, 9n); // gcd(2, 4) / lcm(3, 9) = 2/9
    expectExact(q(-3, 4).gcd(q(1, 6)), 1n, 12n); // the gcd is not negative
    expectExact(q(0).gcd(q(-5, 7)), 5n, 7n);
    expectExact(q(0).gcd(q(0)), 0n);
    expectExact(q(3, 4).gcd(6n), 3n, 4n); // gcd(3, 6) / lcm(4, 1) = 3/4
  });

  it('each operand is an integer multiple of the gcd, and the gcd is the largest such', () => {
    const a = q(15, 28);
    const b = q(25, 42);
    const g = a.gcd(b); // gcd(15, 25) / lcm(28, 42) = 5/84
    expectExact(g, 5n, 84n);
    expect(a.divide(g).isInteger()).toBe(true); // 9
    expect(b.divide(g).isInteger()).toBe(true); // 10
  });

  it('lcm of rationals is the lcm of the numerators over the gcd of the denominators', () => {
    expectExact(q(3, 4).lcm(q(1, 6)), 3n, 2n); // lcm(3, 1) / gcd(4, 6) = 3/2
    expectExact(q(1, 2).lcm(q(1, 3)), 1n);
    expectExact(q(4).lcm(q(6)), 12n);
    expectExact(q(-3, 4).lcm(q(1, 6)), 3n, 2n);
    expectExact(q(0).lcm(q(5, 7)), 0n);
    // gcd * lcm = |a * b|
    const a = q(15, 28);
    const b = q(25, 42);
    expect(a.gcd(b).multiply(a.lcm(b)).equals(a.multiply(b).abs())).toBe(true);
  });
});

/** The fraction with the smallest denominator within `eps` of `x`, the closest on a tie: a brute-force oracle. */
function simplestWithin(x: Fraction, eps: Fraction): Fraction {
  for (let d = 1n; ; d++) {
    // the integer p closest to x * d
    const scaled = x.multiply(q(d));
    const p = scaled.round().numerator;
    const candidate = q(p, d);
    if (candidate.subtract(x).abs().lessThanOrEqual(eps)) return candidate;
  }
}

describe('Fraction#simplify(eps) (#1878)', () => {
  it('gives the fraction with the smallest denominator within eps', () => {
    expectExact(q(3333, 10000).simplify(0.01), 1n, 3n);
    // 415/93 = 4.46236...: 22/5 is 0.062 away; 58/13 is 1/1209 = 0.00083 away, and no
    // denominator below 13 comes within 0.001.
    expectExact(q(415, 93).simplify(0.001), 58n, 13n);
    expectExact(q(415, 93).simplify(0.1), 9n, 2n); // 4.5 is 0.0376 away
    expectExact(q(415, 93).simplify(0.5), 4n); // |4 - 4.46| = 0.46
    expectExact(q(-3333, 10000).simplify(0.01), -1n, 3n);
    expectExact(q(1, 1000).simplify(0.01), 0n); // 0 is within 0.01
    expectExact(q(355, 113).simplify(q(1, 100)), 22n, 7n); // pi-ish: 22/7 is 0.00126 away
  });

  it('the default eps is 0.001, and a value with no simpler neighbour is returned as is', () => {
    expectExact(q(3333, 10000).simplify(), 1n, 3n); // 1/3 is 3.3e-5 away
    const f = q(3, 4);
    expect(f.simplify()).toBe(f);
    expectExact(q(415, 93).simplify(0), 415n, 93n);
  });

  it('agrees with a brute-force search over denominators', () => {
    const values = [q(415, 93), q(-27, 19), q(31415, 10000), q(2, 7), q(1001, 1000), q(-5, 3)];
    const tolerances = [q(1, 2), q(1, 10), q(1, 100), q(1, 1000), q(1, 12345)];
    for (const x of values) {
      for (const eps of tolerances) {
        const got = x.simplify(eps);
        const want = simplestWithin(x, eps);
        expect([got.numerator, got.denominator], `${x} within ${eps}`).toEqual([
          want.numerator,
          want.denominator,
        ]);
      }
    }
  });

  it('refuses a negative eps', () => {
    expect(() => q(1, 3).simplify(-0.1)).toThrow(RangeError);
  });
});

describe('Fraction#pow with a Fraction exponent (#1878)', () => {
  it('is exact when the result is rational', () => {
    expectExact(q(9, 4).pow(q(1, 2)), 3n, 2n);
    expectExact(q(4, 9).pow(q(1, 2)), 2n, 3n);
    expectExact(q(8, 27).pow(q(2, 3)), 4n, 9n); // (2/3)^2
    expectExact(q(16, 81).pow(q(3, 4)), 8n, 27n); // (2/3)^3
    expectExact(q(4, 9).pow(q(-1, 2)), 3n, 2n);
    expectExact(q(5, 7).pow(q(3)), 125n, 343n); // an integer Fraction exponent
    expectExact(q(0).pow(q(1, 2)), 0n);
    expectExact(q(1).pow(q(7, 9)), 1n);
    expectExact(q(1024).pow(q(1, 10)), 2n);
  });

  it('is null when the power is not a rational number, as Fraction#log is', () => {
    expect(q(2).pow(q(1, 2))).toBeNull(); // sqrt 2
    expect(q(8, 9).pow(q(1, 2))).toBeNull(); // the numerator is not a square
    expect(q(4, 3).pow(q(1, 2))).toBeNull(); // the denominator is not a square
    // The principal power of a negative base with a non-integer exponent is not real:
    // (-8)^(1/3) is 1 + 1.732i.
    expect(q(-8, 27).pow(q(1, 3))).toBeNull();
    expectExact(q(-2, 3).pow(q(3)), -8n, 27n); // an integer exponent keeps the sign
  });

  it('a string exponent is read as a Fraction; an integer number exponent works as before', () => {
    expectExact(q(9, 4).pow('1/2' as unknown as Fraction), 3n, 2n);
    expectExact(q(2, 3).pow(2), 4n, 9n);
    expect(() => q(2, 3).pow(0.5)).toThrow(TypeError);
  });

  it('zero to a negative power is a division by zero', () => {
    expect(() => q(0).pow(q(-1, 2))).toThrow();
  });
});
