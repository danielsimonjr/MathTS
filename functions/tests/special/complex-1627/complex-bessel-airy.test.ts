/**
 * Differential tests for complex and scaled Bessel functions (J, Y, I, K, J0, J1, Y0, Y1,
 * besselJe/Ye/Ie/Ke, MATLAB scale flag) and complex/derivative Airy functions (airyAi,
 * airyBi, airyAiPrime, airyBiPrime, airy, airye) (GitHub issue #1627, rows 1-4, 27).
 *
 * Oracle: SciPy 1.18.1 (scipy.special.jv/yv/iv/kv/jve/yve/ive/kve/airy/airye) and
 * mpmath 1.3.0, pinned in `oracle-1627-ref.json`.
 */
import { describe, it, expect } from 'vitest';
import { Complex, BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import {
  besselJ,
  besselY,
  besselI,
  besselK,
  besselJ0,
  besselJ1,
  besselY0,
  besselY1,
  besselJe,
  besselYe,
  besselIe,
  besselKe,
  airyAi,
  airyBi,
  airyAiPrime,
  airyBiPrime,
  airy,
  airye,
} from '../../../src/index.js';
import oracle from './oracle-1627-ref.json';
import { assertCxClose, assertRealClose, expectCx, expectReal } from './helpers.js';

describe('#1627 complex & scaled Bessel functions (SciPy 1.18.1 / mpmath 1.3.0)', () => {
  it('complex besselJ/Y/I/K and scaled besselJe/Ye/Ie/Ke match SciPy across orders & quadrants', () => {
    for (const row of oracle.besselComplex) {
      const z = new Complex(row.z[0], row.z[1]);
      const tag = `(${row.nu}, ${row.z[0]}+${row.z[1]}i)`;
      assertCxClose(besselJ(row.nu, z), row.J, 1e-10, `besselJ${tag}`);
      assertCxClose(besselY(row.nu, z), row.Y, 1e-10, `besselY${tag}`);
      assertCxClose(besselI(row.nu, z), row.I, 1e-10, `besselI${tag}`);
      assertCxClose(besselK(row.nu, z), row.K, 1e-10, `besselK${tag}`);
      assertCxClose(besselJe(row.nu, z), row.Je, 1e-10, `besselJe${tag}`);
      assertCxClose(besselYe(row.nu, z), row.Ye, 1e-10, `besselYe${tag}`);
      assertCxClose(besselIe(row.nu, z), row.Ie, 1e-10, `besselIe${tag}`);
      assertCxClose(besselKe(row.nu, z), row.Ke, 1e-10, `besselKe${tag}`);
    }
  });

  it('complex besselJ0, besselJ1, besselY0, besselY1 agree with besselJ/Y', () => {
    const z0 = new Complex(1, 1);
    const r0 = oracle.besselComplex[0];
    const r1 = oracle.besselComplex[1];
    assertCxClose(besselJ0(z0), r0.J, 1e-10, 'besselJ0(1+i)');
    assertCxClose(besselY0(z0), r0.Y, 1e-10, 'besselY0(1+i)');
    assertCxClose(besselJ1(z0), r1.J, 1e-10, 'besselJ1(1+i)');
    assertCxClose(besselY1(z0), r1.Y, 1e-10, 'besselY1(1+i)');
  });

  it('real scaled besselJe/Ye/Ie/Ke and MATLAB 3rd scale argument match SciPy (incl. large x)', () => {
    for (const row of oracle.besselRealScaled) {
      const tag = `(${row.nu}, ${row.x})`;
      assertRealClose(besselJe(row.nu, row.x), row.Je, 1e-10, `besselJe${tag}`);
      assertRealClose(besselYe(row.nu, row.x), row.Ye, 1e-10, `besselYe${tag}`);
      assertRealClose(besselIe(row.nu, row.x), row.Ie, 1e-10, `besselIe${tag}`);
      assertRealClose(besselKe(row.nu, row.x), row.Ke, 1e-10, `besselKe${tag}`);

      // MATLAB 3rd argument scale=1 / true vs scale=0 / false
      assertRealClose(besselJ(row.nu, row.x, 1), row.Je, 1e-10, `besselJ scale=1 ${tag}`);
      assertRealClose(besselY(row.nu, row.x, true), row.Ye, 1e-10, `besselY scale=true ${tag}`);
      assertRealClose(besselI(row.nu, row.x, 1), row.Ie, 1e-10, `besselI scale=1 ${tag}`);
      assertRealClose(besselK(row.nu, row.x, true), row.Ke, 1e-10, `besselK scale=true ${tag}`);
    }
    // Scale = 0 / false matches unscaled
    assertRealClose(besselI(1, 2, 0), expectReal(besselI(1, 2)), 1e-14, 'besselI scale=0');
    assertRealClose(besselK(1, 2, false), expectReal(besselK(1, 2)), 1e-14, 'besselK scale=false');

    // Complex with MATLAB scale flag
    const z = new Complex(2, -1.5);
    const row2 = oracle.besselComplex[2];
    assertCxClose(besselI(2, z, 1), row2.Ie, 1e-10, 'besselI(2, z, 1)');
    assertCxClose(besselK(2, z, true), row2.Ke, 1e-10, 'besselK(2, z, true)');

    // Invalid scale throws RangeError; NaN scale returns NaN
    expect(() => besselI(0, 1, 2)).toThrow(RangeError);
    expect(Number.isNaN(expectReal(besselI(0, 1, NaN)))).toBe(true);
  });

  it('supports Float64Array, BigNumber, Fraction, and bigint real inputs on Bessel', () => {
    const xs = new Float64Array([1, 5, 20]);
    const ieArr = besselIe(0, xs);
    expect(ieArr).toBeInstanceOf(Float64Array);
    if (ieArr instanceof Float64Array) {
      expect(ieArr.length).toBe(3);
      assertRealClose(ieArr[1], expectReal(besselIe(0, 5)), 1e-13, 'besselIe array');
    }
    const keArr = besselKe(1, xs);
    expect(keArr).toBeInstanceOf(Float64Array);
    expect(typeof besselJ(1n, 2n)).toBe('number');
    expect(typeof besselI(new BigNumber(1), new BigNumber(2))).toBe('number');
    expect(typeof besselK(new Fraction(1, 2), new Fraction(3, 2))).toBe('number');
  });

  it('refuses a scaled Bessel order whose upward recurrence would not finish', () => {
    expect(Number.isFinite(besselJe(20, 5) as number)).toBe(true);
    const started = performance.now();
    expect(() => besselJe(2 ** 53, 2 ** 52)).toThrow(RangeError);
    expect(() => besselYe(2 ** 53, 2 ** 52)).toThrow(RangeError);
    expect(performance.now() - started).toBeLessThan(5_000);
  });
});

describe('#1627 Airy functions, derivatives, and complex/scaled 4-tuples (SciPy 1.18.1)', () => {
  it('real airyAi, airyBi, airyAiPrime, airyBiPrime, airy, and airye match SciPy', () => {
    for (const row of oracle.airyReal) {
      const tag = `(${row.x})`;
      const [eAi, eAip, eBi, eBip] = row.airy;
      assertRealClose(airyAi(row.x), eAi, 1e-10, `airyAi${tag}`, 1e-10);
      assertRealClose(airyAiPrime(row.x), eAip, 1e-10, `airyAiPrime${tag}`, 1e-10);
      assertRealClose(airyBi(row.x), eBi, 1e-10, `airyBi${tag}`, 1e-10);
      assertRealClose(airyBiPrime(row.x), eBip, 1e-10, `airyBiPrime${tag}`, 1e-10);

      const tup = airy(row.x);
      expect(Array.isArray(tup)).toBe(true);
      if (Array.isArray(tup)) {
        assertRealClose(tup[0], eAi, 1e-10, `airy[0]${tag}`, 1e-10);
        assertRealClose(tup[1], eAip, 1e-10, `airy[1]${tag}`, 1e-10);
        assertRealClose(tup[2], eBi, 1e-10, `airy[2]${tag}`, 1e-10);
        assertRealClose(tup[3], eBip, 1e-10, `airy[3]${tag}`, 1e-10);
      }

      const etup = airye(row.x);
      expect(Array.isArray(etup)).toBe(true);
      if (Array.isArray(etup)) {
        for (let j = 0; j < 4; j++) {
          const expVal = row.airye[j];
          if (expVal === null) {
            expect(Number.isNaN(expectReal(etup[j])), `airye[${j}]${tag} should be NaN`).toBe(true);
          } else {
            assertRealClose(etup[j], expVal, 1e-10, `airye[${j}]${tag}`, 1e-10);
          }
        }
      }
    }
  });

  it('complex airyAi, airyBi, airyAiPrime, airyBiPrime, airy, and airye match SciPy across C', () => {
    for (const row of oracle.airyComplex) {
      const z = new Complex(row.z[0], row.z[1]);
      const tag = `(${row.z[0]}+${row.z[1]}i)`;
      assertCxClose(airyAi(z), row.airy[0], 1e-10, `airyAi${tag}`, 1e-11);
      assertCxClose(airyAiPrime(z), row.airy[1], 1e-10, `airyAiPrime${tag}`, 1e-11);
      assertCxClose(airyBi(z), row.airy[2], 1e-10, `airyBi${tag}`, 1e-11);
      assertCxClose(airyBiPrime(z), row.airy[3], 1e-10, `airyBiPrime${tag}`, 1e-11);

      const tup = airy(z);
      const etup = airye(z);
      if (Array.isArray(tup) && Array.isArray(etup)) {
        for (let j = 0; j < 4; j++) {
          assertCxClose(tup[j], row.airy[j], 1e-10, `airy[${j}]${tag}`, 1e-11);
          assertCxClose(etup[j], row.airye[j], 1e-10, `airye[${j}]${tag}`, 1e-11);
        }
      }
    }
    // Wronskian identity Ai(z)Bi'(z) - Ai'(z)Bi(z) = 1/pi
    const z = new Complex(1.5, -0.7);
    const tup = airy(z);
    expect(Array.isArray(tup)).toBe(true);
    if (Array.isArray(tup)) {
      const ai = expectCx(tup[0]);
      const aip = expectCx(tup[1]);
      const bi = expectCx(tup[2]);
      const bip = expectCx(tup[3]);
      const wronskian = new Complex(ai.re, ai.im)
        .mul(new Complex(bip.re, bip.im))
        .sub(new Complex(aip.re, aip.im).mul(new Complex(bi.re, bi.im)));
      assertCxClose(wronskian, [1 / Math.PI, 0], 1e-11, 'Airy Wronskian');
    }
  });

  it('handles NaN, Infinity, Float64Array, BigNumber, and Fraction for Airy', () => {
    expect(Number.isNaN(expectReal(airyAiPrime(NaN)))).toBe(true);
    expect(Number.isNaN(expectReal(airyBiPrime(NaN)))).toBe(true);
    expect(Number.isNaN(expectCx(airyAi(new Complex(NaN, 0))).re)).toBe(true);
    expect(airyAiPrime(Infinity)).toBe(0);
    expect(airyBiPrime(Infinity)).toBe(Infinity);
    const arr = airyAiPrime(new Float64Array([0, 1]));
    expect(arr).toBeInstanceOf(Float64Array);
    expect(typeof airyAiPrime(new BigNumber(1))).toBe('number');
    expect(typeof airyBiPrime(new Fraction(1, 2))).toBe('number');
  });
});
