/**
 * Limits, non-finite arguments, wrong types and identities of the #1631 special functions. Every expected
 * value here is a definition, a limit or an identity (named in the test), not an output of the package.
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { describe, it, expect } from 'vitest';
import * as S from '../../../src/special/index.js';
import { rootsChebyshevC } from '../../../src/numeric/index.js';
import { RankedMax, RankedMin } from '../../../src/statistics/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

const I = new Complex(0, 1);
const bad = 'x';

function near(got: number | Complex, want: number | Complex, tol = 1e-12): void {
  const g = typeof got === 'number' ? new Complex(got, 0) : got;
  const w = typeof want === 'number' ? new Complex(want, 0) : want;
  const size = Math.max(1, Math.hypot(w.re, w.im));
  expect(Math.hypot(g.re - w.re, g.im - w.im) / size).toBeLessThan(tol);
}

describe('wrong types throw a TypeError', () => {
  it.each<[string, (...args: never[]) => unknown, unknown[]]>([
    ['logExpit', S.logExpit, [bad]],
    ['multigammaln', S.multigammaln, [3, bad]],
    ['powm1', S.powm1, [2, bad]],
    ['pseudoHuber', S.pseudoHuber, [bad, 1]],
    ['radian', S.radian, [bad]],
    ['relEntr', S.relEntr, [1, bad]],
    ['rgamma', S.rgamma, [bad]],
    ['ndtriExp', S.ndtriExp, [bad]],
    ['legendrePolynomial', S.legendrePolynomial, [bad]],
    ['legendrePAll', S.legendrePAll, [2, bad]],
    ['lqn', S.lqn, [bad, 0.5]],
    ['lqmn', S.lqmn, [1, 2, bad]],
    ['lmbda', S.lmbda, [1, bad]],
    ['riccatiJn', S.riccatiJn, [bad, 1]],
    ['riccatiYn', S.riccatiYn, [1, bad]],
    ['logWrightBessel', S.logWrightBessel, [1, 1, bad]],
    ['LommelS1', S.LommelS1, [1, 1, bad]],
    ['LommelS2', S.LommelS2, [bad, 1, 1]],
    ['LommelT1', S.LommelT1, [1, bad, 1]],
    ['LommelT2', S.LommelT2, [1, 1, bad]],
    ['modfresnelp', S.modfresnelp, [bad]],
    ['modfresnelm', S.modfresnelm, [bad]],
    ['oblCv', S.oblCv, [0, 1, bad]],
    ['oblAng1', S.oblAng1, [0, 1, 1, bad]],
    ['oblRad1Cv', S.oblRad1Cv, [0, 1, 1, bad, 1]],
    ['oblRad2', S.oblRad2, [bad, 1, 1, 1]],
    ['proAng1Cv', S.proAng1Cv, [0, 1, 1, bad, 0.5]],
    ['proRad2', S.proRad2, [0, 1, 1, bad]],
    ['pbvv', S.pbvv, [bad, 1]],
    ['pbvvSeq', S.pbvvSeq, [1, bad]],
    ['pbdvSeq', S.pbdvSeq, [bad, 1]],
    ['pbwa', S.pbwa, [1, bad]],
    ['pbdnSeq', S.pbdnSeq, [1, bad]],
    ['mathieuEvenCoef', S.mathieuEvenCoef, [bad, 1]],
    ['mathieuModcem1', S.mathieuModcem1, [0, 1, bad]],
    ['mathieuModsem2', S.mathieuModsem2, [1, bad, 1]],
    ['mathieuCharacteristicExponent', S.mathieuCharacteristicExponent, [1, bad]],
    ['mathieuCPrime', S.mathieuCPrime, [1, 1, bad]],
    ['logBarnesG', S.logBarnesG, [bad]],
    ['riemannSiegelTheta', S.riemannSiegelTheta, [bad]],
    ['riemannXi', S.riemannXi, [bad]],
    ['MultipleZeta', S.MultipleZeta, [2]],
    ['MultiplePolyLog', S.MultiplePolyLog, [[2], [bad]]],
    ['QPochhammer', S.QPochhammer, [bad, 0.5]],
    ['QFactorial', S.QFactorial, [3, bad]],
    ['QBinomial', S.QBinomial, [3, bad, 2]],
    ['QGamma', S.QGamma, [bad, 2]],
    ['QPolyGamma', S.QPolyGamma, [1, bad]],
    ['QPolyGamma (argument count)', S.QPolyGamma, [1]],
    ['QHypergeometricPFQ', S.QHypergeometricPFQ, [1, [], 0.5, 1]],
    ['MarcumQ', S.MarcumQ, [1, bad, 1]],
    ['NevilleThetaC', S.NevilleThetaC, [bad, 0.5]],
    ['NevilleThetaS', S.NevilleThetaS, [1, bad]],
    ['ModularLambda', S.ModularLambda, [bad]],
    ['MittagLefflerE', S.MittagLefflerE, [bad, 1]],
    ['PauliMatrix', S.PauliMatrix, [bad]],
    ['RankedMax', RankedMax, [3, 1]],
    ['RankedMin', RankedMin, [[1, bad], 1]],
  ])('%s', (_name, fn, args) => {
    expect(() => invokeRuntime(fn, ...args)).toThrow(TypeError);
  });
});

describe('arguments outside the domain throw a RangeError', () => {
  it.each<[string, () => unknown]>([
    ['multigammaln d = 0', () => S.multigammaln(3, 0)],
    ['legendrePolynomial n < 0', () => S.legendrePolynomial(-1)],
    ['lqn n = 1.5', () => S.lqn(1.5, 0.5)],
    ['riccatiJn n < 0', () => S.riccatiJn(-1, 1)],
    ['oblCv n < m', () => S.oblCv(3, 1, 1)],
    ['mathieuModcem1 q < 0', () => S.mathieuModcem1(0, -1, 1)],
    ['MultipleZeta divergent', () => S.MultipleZeta([1, 2])],
    ['MultiplePolyLog |z| > 1', () => S.MultiplePolyLog([2], [1.5])],
    ['MultiplePolyLog lengths', () => S.MultiplePolyLog([2, 1], [0.5])],
    ['QPochhammer |q| >= 1', () => S.QPochhammer(0.5, 1.5)],
    ['QGamma q = 0', () => S.QGamma(2, 0)],
    ['QGamma q = -1', () => S.QGamma(2.5, -1)],
    ['QPolyGamma order', () => S.QPolyGamma(-1, 1, 0.5)],
    ['QHypergeometricPFQ divergent', () => S.QHypergeometricPFQ([0.5, 0.3], [], 0.5, 1)],
    ['QHypergeometricPFQ |z| >= 1', () => S.QHypergeometricPFQ([0.5], [], 0.5, 1)],
    ['QHypergeometricPFQ lower pole', () => S.QHypergeometricPFQ([0.3], [2], 0.5, 0.5)],
    ['MarcumQ m = 0', () => S.MarcumQ(0, 1, 1)],
    ['MarcumQ a < 0', () => S.MarcumQ(1, -1, 1)],
    ['NevilleThetaC m > 1', () => S.NevilleThetaC(1, 1.5)],
    ['ModularLambda on the real axis', () => S.ModularLambda(2)],
    ['MittagLefflerE alpha = 0', () => S.MittagLefflerE(0, 1)],
    ['PauliMatrix 4', () => S.PauliMatrix(4)],
    ['RankedMax rank 0', () => RankedMax([1, 2], 0)],
    ['RankedMax empty list', () => RankedMax([], 1)],
    ['RankedMin NaN in the list', () => RankedMin([1, NaN], 1)],
    ['rootsChebyshevC 0', () => rootsChebyshevC(0)],
  ])('%s', (_name, call) => {
    expect(call).toThrow(RangeError);
  });
});

describe('NaN arguments give NaN', () => {
  it.each<[string, () => unknown]>([
    ['logExpit', () => S.logExpit(NaN)],
    ['powm1', () => S.powm1(NaN, 2)],
    ['relEntr', () => S.relEntr(NaN, 1)],
    ['ndtriExp', () => S.ndtriExp(NaN)],
    ['rgamma', () => S.rgamma(NaN)],
    ['logBarnesG', () => S.logBarnesG(NaN)],
    ['riemannSiegelTheta', () => S.riemannSiegelTheta(NaN)],
    ['riemannXi', () => S.riemannXi(NaN)],
    ['MultipleZeta', () => S.MultipleZeta([NaN])],
    ['QPochhammer', () => S.QPochhammer(NaN, 0.5)],
    ['QGamma', () => S.QGamma(2, NaN)],
    ['QBinomial', () => S.QBinomial(4, 2, NaN)],
    ['QPolyGamma', () => S.QPolyGamma(NaN, 0.5)],
    ['QHypergeometricPFQ', () => S.QHypergeometricPFQ([NaN], [], 0.5, 0.5)],
    ['MarcumQ', () => S.MarcumQ(1, 1, NaN)],
    ['NevilleThetaN', () => S.NevilleThetaN(NaN, 0.5)],
    ['MittagLefflerE', () => S.MittagLefflerE(1, NaN)],
    ['LommelS1 at a pole', () => S.LommelS1(1, 2, 1)],
  ])('%s', (_name, call) => {
    expect(call()).toBeNaN();
  });
});

describe('limits at infinity and empty input', () => {
  it('takes the limits of the elementary combinations', () => {
    expect(S.logExpit(Infinity)).toBe(0);
    expect(S.logExpit(-Infinity)).toBe(-Infinity);
    expect(S.relEntr(0, 3)).toBe(0);
    expect(S.relEntr(1, 0)).toBe(Infinity);
    expect(S.relEntr(-1, 1)).toBe(Infinity);
    expect(S.rgamma(-3)).toBe(0);
    expect(S.ndtriExp(0)).toBe(Infinity);
    expect(S.ndtriExp(-Infinity)).toBe(-Infinity);
    expect(S.pseudoHuber(-1, 1)).toBe(Infinity);
  });

  it('takes the limits of the transcendental functions', () => {
    expect(S.logBarnesG(Infinity)).toBe(Infinity);
    expect(S.riemannSiegelTheta(-Infinity)).toBe(-Infinity);
    expect(S.riemannXi(Infinity)).toBe(Infinity);
    expect(S.MarcumQ(2, 1, Infinity)).toBe(0);
    expect(S.MarcumQ(2, 1, 0)).toBe(1);
    expect(S.MarcumQ(2, 1, 3, 3)).toBe(0);
    expect(S.MittagLefflerE(0.5, -Infinity)).toBe(0);
    expect(S.MittagLefflerE(0.5, Infinity)).toBe(Infinity);
    expect(S.ModularLambda(new Complex(0, Infinity)).re).toBe(0);
  });

  it('maps empty vectors to empty vectors and empty products to 1', () => {
    expect(S.logExpit([])).toEqual([]);
    expect(S.rgamma(new Float64Array(0))).toEqual(new Float64Array(0));
    expect(S.powm1([], 2)).toEqual([]);
    expect(S.MultipleZeta([])).toBe(1);
    expect(S.MultiplePolyLog([], [])).toBe(1);
    expect(S.QPochhammer(0.3, 0.5, 0)).toBe(1);
  });

  it('keeps the container of a vector argument', () => {
    expect(S.logExpit(new Float64Array([Infinity]))).toEqual(new Float64Array([0]));
    expect(S.relEntr([0, 0], [1, 2])).toEqual([0, 0]);
    expect(() => S.relEntr([1, 2], [1])).toThrow(RangeError);
  });
});

describe('identities', () => {
  it('Neville theta quotients are the Jacobi functions: sn² + cn² = 1, dn² + m sn² = 1', () => {
    for (const z of [0.4, 3.1, new Complex(0.7, 0.9)]) {
      for (const m of [-3, 0.2, 0.93, 1]) {
        const n = Complex.fromNumber(1).multiply(S.NevilleThetaN(z, m) as Complex);
        const square = (v: number | Complex): Complex => {
          const w = (typeof v === 'number' ? new Complex(v, 0) : v).divide(n);
          return w.multiply(w);
        };
        const sn2 = square(S.NevilleThetaS(z, m));
        near(sn2.add(square(S.NevilleThetaC(z, m))), 1);
        near(square(S.NevilleThetaD(z, m)).add(sn2.multiply(new Complex(m, 0))), 1);
      }
    }
  });

  it('ModularLambda satisfies λ(-1/τ) = 1 - λ(τ) and λ(τ+2) = λ(τ)', () => {
    const tau = new Complex(0.31, 0.27);
    const v = S.ModularLambda(tau);
    near(S.ModularLambda(new Complex(-1, 0).divide(tau)).add(v), 1);
    near(S.ModularLambda(tau.add(new Complex(2, 0))), v);
  });

  it('Pauli matrices satisfy σ1 σ2 = i σ3 and σk² = 1', () => {
    const times = (a: Complex[][], b: Complex[][]): Complex[][] =>
      a.map((row) => [0, 1].map((j) => row[0].multiply(b[0][j]).add(row[1].multiply(b[1][j]))));
    const product = times(S.PauliMatrix(1), S.PauliMatrix(2));
    const s3 = S.PauliMatrix(3);
    product.forEach((row, i) => row.forEach((v, j) => near(v, s3[i][j].multiply(I), 1e-15)));
    for (const k of [0, 1, 2, 3]) {
      times(S.PauliMatrix(k), S.PauliMatrix(k)).forEach((row, i) =>
        row.forEach((v, j) => near(v, i === j ? 1 : 0, 1e-15))
      );
    }
  });

  it('MarcumQ is additive over adjoining intervals and changes its sign with the order', () => {
    near(S.MarcumQ(1.5, 2, 1, 3) + S.MarcumQ(1.5, 2, 3), S.MarcumQ(1.5, 2, 1));
    expect(S.MarcumQ(1.5, 2, 3, 1)).toBe(-S.MarcumQ(1.5, 2, 1, 3));
  });

  it('RankedMax and RankedMin count from the two ends', () => {
    const list = [3, 1, 4, 1, 5];
    expect([1, 2, 3, 4, 5].map((n) => RankedMax(list, n))).toEqual([5, 4, 3, 1, 1]);
    expect([1, 2, 3, 4, 5].map((n) => RankedMin(list, n))).toEqual([1, 1, 3, 4, 5]);
    expect(RankedMax(list, -3)).toBe(3);
    expect(RankedMin(new Float64Array(list), -1)).toBe(5);
    expect(list).toEqual([3, 1, 4, 1, 5]);
  });

  it('the oblate radial functions satisfy the Wronskian R1 R2′ - R1′ R2 = 1 / (c (x² + 1))', () => {
    for (const [m, n, c, x] of [
      [0, 1, 2, 0.5],
      [1, 2, 3, 0.1],
      [2, 4, 1, 2],
    ]) {
      const [a, da] = S.oblRad1(m, n, c, x);
      const [b, db] = S.oblRad2(m, n, c, x);
      near((a * db - da * b) * c * (x * x + 1), 1, 1e-10);
    }
  });

  it('ce and Mathieu C agree at a characteristic value: the exponent is the order', () => {
    // a_2(0) = 4, b_1(0) = 1: for q = 0 the exponent is √a.
    near(S.mathieuCharacteristicExponent(6.25, 0), 2.5);
  });

  it('riemannXi is symmetric and riemannSiegelTheta is odd', () => {
    near(S.riemannXi(new Complex(0.2, 4)), S.riemannXi(new Complex(0.8, -4)));
    expect(S.riemannSiegelTheta(-12.5)).toBe(-S.riemannSiegelTheta(12.5));
  });

  it('the q-analogues become the classical functions at q = 1', () => {
    expect(S.QFactorial(5, 1)).toBe(120);
    expect(S.QBinomial(6, 2, 1)).toBe(15);
    near(S.QGamma(4.5, 1 - 1e-5), S.QGamma(4.5, 1), 1e-4);
  });
});
