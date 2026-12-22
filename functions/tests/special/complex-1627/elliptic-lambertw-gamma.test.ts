/**
 * Differential tests for elliptic integrals (m < 0, complex m, complete ellipticPi),
 * complex & multi-branch Lambert W, incomplete/scaled/upper gamma, betainc upper / betaincc,
 * and complex principal-branch loggamma (GitHub issue #1627, rows 8, 9, 14, 22, 26, 29, 31, 32, 36, 41, 56).
 *
 * Oracle: SciPy 1.18.1 and mpmath 1.3.0 (dps=40), pinned in `oracle-1627-ref.json`.
 */
import { describe, it, expect } from 'vitest';
import { Complex, BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import {
  ellipticK,
  ellipticE,
  ellipticPi,
  ellipticF,
  lambertW,
  gammainc,
  gammaincp,
  gammaUpper,
  igamma,
  betainc,
  betaincc,
  loggamma,
  gamma,
} from '../../../src/index.js';
import oracle from './oracle-1627-ref.json';
import { assertCxClose, assertRealClose, expectCx, expectReal } from './helpers.js';

describe('#1627 Elliptic K, E, complete Pi, and F (mpmath 1.3.0 / SciPy 1.18.1)', () => {
  it('ellipticK and ellipticE match mpmath for real m < 0 and m in [0, 1)', () => {
    for (const row of oracle.ellipticReal) {
      assertRealClose(ellipticK(row.m), row.K, 1e-12, `ellipticK(${row.m})`);
      assertRealClose(ellipticE(row.m), row.E, 1e-12, `ellipticE(${row.m})`);
    }
    // Edge values
    expect(ellipticK(1)).toBe(Infinity);
    expect(ellipticE(1)).toBe(1);
    expect(ellipticK(-Infinity)).toBe(0);
    expect(ellipticE(-Infinity)).toBe(Infinity);
    expect(Number.isNaN(expectReal(ellipticK(NaN)))).toBe(true);
    expect(Number.isNaN(expectReal(ellipticE(NaN)))).toBe(true);
    // Float64Array, BigNumber, Fraction, bigint
    const ms = new Float64Array([-1, -0.5, 0.5]);
    const ks = ellipticK(ms);
    expect(ks).toBeInstanceOf(Float64Array);
    if (ks instanceof Float64Array) {
      assertRealClose(ks[0], expectReal(ellipticK(-1)), 1e-13, 'ellipticK Float64Array');
    }
    expect(typeof ellipticK(new BigNumber(-0.5))).toBe('number');
    expect(typeof ellipticE(new Fraction(-1, 2))).toBe('number');
    expect(typeof ellipticK(-1n)).toBe('number');
  });

  it('complex ellipticK and ellipticE match mpmath across C', () => {
    for (const row of oracle.ellipticComplex) {
      const m = new Complex(row.m[0], row.m[1]);
      const tag = `(${row.m[0]}+${row.m[1]}i)`;
      assertCxClose(ellipticK(m), row.K, 1e-11, `ellipticK${tag}`);
      assertCxClose(ellipticE(m), row.E, 1e-11, `ellipticE${tag}`);
    }
    expect(Number.isNaN(expectCx(ellipticK(new Complex(NaN, 1))).re)).toBe(true);
    expect(Number.isNaN(expectCx(ellipticE(new Complex(NaN, 1))).re)).toBe(true);
  });

  it('complete 2-argument ellipticPi(n, m) matches mpmath (incl. m < 0 and n > 1 Cauchy PV)', () => {
    for (const row of oracle.ellipticPiComplete) {
      assertRealClose(ellipticPi(row.n, row.m), row.val, 1e-11, `ellipticPi(${row.n}, ${row.m})`);
    }
    // Pole at n = 1, m < 1
    expect(ellipticPi(1, 0.5)).toBe(Infinity);
    expect(Number.isNaN(expectReal(ellipticPi(NaN, 0.5)))).toBe(true);
    expect(Number.isNaN(expectReal(ellipticPi(0.5, 1.5)))).toBe(true);
    // Float64Array 2-arg form
    const out = ellipticPi(new Float64Array([0.5, -0.5]), new Float64Array([0.5, -0.5]));
    expect(out).toBeInstanceOf(Float64Array);
    // Incomplete F outside [0, pi/2]
    assertRealClose(ellipticF(3, 0.5), 3.5663200246807647, 1e-12, 'ellipticF(3, 0.5)');
  });
});

describe('#1627 Complex & multi-branch Lambert W (mpmath 1.3.0 / SciPy 1.18.1)', () => {
  it('lambertW(z, k) matches mpmath for branches k = -2..2 and satisfies W*exp(W) = z', () => {
    for (const row of oracle.lambertW) {
      const z = new Complex(row.z[0], row.z[1]);
      const actual = row.k === 0 ? lambertW(z) : lambertW(z, row.k);
      const tag = `lambertW(${row.z[0]}+${row.z[1]}i, ${row.k})`;
      assertCxClose(actual, row.val, 1e-11, tag);
      // Residual W*exp(W) = z
      const w = expectCx(actual, tag);
      const ew = new Complex(w.re, w.im).exp();
      const prod = new Complex(w.re, w.im).mul(ew);
      assertCxClose(prod, row.z, 1e-11, `${tag} residual`);
    }
    // Non-integer branch throws
    expect(() => lambertW(new Complex(1, 1), 0.5)).toThrow(RangeError);
    // Real branches preserved
    expect(typeof lambertW(new BigNumber(1))).toBe('number');
    expect(typeof lambertW(new Fraction(1, 2))).toBe('number');
    expect(typeof lambertW(1n)).toBe('number');
    expect(Number.isNaN(expectCx(lambertW(new Complex(NaN, 0))).re)).toBe(true);
  });
});

describe('#1627 Incomplete gamma tails/scaling, gammaUpper, igamma, betainc upper, loggamma', () => {
  it('loggamma matches SciPy principal branch on negative reals and complex C', () => {
    for (const row of oracle.loggamma) {
      const z = new Complex(row.z[0], row.z[1]);
      assertCxClose(loggamma(z), row.val, 1e-11, `loggamma(${row.z[0]}+${row.z[1]}i)`);
      if (row.z[1] === 0 && row.z[0] < 0) {
        // Real negative returns Complex principal branch matching scipy.special.loggamma
        assertCxClose(loggamma(row.z[0]), row.val, 1e-11, `loggamma(${row.z[0]})`);
      }
    }
    // Non-positive integer poles -> +Infinity
    expect(loggamma(0)).toBe(Infinity);
    expect(loggamma(-2)).toBe(Infinity);
    expect(Number.isNaN(expectReal(loggamma(NaN)))).toBe(true);
    // gamma(171.5) stays finite
    assertRealClose(gamma(171.5), 9.483367566824849e307, 1e-12, 'gamma(171.5)');
  });

  it('gammainc lower/upper/scaledlower/scaledupper and gammaUpper/igamma match mpmath', () => {
    for (const row of oracle.gammainc) {
      const tag = `(${row.a}, ${row.x})`;
      assertRealClose(gammainc(row.a, row.x), row.lower, 1e-11, `gammainc lower${tag}`);
      assertRealClose(gammainc(row.a, row.x, 'lower'), row.lower, 1e-11, `gammainc 'lower'${tag}`);
      assertRealClose(gammainc(row.a, row.x, 'upper'), row.upper, 1e-11, `gammainc 'upper'${tag}`);
      assertRealClose(gammaincp(row.a, row.x), row.upper, 1e-11, `gammaincp${tag}`);
      assertRealClose(
        gammainc(row.a, row.x, 'scaledlower'),
        row.scaledlower,
        1e-11,
        `gammainc 'scaledlower'${tag}`
      );
      assertRealClose(
        gammainc(row.a, row.x, 'scaledupper'),
        row.scaledupper,
        1e-11,
        `gammainc 'scaledupper'${tag}`
      );
      assertRealClose(gammaUpper(row.a, row.x), row.gammaUpper, 1e-11, `gammaUpper${tag}`);
      assertRealClose(igamma(row.a, row.x), row.gammaUpper, 1e-11, `igamma${tag}`);
    }
    for (const row of oracle.gammaUpperNonPos) {
      const tag = `(${row.a}, ${row.x})`;
      assertRealClose(gammaUpper(row.a, row.x), row.val, 1e-10, `gammaUpper nonpos${tag}`);
      assertRealClose(igamma(row.a, row.x), row.val, 1e-10, `igamma nonpos${tag}`);
    }
    expect(() => gammainc(2, 1, 'bogus')).toThrow(RangeError);
    expect(Number.isNaN(expectReal(gammaUpper(NaN, 1)))).toBe(true);
    expect(Number.isNaN(expectReal(gammaUpper(2, NaN)))).toBe(true);
    expect(Number.isNaN(expectReal(igamma(NaN, 1)))).toBe(true);
  });

  it('betainc upper tail and betaincc match SciPy', () => {
    for (const row of oracle.betainc) {
      const tag = `(${row.a}, ${row.b}, ${row.x})`;
      assertRealClose(betainc(row.a, row.b, row.x), row.lower, 1e-12, `betainc${tag}`);
      assertRealClose(
        betainc(row.a, row.b, row.x, 'lower'),
        row.lower,
        1e-12,
        `betainc lower${tag}`
      );
      assertRealClose(
        betainc(row.a, row.b, row.x, 'upper'),
        row.upper,
        1e-12,
        `betainc upper${tag}`
      );
      assertRealClose(betaincc(row.a, row.b, row.x), row.upper, 1e-12, `betaincc${tag}`);
    }
    expect(() => betainc(2, 3, 0.5, 'invalid')).toThrow(RangeError);
    expect(Number.isNaN(expectReal(betaincc(NaN, 3, 0.5)))).toBe(true);
  });
});
