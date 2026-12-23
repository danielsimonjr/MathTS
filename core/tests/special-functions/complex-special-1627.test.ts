/**
 * Direct unit tests for the complex special-function kernels in `core/src/special-functions/complex-domain/`
 * and extended negative-m elliptic integrals in `core/src/special-functions/elliptic.ts` (#1627).
 *
 * Imports directly from `../../src/special.js` so coverage instruments `core/src/`.
 */
import { describe, it, expect } from 'vitest';
import {
  cxLgamma,
  cxGamma,
  cxRgamma,
  cxDigamma,
  cxHurwitzZeta,
  cxZeta,
  wofzCx,
  erfCx,
  erfcCx,
  erfiCx,
  erfcxCx,
  dawsonCx,
  fresnelCx,
  gammaincScaledLowerScalar,
  gammaincScaledUpperScalar,
  gammaUpperScalar,
  besselJCx,
  besselYCx,
  besselICx,
  besselKCx,
  besselJeCx,
  besselYeCx,
  besselIeCx,
  besselKeCx,
  besselJeScalar,
  besselYeScalar,
  besselIeScalar,
  besselKeScalar,
  airyAiPrimeScalar,
  airyBiPrimeScalar,
  airyCx,
  airyeCx,
  ellipticKScalar,
  ellipticECompleteScalar,
  ellipticKCx,
  ellipticECx,
  ellipticPiCompleteScalar,
  lambertWCx,
} from '../../src/special.js';

function assertCxNear(
  actual: { re: number; im: number },
  expectedRe: number,
  expectedIm: number,
  tol = 1e-10
): void {
  const err = Math.hypot(actual.re - expectedRe, actual.im - expectedIm);
  const scale = Math.max(Math.hypot(expectedRe, expectedIm), 1e-13);
  expect(err / scale).toBeLessThanOrEqual(tol);
}

describe('core special-functions complex & extended kernels (#1627)', () => {
  it('cxLgamma, cxGamma, cxRgamma, cxDigamma, cxHurwitzZeta, cxZeta satisfy identities & edge cases', () => {
    // Gamma(1+i) = 0.498015668118356 - 0.154949828301811i
    assertCxNear(cxGamma({ re: 1, im: 1 }), 0.498015668118356, -0.1549498283018107, 1e-12);
    // 1 / Gamma(1+i) = rgamma(1+i)
    const g = cxGamma({ re: 1, im: 1 });
    const rg = cxRgamma({ re: 1, im: 1 });
    assertCxNear({ re: g.re * rg.re - g.im * rg.im, im: g.re * rg.im + g.im * rg.re }, 1, 0, 1e-12);
    // rgamma at non-positive integers = 0
    expect(cxRgamma({ re: 0, im: 0 })).toEqual({ re: 0, im: 0 });
    expect(cxRgamma({ re: -3, im: 0 })).toEqual({ re: 0, im: 0 });
    // lgamma(-2.5) = ln|Gamma(-2.5)| + i*pi * (-3)? SciPy: -0.05624371649767405 - 9.42477796076938i
    assertCxNear(cxLgamma({ re: -2.5, im: 0 }), -0.05624371649767405, -3 * Math.PI, 1e-11);
    // digamma(1) = -gamma_EM, digamma(z+1) - digamma(z) = 1/z
    assertCxNear(cxDigamma({ re: 1, im: 0 }), -0.5772156649015329, 0, 1e-12);
    const d1 = cxDigamma({ re: 1.5, im: 1 });
    const d2 = cxDigamma({ re: 2.5, im: 1 });
    assertCxNear(
      { re: d2.re - d1.re, im: d2.im - d1.im },
      1.5 / (1.5 * 1.5 + 1),
      -1 / (1.5 * 1.5 + 1),
      1e-11
    );
    // Hurwitz zeta(2, 1) = pi^2/6; zeta(0) = -0.5; zeta(-1) = -1/12
    assertCxNear(
      cxHurwitzZeta({ re: 2, im: 0 }, { re: 1, im: 0 }),
      (Math.PI * Math.PI) / 6,
      0,
      1e-11
    );
    assertCxNear(cxZeta({ re: 0, im: 0 }), -0.5, 0, 1e-11);
    assertCxNear(cxZeta({ re: -1, im: 0 }), -1 / 12, 0, 1e-11);
    // Non-finite guards return promptly without looping
    expect(Number.isNaN(cxLgamma({ re: NaN, im: 0 }).re)).toBe(true);
    expect(cxDigamma({ re: Infinity, im: 0 }).re).toBe(Infinity);
    expect(Number.isNaN(cxHurwitzZeta({ re: Infinity, im: 0 }, { re: 1, im: 0 }).re)).toBe(true);
  });

  it('Faddeeva, error, Dawson, and Fresnel complex kernels satisfy identities', () => {
    const z = { re: 1.2, im: -0.7 };
    const e = erfCx(z);
    const ec = erfcCx(z);
    assertCxNear({ re: e.re + ec.re, im: e.im + ec.im }, 1, 0, 1e-13);
    assertCxNear(wofzCx({ re: 0, im: 0 }), 1, 0, 1e-14);
    // erfi(z) = -i * erf(i*z)
    const ei = erfiCx(z);
    const eiz = erfCx({ re: -z.im, im: z.re });
    assertCxNear(ei, eiz.im, -eiz.re, 1e-12);
    // erfcx(z) = w(i*z)
    assertCxNear(
      erfcxCx(z),
      wofzCx({ re: -z.im, im: z.re }).re,
      wofzCx({ re: -z.im, im: z.re }).im,
      1e-12
    );
    // dawson(0) = 0
    assertCxNear(dawsonCx({ re: 0, im: 0 }), 0, 0, 1e-14);
    // fresnel(0) = [0, 0]
    const [fc, fs] = fresnelCx({ re: 0, im: 0 });
    assertCxNear(fc, 0, 0, 1e-14);
    assertCxNear(fs, 0, 0, 1e-14);
    // Non-finite
    expect(Number.isNaN(wofzCx({ re: NaN, im: 0 }).re)).toBe(true);
  });

  it('incomplete gamma scaled and gammaUpper (including a <= 0 and non-finite guards)', () => {
    expect(gammaincScaledLowerScalar(2, 1)).toBeCloseTo(0.26424111765711533 * 2 * Math.E, 10);
    expect(gammaincScaledUpperScalar(2, 1)).toBeCloseTo(0.7357588823428847 * 2 * Math.E, 10);
    expect(gammaUpperScalar(1, 2)).toBeCloseTo(Math.exp(-2), 12);
    expect(gammaUpperScalar(0, 1)).toBeCloseTo(0.2193839343955203, 11);
    expect(gammaUpperScalar(-1, 1)).toBeCloseTo(Math.exp(-1) - 0.2193839343955203, 11);
    expect(gammaUpperScalar(-Infinity, 1)).toBe(0);
    expect(Number.isNaN(gammaUpperScalar(NaN, 1))).toBe(true);
  });

  it('complex & scaled Bessel, Airy, elliptic, and Lambert W kernels work across regimes', () => {
    // Bessel Wronskian I_v(z)K_{v+1}(z) + I_{v+1}(z)K_v(z) = 1/z
    const z = { re: 2.0, im: 1.5 };
    const i0 = besselICx({ re: 0.5, im: 0 }, z);
    const i1 = besselICx({ re: 1.5, im: 0 }, z);
    const k0 = besselKCx({ re: 0.5, im: 0 }, z);
    const k1 = besselKCx({ re: 1.5, im: 0 }, z);
    const wrRe = i0.re * k1.re - i0.im * k1.im + (i1.re * k0.re - i1.im * k0.im);
    const wrIm = i0.re * k1.im + i0.im * k1.re + (i1.re * k0.im + i1.im * k0.re);
    const invRe = z.re / (z.re * z.re + z.im * z.im);
    const invIm = -z.im / (z.re * z.re + z.im * z.im);
    assertCxNear({ re: wrRe, im: wrIm }, invRe, invIm, 1e-11);

    // Real scaled Bessel at large x doesn't overflow/underflow
    expect(besselIeScalar(0, 200)).toBeCloseTo(1 / Math.sqrt(400 * Math.PI), 3);
    expect(besselKeScalar(0, 200)).toBeCloseTo(Math.sqrt(Math.PI / 400), 3);
    expect(Number.isFinite(besselJeScalar(0, 10))).toBe(true);
    expect(Number.isFinite(besselYeScalar(0, 10))).toBe(true);
    expect(Number.isFinite(besselJeScalar(20, 5))).toBe(true);
    const besselStarted = performance.now();
    expect(() => besselJeScalar(2 ** 53, 2 ** 52)).toThrow(RangeError);
    expect(() => besselYeScalar(2 ** 53, 2 ** 52)).toThrow(RangeError);
    expect(performance.now() - besselStarted).toBeLessThan(5_000);
    // Complex scaled Bessel
    const one = { re: 1, im: 0 };
    const zero = { re: 0, im: 0 };
    expect(Number.isFinite(besselJeCx(one, { re: 5, im: 20 }).re)).toBe(true);
    expect(Number.isFinite(besselYeCx(one, { re: 5, im: 20 }).re)).toBe(true);
    expect(Number.isFinite(besselIeCx(one, { re: 50, im: 5 }).re)).toBe(true);
    expect(Number.isFinite(besselKeCx(one, { re: 50, im: 5 }).re)).toBe(true);
    expect(Number.isFinite(besselJCx(zero, z).re)).toBe(true);
    expect(Number.isFinite(besselYCx(zero, z).re)).toBe(true);

    // Airy real derivatives & complex
    expect(airyAiPrimeScalar(0)).toBeCloseTo(-0.2588194037928068, 12);
    expect(airyBiPrimeScalar(0)).toBeCloseTo(0.4482883573538264, 12);
    const a4 = airyCx({ re: 1, im: -1 });
    const ae4 = airyeCx({ re: 10, im: 5 });
    expect(Number.isFinite(a4[0].re) && Number.isFinite(ae4[0].re)).toBe(true);

    // Elliptic m < 0, complex, and complete Pi
    expect(ellipticKScalar(-1)).toBeCloseTo(1.3110287771460598, 12);
    expect(ellipticECompleteScalar(-1)).toBeCloseTo(1.910098894513856, 12);
    assertCxNear(ellipticKCx({ re: 0.5, im: 0.5 }), 1.6959538484524712, 0.3222769785033624, 1e-11);
    assertCxNear(ellipticECx({ re: 0.5, im: 0.5 }), 1.3870132421278656, -0.238463601476395, 1e-11);
    expect(ellipticPiCompleteScalar(0.5, -0.5)).toBeCloseTo(1.9678536022146966, 12);
    expect(ellipticPiCompleteScalar(2.0, 0.5)).toBeCloseTo(-0.313544683465184, 12);

    // Lambert W complex
    assertCxNear(lambertWCx({ re: -1, im: 0 }, 0), -0.31813150520476413, 1.3372357014306895, 1e-12);
    assertCxNear(
      lambertWCx({ re: -1, im: 0 }, -1),
      -0.31813150520476413,
      -1.3372357014306895,
      1e-12
    );
  });
});
