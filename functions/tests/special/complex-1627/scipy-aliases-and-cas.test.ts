/**
 * Differential tests for SciPy special aliases (comb, bernoulliNumbers, logsumexp ND/axis/b/returnSign,
 * betaincinv, gammaincinv, gammainccinv, bdtr, chdtri, entr, gdtr, gdtrix, klDiv, nbdtr, pdtr),
 * sincUnnormalized, kroneckerDelta, and CAS/quadrature special-function extensions (derivative,
 * casDerivative, complexExpand, functionExpand, reduce, fullSimplify, symbolicIntegral, integrate,
 * evaluate digits, tanhSinh infinite limits, symbolicSum, symbolicProd)
 * (GitHub issue #1627, rows 5, 6, 7, 12, 13, 16, 17, 18, 19, 21, 23, 24, 25, 30, 37, 45, 48-52, 54, 55, 59, 61).
 *
 * Oracle: SciPy 1.18.1, SymPy 1.14.0, mpmath 1.3.0, pinned in `oracle-1627-ref.json`.
 */
import { describe, it, expect } from 'vitest';
import { Complex, BigNumber } from '@danielsimonjr/mathts-core';
import {
  combinations,
  bernoulliNumbers,
  logsumexp,
  betaincinv,
  gammaincinv,
  gammainccinv,
  bdtr,
  chdtri,
  entr,
  gdtr,
  gdtrix,
  klDiv,
  nbdtr,
  pdtr,
  sincUnnormalized,
  kroneckerDelta,
  derivative,
  casDerivative,
  complexExpand,
  functionExpand,
  reduce,
  fullSimplify,
  symbolicIntegral,
  integrate,
  evaluate,
  tanhSinh,
  symbolicSum,
  symbolicProd,
  erf,
  erfc,
  erfi,
  gamma,
  lgamma,
  digamma,
  trigamma,
  besselJ,
  besselJ0,
  besselJ1,
  besselY,
  besselI,
  besselK,
  lambertW,
  sinIntegral,
  cosIntegral,
  expIntegralEi,
  logIntegral,
  fresnelC,
  fresnelS,
  airyAi,
  airyBi,
  ellipticK,
  ellipticE,
} from '../../../src/index.js';
import oracle from './oracle-1627-ref.json';
import { assertCxClose, assertRealClose, expectReal } from './helpers.js';

describe('#1627 comb, bernoulliNumbers, logsumexp ND, and SciPy special aliases (SciPy 1.18.1)', () => {
  it('combinations supports exact=false float path, repetition=true, and large-n via lgamma', () => {
    for (const row of oracle.comb) {
      const actual = combinations(row.N, row.k, { exact: row.exact, repetition: row.rep });
      assertRealClose(
        actual,
        row.val,
        1e-11,
        `comb(${row.N}, ${row.k}, exact=${row.exact}, rep=${row.rep})`
      );
    }
    expect(combinations(-1, 2, { exact: false })).toBe(0);
    expect(combinations(5, -1, { exact: false })).toBe(0);
    expect(combinations(3, 5, { exact: false })).toBe(0);
    expect(Number.isNaN(combinations(NaN, 2, { exact: false }))).toBe(true);
  });

  it('bernoulliNumbers(n) matches scipy.special.bernoulli(n)', () => {
    const arr = bernoulliNumbers(10);
    expect(arr.length).toBe(11);
    for (let i = 0; i <= 10; i++) {
      assertRealClose(
        arr[i],
        oracle.bernoulliNumbers.n10[i],
        1e-13,
        `bernoulliNumbers[${i}]`,
        1e-15
      );
    }
    expect(() => bernoulliNumbers(-1)).toThrow(RangeError);
    expect(() => bernoulliNumbers(1.5)).toThrow(RangeError);
  });

  it('logsumexp supports ND arrays, axis, keepdims, b weights (incl. negative & broadcast), returnSign', () => {
    const arr2d = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    assertRealClose(logsumexp(arr2d), oracle.logsumexp.all, 1e-13, 'logsumexp 2D all');
    const ax0 = logsumexp(arr2d, { axis: 0 });
    expect(Array.isArray(ax0)).toBe(true);
    if (Array.isArray(ax0)) {
      for (let i = 0; i < 3; i++) {
        assertRealClose(ax0[i], oracle.logsumexp.axis0[i], 1e-13, `logsumexp axis=0 [${i}]`);
      }
    }
    const ax1 = logsumexp(arr2d, { axis: 1 });
    if (Array.isArray(ax1)) {
      for (let i = 0; i < 2; i++) {
        assertRealClose(ax1[i], oracle.logsumexp.axis1[i], 1e-13, `logsumexp axis=1 [${i}]`);
      }
    }
    const kd = logsumexp(arr2d, { axis: 1, keepdims: true });
    expect(Array.isArray(kd)).toBe(true);
    if (Array.isArray(kd)) {
      expect(kd.length).toBe(2);
      for (let i = 0; i < 2; i++) {
        const row = kd[i];
        expect(Array.isArray(row)).toBe(true);
        if (Array.isArray(row)) {
          assertRealClose(row[0], oracle.logsumexp.axis1Keepdims[i][0], 1e-13, `keepdims[${i}][0]`);
        }
      }
    }
    const wNeg = [
      [1, -2, 1],
      [-1, 1, 1],
    ];
    const [vals, signs] = logsumexp(arr2d, { axis: 1, b: wNeg, returnSign: true });
    if (Array.isArray(vals) && Array.isArray(signs)) {
      for (let i = 0; i < 2; i++) {
        assertRealClose(vals[i], oracle.logsumexp.negWeights.val[i], 1e-12, `negWeights val[${i}]`);
        expect(signs[i]).toBe(oracle.logsumexp.negWeights.sign[i]);
      }
    }
    const bcast = logsumexp(arr2d, { axis: 1, b: [1, 2, 3] });
    if (Array.isArray(bcast)) {
      for (let i = 0; i < 2; i++) {
        assertRealClose(bcast[i], oracle.logsumexp.bBroadcast[i], 1e-13, `bBroadcast[${i}]`);
      }
    }
  });

  it('SciPy distribution and information-theoretic aliases match SciPy 1.18.1', () => {
    for (const r of oracle.scipyAliases.betaincinv) {
      assertRealClose(betaincinv(r.a, r.b, r.y), r.val, 1e-9, `betaincinv(${r.a},${r.b},${r.y})`);
    }
    for (const r of oracle.scipyAliases.gammaincinv) {
      assertRealClose(gammaincinv(r.a, r.y), r.val, 1e-9, `gammaincinv(${r.a},${r.y})`);
    }
    for (const r of oracle.scipyAliases.gammainccinv) {
      assertRealClose(gammainccinv(r.a, r.y), r.val, 1e-9, `gammainccinv(${r.a},${r.y})`);
    }
    for (const r of oracle.scipyAliases.bdtr) {
      assertRealClose(bdtr(r.k, r.n, r.p), r.val, 1e-11, `bdtr(${r.k},${r.n},${r.p})`);
    }
    expect(Number.isNaN(bdtr(-1, 5, 0.5))).toBe(true);
    for (const r of oracle.scipyAliases.chdtri) {
      assertRealClose(chdtri(r.v, r.y), r.val, 1e-9, `chdtri(${r.v},${r.y})`);
    }
    for (const r of oracle.scipyAliases.entr) {
      assertRealClose(entr(r.x), r.val, 1e-13, `entr(${r.x})`);
    }
    expect(entr(-1)).toBe(-Infinity);
    expect(entr(Infinity)).toBe(-Infinity);
    expect(Number.isNaN(entr(NaN))).toBe(true);
    for (const r of oracle.scipyAliases.gdtr) {
      assertRealClose(gdtr(r.a, r.b, r.x), r.val, 1e-11, `gdtr(${r.a},${r.b},${r.x})`);
    }
    for (const r of oracle.scipyAliases.gdtrix) {
      assertRealClose(gdtrix(r.a, r.b, r.p), r.val, 1e-9, `gdtrix(${r.a},${r.b},${r.p})`);
    }
    for (const r of oracle.scipyAliases.klDiv) {
      assertRealClose(klDiv(r.x, r.y), r.val, 1e-13, `klDiv(${r.x},${r.y})`);
    }
    expect(klDiv(1, 0)).toBe(Infinity);
    expect(klDiv(-1, 1)).toBe(Infinity);
    expect(Number.isNaN(klDiv(Infinity, 1))).toBe(true);
    expect(Number.isNaN(klDiv(1, Infinity))).toBe(true);
    for (const r of oracle.scipyAliases.nbdtr) {
      assertRealClose(nbdtr(r.k, r.n, r.p), r.val, 1e-11, `nbdtr(${r.k},${r.n},${r.p})`);
    }
    expect(Number.isNaN(nbdtr(-1, 5, 0.5))).toBe(true);
    for (const r of oracle.scipyAliases.pdtr) {
      assertRealClose(pdtr(r.k, r.m), r.val, 1e-11, `pdtr(${r.k},${r.m})`);
    }
    expect(Number.isNaN(pdtr(-1, 2))).toBe(true);
  });

  it('sincUnnormalized and kroneckerDelta match Mathematica/Mathcad definitions', () => {
    expect(sincUnnormalized(0)).toBe(1);
    assertRealClose(sincUnnormalized(Math.PI / 2), 2 / Math.PI, 1e-14, 'sincUnnormalized(pi/2)');
    assertRealClose(sincUnnormalized(1e-10), 1, 1e-14, 'sincUnnormalized(1e-10)');
    assertCxClose(
      sincUnnormalized(new Complex(0, 1)),
      [Math.sinh(1), 0],
      1e-14,
      'sincUnnormalized(i) = sinh(1)'
    );
    expect(sincUnnormalized(new Float64Array([0, Math.PI]))).toBeInstanceOf(Float64Array);
    expect(Number.isNaN(expectReal(sincUnnormalized(NaN)))).toBe(true);

    expect(kroneckerDelta(3, 3)).toBe(1);
    expect(kroneckerDelta(3, 4)).toBe(0);
    expect(kroneckerDelta(3, 3, 3)).toBe(1);
    expect(kroneckerDelta(3, 3, 4)).toBe(0);
    expect(Number.isNaN(kroneckerDelta(NaN, 1))).toBe(true);
  });
});

describe('#1627 CAS special-function derivatives, antiderivatives, expansions, inequalities, sums/prods, and quadrature', () => {
  it('derivative and casDerivative differentiate special functions accurately (numeric finite-diff check)', () => {
    const cases: Array<[string, (x: number) => number, number]> = [
      ['erf(x)', (x) => expectReal(erf(x)), 0.7],
      ['erfc(2*x)', (x) => expectReal(erfc(2 * x)), 0.4],
      ['erfi(x)', (x) => expectReal(erfi(x)), 0.6],
      ['gamma(x)', (x) => expectReal(gamma(x)), 2.3],
      ['lgamma(x)', (x) => expectReal(lgamma(x)), 2.3],
      ['besselJ0(x)', (x) => expectReal(besselJ0(x)), 1.7],
      ['besselJ1(x)', (x) => expectReal(besselJ1(x)), 1.7],
      ['besselJ(2, x)', (x) => expectReal(besselJ(2, x)), 2.5],
      ['besselY(1, x)', (x) => expectReal(besselY(1, x)), 2.5],
      ['besselI(1, x)', (x) => expectReal(besselI(1, x)), 1.5],
      ['besselK(1, x)', (x) => expectReal(besselK(1, x)), 1.5],
      ['lambertW(x)', (x) => expectReal(lambertW(x)), 1.5],
      ['sinIntegral(x)', (x) => expectReal(sinIntegral(x)), 2.0],
      ['cosIntegral(x)', (x) => expectReal(cosIntegral(x)), 2.0],
      ['expIntegralEi(x)', (x) => expectReal(expIntegralEi(x)), 1.5],
      ['logIntegral(x)', (x) => expectReal(logIntegral(x)), 2.5],
      ['fresnelC(x)', (x) => expectReal(fresnelC(x)), 1.2],
      ['fresnelS(x)', (x) => expectReal(fresnelS(x)), 1.2],
      ['airyAi(x)', (x) => expectReal(airyAi(x)), 0.8],
      ['airyBi(x)', (x) => expectReal(airyBi(x)), 0.8],
      ['ellipticK(x)', (x) => expectReal(ellipticK(x)), 0.4],
      ['ellipticE(x)', (x) => expectReal(ellipticE(x)), 0.4],
    ];
    const h = 1e-6;
    for (const [expr, fn, x0] of cases) {
      const dStr = casDerivative(expr, 'x');
      expect(dStr).toBe(String(derivative(expr, 'x')));
      const symVal = evaluate(dStr, { x: x0 });
      const fd = (fn(x0 + h) - fn(x0 - h)) / (2 * h);
      assertRealClose(symVal, fd, 1e-6, `derivative('${expr}', 'x') at ${x0}`);
    }
    // digamma -> trigamma
    const dg = casDerivative('digamma(x)', 'x');
    expect(dg).toContain('trigamma');
    const x0 = 2.5;
    const fdDigamma = (expectReal(digamma(x0 + h)) - expectReal(digamma(x0 - h))) / (2 * h);
    assertRealClose(trigamma(x0), fdDigamma, 1e-6, 'digamma derivative = trigamma');
  });

  it('symbolicIntegral and integrate produce exact special-function antiderivatives', () => {
    const cases: Array<[string, (x: number) => number, number]> = [
      ['exp(-x^2)', (x) => Math.exp(-x * x), 0.7],
      ['exp(-2*x^2)', (x) => Math.exp(-2 * x * x), 0.5],
      ['exp(x^2)', (x) => Math.exp(x * x), 0.6],
      ['sin(x)/x', (x) => Math.sin(x) / x, 1.5],
      ['cos(x)/x', (x) => Math.cos(x) / x, 1.5],
      ['exp(x)/x', (x) => Math.exp(x) / x, 1.2],
      ['1/log(x)', (x) => 1 / Math.log(x), 2.5],
      ['erf(x)', (x) => expectReal(erf(x)), 0.8],
      ['erfc(x)', (x) => expectReal(erfc(x)), 0.8],
      ['cos(pi*x^2/2)', (x) => Math.cos((Math.PI * x * x) / 2), 0.9],
      ['sin(pi*x^2/2)', (x) => Math.sin((Math.PI * x * x) / 2), 0.9],
    ];
    const h = 1e-6;
    for (const [expr, f, x0] of cases) {
      const F = symbolicIntegral(expr, 'x');
      expect(F.startsWith('integral('), `${expr} should integrate`).toBe(false);
      expect(integrate(expr, 'x')).toBe(F);
      const fd = (evaluate(F, { x: x0 + h }) - evaluate(F, { x: x0 - h })) / (2 * h);
      assertRealClose(fd, f(x0), 1e-6, `d/dx symbolicIntegral('${expr}') at ${x0}`);
    }
  });

  it('complexExpand, functionExpand, reduce, and fullSimplify cover Mathematica rows', () => {
    // complexExpand
    const e1 = complexExpand('exp(x + i*y)');
    expect(e1).toBe('exp(x)*cos(y) + i*exp(x)*sin(y)');
    assertCxClose(
      evaluate(e1, { x: 1.2, y: 0.7 }),
      [Math.exp(1.2) * Math.cos(0.7), Math.exp(1.2) * Math.sin(0.7)],
      1e-13,
      'complexExpand exp'
    );
    expect(complexExpand('sin(x + i*y)')).toBe('sin(x)*cosh(y) + i*cos(x)*sinh(y)');
    expect(complexExpand('cos(x + i*y)')).toBe('cos(x)*cosh(y) - i*sin(x)*sinh(y)');
    expect(complexExpand('abs(x + i*y)')).toBe('sqrt(x^2 + y^2)');
    expect(complexExpand('conj(x + i*y)')).toBe('x - i*y');

    // functionExpand
    expect(functionExpand('gamma(5)')).toBe('24');
    expect(functionExpand('gamma(1/2)')).toBe('sqrt(pi)');
    expect(functionExpand('gamma(x + 1)')).toBe('x*gamma(x)');
    expect(functionExpand('beta(a, b)')).toBe('gamma(a)*gamma(b)/gamma(a + b)');
    expect(functionExpand('erf(-x)')).toBe('-erf(x)');

    // reduce inequalities
    expect(reduce('x^2 < 4')).toBe('-2 < x && x < 2');
    expect(reduce('x^2 <= 4')).toBe('-2 <= x && x <= 2');
    expect(reduce('x^2 > 4')).toBe('x < -2 || x > 2');
    expect(reduce('2*x + 1 > 5')).toBe('x > 2');
    expect(reduce('-x + 3 <= 1')).toBe('x >= 2');
    expect(reduce('x^2 + 1 > 0')).toBe('true');
    expect(reduce('x^2 + 1 < 0')).toBe('false');
    expect(reduce('x^2 < 2')).toBe('-sqrt(2) < x && x < sqrt(2)');

    // fullSimplify
    expect(fullSimplify('sin(x)^2 + cos(x)^2')).toBe('1');
    expect(fullSimplify('cosh(x)^2 - sinh(x)^2')).toBe('1');
    expect(fullSimplify('log(exp(x))')).toBe('x');
    expect(fullSimplify('2*x + 3*x')).toBe('5*x');
    expect(fullSimplify('2*sin(x)^2 + 2')).toBe('2*sin(x)^2 + 2');
  });

  it('evaluate supports per-call arbitrary-precision digits without mutating global config', () => {
    const pi40 = evaluate('pi', undefined, { digits: 40 });
    expect(pi40).toBeInstanceOf(BigNumber);
    expect(String(pi40).startsWith('3.14159265358979323846264338327950288419')).toBe(true);
    // Subsequent call stays plain number
    expect(typeof evaluate('pi')).toBe('number');
    expect(() => evaluate('pi', undefined, { digits: 0 })).toThrow(RangeError);
  });

  it('tanhSinh integrates convergent improper integrals and throws on divergent ones', () => {
    assertRealClose(tanhSinh((x) => Math.exp(-x), 0, Infinity).value, 1, 1e-11, '∫_0^∞ e^-x');
    assertRealClose(
      tanhSinh((x) => Math.exp(-x * x), -Infinity, Infinity).value,
      Math.sqrt(Math.PI),
      1e-11,
      '∫_-∞^∞ e^-x^2'
    );
    assertRealClose(
      tanhSinh((x) => 1 / (1 + x * x), -Infinity, Infinity).value,
      Math.PI,
      1e-11,
      '∫_-∞^∞ 1/(1+x^2)'
    );
    assertRealClose(tanhSinh((x) => Math.exp(x), -Infinity, 0).value, 1, 1e-11, '∫_-∞^0 e^x');
    expect(() => tanhSinh(Math.exp, 0, Infinity)).toThrow(RangeError);
  });

  it('symbolicSum and symbolicProd handle symbolic upper bounds and convergent infinite series/products', () => {
    // Polynomial Faulhaber sums verified numerically at n = 10
    for (const [expr, expectedAt10] of [
      ['k', 55],
      ['k^2', 385],
      ['k^3', 3025],
      ['2*k + 1', 120],
    ] as const) {
      const closed = symbolicSum(expr, 'k', 1, 'n');
      assertRealClose(evaluate(closed, { n: 10 }), expectedAt10, 1e-13, `symbolicSum(${expr})`);
    }
    // Geometric finite & infinite
    assertRealClose(
      evaluate(symbolicSum('r^k', 'k', 0, 'n'), { r: 0.5, n: 5 }),
      (1 - Math.pow(0.5, 6)) / 0.5,
      1e-13,
      'finite geometric'
    );
    assertRealClose(
      evaluate(symbolicSum('(1/2)^k', 'k', 0, Infinity)),
      2,
      1e-13,
      'infinite geometric'
    );
    assertRealClose(
      evaluate(symbolicSum('1/k^2', 'k', 1, Infinity)),
      (Math.PI * Math.PI) / 6,
      1e-13,
      'Basel 1/k^2'
    );
    assertRealClose(
      evaluate(symbolicSum('1/factorial(k)', 'k', 0, Infinity)),
      Math.E,
      1e-13,
      'exp(1) series'
    );
    assertRealClose(
      evaluate(symbolicSum('(-1)^(k+1)/k', 'k', 1, Infinity)),
      Math.LN2,
      1e-13,
      'alternating harmonic'
    );
    expect(() => symbolicSum('2^k', 'k', 0, Infinity)).toThrow(RangeError);

    // symbolicProd
    expect(symbolicProd('k', 'k', 1, 'n')).toBe('factorial(n)');
    assertRealClose(evaluate(symbolicProd('2*k', 'k', 1, 'n'), { n: 4 }), 384, 1e-13, 'prod 2k');
    assertRealClose(
      evaluate(symbolicProd('(k + 1)/k', 'k', 1, 'n'), { n: 9 }),
      10,
      1e-13,
      'telescoping prod'
    );
    assertRealClose(
      evaluate(symbolicProd('1 - 1/k^2', 'k', 2, Infinity)),
      0.5,
      1e-13,
      'infinite telescoping prod'
    );
    assertRealClose(
      evaluate(symbolicProd('(4*k^2)/(4*k^2 - 1)', 'k', 1, Infinity)),
      Math.PI / 2,
      1e-13,
      'Wallis product'
    );
    expect(symbolicProd('k', 'k', 1, 5)).toBe('120');
  });
});
