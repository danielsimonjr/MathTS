/**
 * Argument checks, limits and identities for issue #1630. The expected values are exact limits,
 * SciPy results named in the test, or identities between functions that no shared code computes.
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import * as math from '../../../src/index.js';
import {
  HarmonicPolyLog,
  HeunB,
  HeunC,
  HeunCPrime,
  HeunD,
  HeunG,
  HeunT,
  hankel1e,
  hermite,
  hermitenorm,
  huber,
  HurwitzLerchPhi,
  Hyperfactorial,
  HypergeometricPFQRegularized,
  hyperu,
  i0e,
  InverseJacobiCN,
  InverseJacobiDC,
  InverseJacobiDN,
  InverseJacobiSN,
  invBoxcox,
  invBoxcox1p,
  itairy,
  itj0y0,
  it2j0y0,
  it2i0k0,
  iti0k0,
  ive,
  jacobi,
  jacobiCD,
  JacobiEpsilon,
  jacobiSN,
  JacobiZeta,
  JacobiZN,
  jnjnpZeros,
  jnpZeros,
  jve,
  jvp,
  k0e,
  k1e,
  kei,
  keip,
  ker,
  kerZeros,
  KleinInvariantJ,
  kolmogi,
  kolmogorov,
  kve,
  laguerre,
  LameC,
  LameCPrime,
  LameEigenvalueA,
  LameEigenvalueB,
  LameS,
  LameSPrime,
} from '../../../src/index.js';

/** Call an export with arguments that its type does not allow. */
function call(name: string, ...args: unknown[]): unknown {
  const f: unknown = Reflect.get(math, name);
  if (typeof f !== 'function') throw new Error(`${name} is not exported`);
  return f(...args);
}

describe('wrong types are a TypeError', () => {
  it.each([
    ['i0e', 'x'],
    ['hankel1e', 0, '1'],
    ['jvp', 0, null],
    ['h2vp', 0, undefined],
    ['jnpZeros', '1', 3],
    ['itj0y0', '1'],
    ['itairy', null],
    ['ker', '1'],
    ['invBoxcox', '1', 1],
    ['huber', 1, null],
    ['kolmogorov', 'x'],
    ['InverseJacobiSN', '0.5', 0.3],
    ['InverseJacobiSN', 0.5, null],
    ['JacobiEpsilon', '1', 0.5],
    ['JacobiZeta', 1, '0.5'],
    ['KleinInvariantJ', 'i'],
    ['HeunG', 2, 1, 1, 1, '1', 1, 0.5],
    ['HeunT', 1, 1, 1, 1, 1, null],
    ['HypergeometricPFQRegularized', 1, [2], 0.5],
    ['HypergeometricPFQRegularized', ['1'], [2], 0.5],
    ['Hyperfactorial', '4'],
    ['HarmonicPolyLog', 1, 0.5],
    ['HarmonicPolyLog', ['1'], 0.5],
    ['LameC', '1', 0, 0.5, 0.5],
    ['LameEigenvalueA', 1, 0, null],
    ['hermite', 3, 1],
    ['jacobi', 3, '1', 1],
  ])('%s', (name, ...args) => {
    expect(() => call(name, ...args)).toThrow(TypeError);
  });
});

describe('arguments out of range are a RangeError', () => {
  it.each([
    ['jvp', 0, 1, -1],
    ['jvp', 0, 1, 1.5],
    ['jnpZeros', 1.5, 3],
    ['jnpZeros', 1, 0],
    ['jnjnpZeros', 0],
    ['kerZeros', 0],
    ['kelvinZeros', 2.5],
    ['InverseJacobiDN', 0.9, 0],
    ['InverseJacobiCD', 0.9, 1],
    ['JacobiZeta', 0.5, 1.5],
    ['KleinInvariantJ', 2],
    ['KleinInvariantJ', new Complex(0, -1)],
    ['HeunG', 0, 1, 1, 1, 1, 1, 0.5],
    ['HeunG', 2, 1, 1, 1, -1, 1, 0.5],
    ['HeunG', 2, 1, 1, 1, 1, 1, 1],
    ['HeunG', 2, 1, 1, 1, 1, 1, 2],
    ['HeunC', 1, 1, 0, 1, 1, 0.5],
    ['HeunC', 1, 1, 1, 1, 1, 1],
    ['HeunD', 1, 1, 1, 1, 1, 0],
    ['HeunB', 1, 1, 1, 1, 1, Infinity],
    ['HypergeometricPFQRegularized', [1, 1, 1], [2], 0.1],
    ['HypergeometricPFQRegularized', [1, 1, 1], [2, 2], Infinity],
    ['Hyperfactorial', -Infinity],
    ['HarmonicPolyLog', [2], 0.5],
    ['HarmonicPolyLog', [0], 0.5, 0],
    ['HarmonicPolyLog', new Array(41).fill(1), 0.5],
    ['LameC', 1, -1, 0.5, 0.5],
    ['LameS', 1, 0, 0.5, 0.5],
    ['LameEigenvalueA', 1, 0.5, 0.5],
    ['LameEigenvalueA', 1, 0, 1],
    ['LameEigenvalueA', Infinity, 0, 0.5],
    ['hermite', -1],
    ['hermite', 251],
    ['laguerre', 171],
    ['jacobi', 2, -1, 0],
  ])('%s', (name, ...args) => {
    expect(() => call(name, ...args)).toThrow(RangeError);
  });
});

describe('NaN, infinities, origins and empty input', () => {
  it('NaN gives NaN', () => {
    expect(i0e(NaN)).toBeNaN();
    expect(kei(NaN)).toBeNaN();
    expect(huber(NaN, 1)).toBeNaN();
    expect(kolmogorov(NaN)).toBeNaN();
    expect(InverseJacobiSN(NaN, 0.5)).toBeNaN();
    expect(JacobiEpsilon(1, NaN)).toBeNaN();
    expect(JacobiZN(NaN, 0.5)).toBeNaN();
    expect(HeunG(2, 1, NaN, 1, 1, 1, 0.5)).toBeNaN();
    expect(HypergeometricPFQRegularized([1, 1, NaN], [2, 2], 0.5)).toBeNaN();
    expect(Hyperfactorial(NaN)).toBeNaN();
    expect(HarmonicPolyLog([0, 1], NaN)).toBeNaN();
    expect(LameC(1, 0, NaN, 0.5)).toBeNaN();
    expect(LameEigenvalueB(NaN, 1, 0.5)).toBeNaN();
  });

  it('element-wise functions keep the shape of an array, the empty one too', () => {
    expect(i0e([])).toEqual([]);
    expect(i0e([0, 0])).toEqual([1, 1]);
    expect(ker(new Float64Array(2))).toBeInstanceOf(Float64Array);
    expect(jve(0, new Float64Array(2))).toEqual(new Float64Array([1, 1]));
    expect(hankel1e(0, [1, 2])).toHaveLength(2);
    expect(jvp(1, [0, 0])).toEqual([0.5, 0.5]);
  });

  it('Bessel limits at 0 and at infinity (scipy 1.18.1)', () => {
    expect(k0e(0)).toBe(Infinity);
    expect(k1e(0)).toBe(Infinity);
    expect(k0e(-1)).toBeNaN();
    expect(i0e(Infinity)).toBe(0);
    expect(ive(0, 0)).toBe(1);
    expect(kve(0, 0)).toBe(Infinity);
    expect(itj0y0(0)).toEqual([0, 0]);
    expect(iti0k0(0)).toEqual([0, 0]);
    expect(itairy(0)).toEqual([0, 0, 0, 0]);
    // SciPy returns -1e300 and 1e300 for these infinite integrals.
    expect(it2j0y0(0)).toEqual([0, -Infinity]);
    expect(it2i0k0(0)).toEqual([0, Infinity]);
  });

  it('Kelvin functions at 0 and below (scipy 1.18.1)', () => {
    expect(ker(0)).toBe(Infinity);
    expect(kei(0)).toBeCloseTo(-Math.PI / 4, 15);
    expect(keip(0)).toBe(0);
    expect(kei(-1)).toBeNaN();
    // The leading term of kei' next to 0 is -(x/2)(ln(x/2) + γ - 1/2).
    const x = 1e-6;
    expect(keip(x) / ((-x / 2) * (Math.log(x / 2) + math.eulergamma - 0.5))).toBeCloseTo(1, 11);
  });

  it('scalars: Box-Cox, Huber, Kolmogorov', () => {
    expect(invBoxcox(-1, 1)).toBe(0);
    expect(invBoxcox(-3, 0.5)).toBeNaN(); // 1 + λy < 0
    expect(invBoxcox1p(0, 3)).toBe(0);
    expect(huber(1, -Infinity)).toBe(Infinity);
    expect(kolmogorov(-1)).toBe(1);
    expect(kolmogorov(Infinity)).toBe(0);
    expect(kolmogi(0)).toBe(Infinity);
    expect(kolmogi(1)).toBe(0);
    expect(kolmogi(1.5)).toBeNaN();
  });

  it('zero counts', () => {
    expect(jnpZeros(0, 1)).toHaveLength(1);
    expect(kerZeros(300)).toHaveLength(300);
    const { zo } = jnjnpZeros(1200);
    expect(zo).toHaveLength(1200);
    expect(zo.every((z, i) => i === 0 || z >= zo[i - 1])).toBe(true);
  });
});

describe('Jacobi functions', () => {
  it('the inverses undo the functions for complex arguments', () => {
    for (const v of [new Complex(1.5, 2), new Complex(-0.4, 1e-3), new Complex(0, -3)]) {
      const u = InverseJacobiSN(v, 0.6) as Complex;
      // sn(x + iy) from real functions, DLMF 22.8.1
      const [s, c, d] = [jacobiSN(u.re, 0.6), math.jacobiCN(u.re, 0.6), math.jacobiDN(u.re, 0.6)];
      const [s1, c1, d1] = [
        jacobiSN(u.im, 0.4),
        math.jacobiCN(u.im, 0.4),
        math.jacobiDN(u.im, 0.4),
      ];
      const den = c1 * c1 + 0.6 * s * s * s1 * s1;
      expect((s * d1) / den).toBeCloseTo(v.re, 12);
      expect((c * d * s1 * c1) / den).toBeCloseTo(v.im, 12);
    }
  });

  it('m = 0 and the cuts agree with the inverse trigonometric functions', () => {
    const cut = InverseJacobiSN(2, 0) as Complex;
    expect(cut.re).toBeCloseTo(Math.PI / 2, 14);
    expect(cut.im).toBeCloseTo(-Math.acosh(2), 14);
    const arccos = InverseJacobiCN(2, 0) as Complex;
    expect(arccos.re).toBeCloseTo(0, 14);
    expect(arccos.im).toBeCloseTo(Math.acosh(2), 14);
    expect(InverseJacobiCN(-0.5, 0)).toBeCloseTo((2 * Math.PI) / 3, 14);
    expect(InverseJacobiDC(Infinity, 0)).toBeCloseTo(Math.PI / 2, 14);
    expect(InverseJacobiSN(0, 0.5)).toBe(0);
    expect(InverseJacobiSN(1, 1)).toBe(Infinity);
    expect(InverseJacobiDN(1, 0.5)).toBe(0);
  });

  it('a parameter outside [0, 1]: m = 1 is a limit from both sides', () => {
    expect(jacobiSN(0.8, 1 + 1e-12)).toBeCloseTo(Math.tanh(0.8), 11);
    expect(jacobiCD(0.8, 1 + 1e-12)).toBeCloseTo(1, 11);
    expect(JacobiEpsilon(0.8, 1 + 1e-12)).toBeCloseTo(Math.tanh(0.8), 11);
    expect(() => math.jacobiZeta(0.5, 1.5)).toThrow(/at most 1/);
  });

  it('epsilon and zeta: symmetry, period, amplitude form', () => {
    expect(JacobiEpsilon(-1.2, 0.4)).toBeCloseTo(-JacobiEpsilon(1.2, 0.4), 14);
    expect(JacobiZeta(0.5 + Math.PI, 0.3)).toBeCloseTo(JacobiZeta(0.5, 0.3), 14);
    expect(JacobiZeta(math.jacobiAM(0.9, 0.7), 0.7)).toBeCloseTo(JacobiZN(0.9, 0.7) as number, 14);
    expect(JacobiZeta(0.5, 0)).toBe(0);
  });

  it('Klein J at the elliptic points and under the modular group', () => {
    const corner = KleinInvariantJ(new Complex(0.5, Math.sqrt(3) / 2));
    expect(Math.hypot(corner.re, corner.im)).toBeLessThan(1e-40);
    expect(KleinInvariantJ(new Complex(0, 1)).re).toBeCloseTo(1, 13);
    const t = new Complex(0.21, 0.7);
    const size = t.re * t.re + t.im * t.im;
    const [j, k] = [KleinInvariantJ(t), KleinInvariantJ(new Complex(3 - t.re / size, t.im / size))];
    expect(k.re).toBeCloseTo(j.re, 11);
    expect(k.im).toBeCloseTo(j.im, 11);
  });
});

describe('Heun functions', () => {
  it('values and slopes at the starting point', () => {
    expect(HeunG(2, 3, 0.4, 0.6, 1.5, 0.7, 0)).toBe(1);
    expect(math.HeunGPrime(2, 3, 0.4, 0.6, 1.5, 0.7, 0)).toBeCloseTo(3 / (1.5 * 2), 15);
    expect(HeunCPrime(3, 0.4, 1.5, 0.7, 0.2, 0)).toBeCloseTo(-2, 15);
    expect(math.HeunBPrime(3, 0.4, 1.5, 0.7, 0.2, 0)).toBeCloseTo(2, 15);
    expect([HeunD(3, 0.4, 1.5, 0.7, 0.2, 1), math.HeunDPrime(3, 0.4, 1.5, 0.7, 0.2, 1)]).toEqual([
      1, 0,
    ]);
    expect([HeunT(3, 0.4, 1.5, 0.7, 0.2, 0), math.HeunTPrime(3, 0.4, 1.5, 0.7, 0.2, 0)]).toEqual([
      1, 0,
    ]);
  });

  it('exact solutions', () => {
    // α = q = 0 leaves the constant 1; HeunT with only q is cosh(√q z).
    expect(HeunC(0, 0, 1.5, 0.7, 0.2, 5)).toBe(1);
    expect(HeunT(4, 0, 0, 0, 0, 3)).toBeCloseTo(Math.cosh(6), 9);
    expect(HeunT(-4, 0, 0, 0, 0, 30)).toBeCloseTo(Math.cos(60), 11);
    // HeunB with δ = ε = 0, α = 0: y = 0F1(; γ; q z), here cosh(2√(qz)) for γ = 1/2.
    expect(HeunB(1, 0, 0.5, 0, 0, 4)).toBeCloseTo(Math.cosh(4), 11);
  });

  it('a complex argument next to the cut agrees with the value on the cut', () => {
    const on = HeunG(2.5, 0.7, 0.3, 1.4, 1.1, 0.6, 1.8) as Complex;
    const below = HeunG(2.5, 0.7, 0.3, 1.4, 1.1, 0.6, new Complex(1.8, -1e-13)) as Complex;
    const above = HeunG(2.5, 0.7, 0.3, 1.4, 1.1, 0.6, new Complex(1.8, 1e-13)) as Complex;
    expect(below.re).toBeCloseTo(on.re, 11);
    expect(below.im).toBeCloseTo(on.im, 11);
    expect(above.im).toBeCloseTo(-on.im, 11);
  });
});

describe('Lamé functions', () => {
  it('Lamé polynomials of degree 1: dn, sn, cn (DLMF 29.12)', () => {
    const m = 0.6;
    const ratio = LameC(1, 0, 0.3, m) / math.jacobiDN(0.3, m);
    expect(LameC(1, 0, 1.7, m)).toBeCloseTo(ratio * math.jacobiDN(1.7, m), 13);
    const sine = LameC(1, 1, 0.3, m) / jacobiSN(0.3, m);
    expect(LameC(1, 1, -1.7, m)).toBeCloseTo(sine * jacobiSN(-1.7, m), 13);
    const cosine = LameS(1, 1, 0.3, m) / math.jacobiCN(0.3, m);
    expect(LameS(1, 1, 1.7, m)).toBeCloseTo(cosine * math.jacobiCN(1.7, m), 13);
  });

  it('m = 0, symmetry in ν, and the zeros at K', () => {
    expect(LameEigenvalueA(3.3, 4, 0)).toBeCloseTo(16, 12);
    expect(LameEigenvalueB(3.3, 3, 0)).toBeCloseTo(9, 12);
    expect(LameC(2, 0, 0.4, 0)).toBeCloseTo(Math.SQRT1_2, 14);
    expect(LameSPrime(2, 3, 0.4, 0)).toBeCloseTo(-3 * Math.cos(3 * (Math.PI / 2 - 0.4)), 12);
    expect(LameEigenvalueA(2.3, 1, 0.4)).toBeCloseTo(LameEigenvalueA(-3.3, 1, 0.4), 13);
    const K = math.ellipticK(0.4) as number;
    expect(LameS(2.3, 2, K, 0.4)).toBeCloseTo(0, 14);
    expect(LameCPrime(2.3, 2, K, 0.4)).toBeCloseTo(0, 14);
  });
});

describe('hypergeometric, hyperfactorial and polylogarithm limits', () => {
  it('HypergeometricPFQRegularized', () => {
    expect(HypergeometricPFQRegularized([1, 1, 1], [2, 2], 0)).toBe(1);
    expect(HypergeometricPFQRegularized([1, 2, 3], [2.5, 3.5], 1)).toBe(Infinity);
    expect(HypergeometricPFQRegularized([-1], [-3], 0.5)).toBe(0); // Π(a)_4 = 0
    // Equal parameters cancel: 3F2(a, b, c; c, d) = 2F1(a, b; d)
    expect(HypergeometricPFQRegularized([0.4, 0.6, 1.3], [1.3, 1], 0.8)).toBeCloseTo(
      (math.hyp2f1(0.4, 0.6, 1, 0.8) as number) / (math.gamma(1.3) as number),
      13
    );
  });

  it('hyperu and HurwitzLerchPhi are the shipped functions', () => {
    expect(hyperu).toBe(math.HypergeometricU);
    expect(HurwitzLerchPhi).toBe(math.lerchPhi);
  });

  it('Hyperfactorial', () => {
    expect(Hyperfactorial(Infinity)).toBe(Infinity);
    expect(Hyperfactorial(28)).toBe(Infinity);
    expect(Hyperfactorial(new Complex(3, 0))).toEqual(new Complex(108, 0));
    const [a, b] = [Hyperfactorial(new Complex(1.2, 3)), Hyperfactorial(new Complex(1.2, -3))];
    expect((a as Complex).im).toBeCloseTo(-(b as Complex).im, 13);
  });

  it('HarmonicPolyLog: empty word, origin, logarithmic singularities, shuffle product', () => {
    expect(HarmonicPolyLog([], 0.3)).toBe(1);
    expect(HarmonicPolyLog([0, 1], 0)).toBe(0);
    expect(HarmonicPolyLog([0], 0)).toBe(-Infinity);
    expect(HarmonicPolyLog([0, 0], 0)).toBe(Infinity);
    expect(HarmonicPolyLog([1], 1)).toBe(Infinity);
    expect(HarmonicPolyLog([1, 0, -1], 1)).toBe(Infinity);
    expect(HarmonicPolyLog([-1], -1)).toBe(-Infinity);
    const x = 0.83;
    const h = (...w: number[]): number => HarmonicPolyLog(w, x) as number;
    expect(h(1, -1) + h(-1, 1)).toBeCloseTo(h(1) * h(-1), 13);
    expect(h(1, 0, -1) + h(0, 1, -1) + h(0, -1, 1)).toBeCloseTo(h(1) * h(0, -1), 13);
  });
});

describe('polynomial objects (scipy 1.18.1 coefficients)', () => {
  it('low degrees, monic scaling, degree 0', () => {
    expect(hermite(0).coeffs).toEqual([1]);
    expect(hermite(4).coeffs).toEqual([16, 0, -48, 0, 12]);
    expect(hermite(4, true).coeffs).toEqual([1, 0, -3, 0, 0.75]);
    expect(hermitenorm(5).coeffs).toEqual([1, 0, -10, 0, 15, 0]);
    expect(laguerre(3, true).coeffs).toEqual([1, -9, 18, -6]);
    expect(jacobi(0, 0.5, 0.5).coeffs).toEqual([1]);
    expect(jacobi(1, -0.5, -0.5).coeffs).toEqual([0.5, 0]);
  });

  it('the values agree with the value functions', () => {
    expect(hermite(9).eval(0.7)).toBeCloseTo(math.hermiteH(9, 0.7) as number, 9);
    expect(laguerre(9).eval(0.7)).toBeCloseTo(math.laguerreL(9, 0.7) as number, 13);
    expect(jacobi(9, 0.3, 1.2).eval(0.7)).toBeCloseTo(math.jacobiP(9, 0.3, 1.2, 0.7) as number, 12);
  });
});

describe('HurwitzLerchPhi left of -1', () => {
  it('keeps its digits for a large |z|', () => {
    // mpmath 1.3 at 30 digits: the integral t^(s-1) exp(-a t) / (1 - z exp(-t)) / Gamma(s).
    const cases = [
      [-44.66962199517152, 1, 5.05805391108374, 0.005357931097031892],
      [-46.79499796466116, 0.5007488714547664, 1.025422801583373, 0.04411247819865508],
      [-55.06939621439605, 2, 4.595360022806877, 0.0013579732274961647],
      [-57.649891286819425, 1.1656099682895091, 1.9505430696362265, 0.016734517470048445],
      [-59.80707844879333, 0.48160254858104634, 5.921524741827177, 0.007619189388850612],
      [-11.760392746985628, 0.4068137929576682, 2.84544796624399, 0.05961070782156954],
    ];
    for (const [z, s, a, expected] of cases) {
      expect(Math.abs((HurwitzLerchPhi(z, s, a) as number) / expected - 1)).toBeLessThan(1e-13);
    }
  });
});
