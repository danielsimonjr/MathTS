import { describe, expect, it } from 'vitest';
import {
  foxHReduce,
  functionAnalytic,
  functionBijective,
  functionContinuous,
  functionConvexity,
  functionDiscontinuities,
  functionMeromorphic,
  functionSurjective,
  meijerGReduce,
} from '../../../src/index.js';
import oracle from './cas-1618-ref.golden.json';
import { invokeRuntime } from '../../helpers/runtime-call.js';

describe(
  '#1618 Function analysis predicates & MeijerG/FoxH reductions (SymPy ' + oracle.sympy + ')',
  () => {
    describe('Rows 34 & 36: functionDiscontinuities and functionContinuous', () => {
      it('finds poles, jump discontinuities, and domain restrictions', () => {
        const d1 = functionDiscontinuities('1/(x^2 - 1)', 'x');
        expect(d1.isEverywhereContinuous).toBe(false);
        expect(d1.points).toEqual([-1, 1]);

        const d2 = functionDiscontinuities('1/(x^2 + 1)', 'x');
        expect(d2.isEverywhereContinuous).toBe(true);
        expect(d2.points).toEqual([]);

        expect(functionContinuous('x^2 + sin(x)', 'x')).toBe(true);
        expect(functionContinuous('abs(x)', 'x')).toBe(true);
        expect(functionContinuous('1/(x^2 + 1)', 'x')).toBe(true);
        expect(functionContinuous('1/x', 'x')).toBe(false);
        expect(functionContinuous('1/x', 'x', [1, 5])).toBe(true);
        expect(functionContinuous('1/x', 'x', [-1, 1])).toBe(false);
        expect(functionContinuous('tan(x)', 'x')).toBe(false);
        expect(functionContinuous('tan(x)', 'x', [-1, 1])).toBe(true);
        expect(functionContinuous('floor(x)', 'x')).toBe(false);
        expect(functionContinuous('log(x)', 'x')).toBe(false);
        expect(functionContinuous('log(x)', 'x', [1, 10])).toBe(true);
        expect(functionContinuous('gamma(x)', 'x')).toBe(false);
      });
    });

    describe('Rows 32 & 37: functionAnalytic and functionMeromorphic', () => {
      it('distinguishes real-analytic, complex-entire, and continuous-non-analytic functions', () => {
        expect(functionAnalytic('x^3 + sin(x) + exp(x)', 'x')).toBe(true);
        expect(functionAnalytic('1/(x^2 + 1)', 'x', 'reals')).toBe(true);
        expect(functionAnalytic('1/(x^2 + 1)', 'x', 'complexes')).toBe(false);
        expect(functionAnalytic('abs(x)', 'x')).toBe(false);
        expect(functionAnalytic('abs(x)', 'x', [1, 5])).toBe(true);
        expect(functionAnalytic('exp(x)', 'x', 'complexes')).toBe(true);
        expect(functionAnalytic('sin(x)', 'x', 'complexes')).toBe(true);
        expect(functionAnalytic('conj(x)', 'x', 'complexes')).toBe(false);
        expect(functionAnalytic('re(x)', 'x', 'complexes')).toBe(false);
      });

      it('identifies meromorphic functions vs essential singularities and branch cuts', () => {
        expect(functionMeromorphic('x^2 + 1', 'x')).toBe(true);
        expect(functionMeromorphic('1/x', 'x')).toBe(true);
        expect(functionMeromorphic('(x^2 + 1)/(x - 3)^2', 'x')).toBe(true);
        expect(functionMeromorphic('tan(x)', 'x')).toBe(true);
        expect(functionMeromorphic('gamma(x)', 'x')).toBe(true);
        expect(functionMeromorphic('exp(x)/sin(x)', 'x')).toBe(true);

        expect(functionMeromorphic('exp(1/x)', 'x')).toBe(false);
        expect(functionMeromorphic('sin(1/x)', 'x')).toBe(false);
        expect(functionMeromorphic('log(x)', 'x')).toBe(false);
        expect(functionMeromorphic('sqrt(x)', 'x')).toBe(false);
        expect(functionMeromorphic('abs(x)', 'x')).toBe(false);
        expect(functionMeromorphic('conj(x)', 'x')).toBe(false);
      });
    });

    describe('Row 35: functionConvexity', () => {
      it('classifies convex (1), concave (-1), affine (0), and neither (null)', () => {
        expect(functionConvexity('x^2', 'x')).toBe(1);
        expect(functionConvexity('exp(x)', 'x')).toBe(1);
        expect(functionConvexity('cosh(x)', 'x')).toBe(1);
        expect(functionConvexity('abs(x)', 'x')).toBe(1);
        expect(functionConvexity('x^4 + x^2', 'x')).toBe(1);

        expect(functionConvexity('-x^2', 'x')).toBe(-1);
        expect(functionConvexity('-abs(x)', 'x')).toBe(-1);
        expect(functionConvexity('log(x)', 'x', [1, 10])).toBe(-1);
        expect(functionConvexity('sqrt(x)', 'x', [0.5, 10])).toBe(-1);
        expect(functionConvexity('sin(x)', 'x', [0, Math.PI])).toBe(-1);
        expect(functionConvexity('sin(x)', 'x', [Math.PI, 2 * Math.PI])).toBe(1);
        expect(functionConvexity('1/x', 'x', [1, 10])).toBe(1);

        expect(functionConvexity('3*x + 2', 'x')).toBe(0);
        expect(functionConvexity('5', 'x')).toBe(0);

        expect(functionConvexity('x^3', 'x')).toBeNull();
        expect(functionConvexity('x^3', 'x', [0, 5])).toBe(1);
        expect(functionConvexity('sin(x)', 'x')).toBeNull();
        expect(functionConvexity('1/x', 'x')).toBeNull();
      });
    });

    describe('Rows 33 & 38: functionSurjective and functionBijective', () => {
      it('determines surjectivity and bijectivity across polynomials and elementary functions', () => {
        expect(functionSurjective('2*x + 1', 'x')).toBe(true);
        expect(functionSurjective('x^3 - 3*x', 'x')).toBe(true);
        expect(functionSurjective('x^2', 'x')).toBe(false);
        expect(functionSurjective('exp(x)', 'x')).toBe(false);
        expect(functionSurjective('exp(x)', 'x', 'reals', 'positiveReals')).toBe(true);
        expect(functionSurjective('sinh(x)', 'x')).toBe(true);
        expect(functionSurjective('sin(x)', 'x')).toBe(false);
        expect(functionSurjective('tan(x)', 'x')).toBe(true);
        expect(functionSurjective('1/x', 'x')).toBe(false);

        expect(functionBijective('2*x + 3', 'x')).toBe(true);
        expect(functionBijective('x^3', 'x')).toBe(true);
        expect(functionBijective('x^3 + x', 'x')).toBe(true);
        expect(functionBijective('x^3 - x', 'x')).toBe(false);
        expect(functionBijective('x^2', 'x')).toBe(false);
        expect(functionBijective('sinh(x)', 'x')).toBe(true);
        expect(functionBijective('exp(x)', 'x')).toBe(false);
        expect(functionBijective('exp(x)', 'x', 'reals', 'positiveReals')).toBe(true);
        expect(functionBijective('tan(x)', 'x')).toBe(false);
        expect(functionBijective('tan(x)', 'x', [-Math.PI / 2, Math.PI / 2])).toBe(true);
      });
    });

    describe('Rows 31 & 40: meijerGReduce and foxHReduce', () => {
      it('reduces all SymPy-verified elementary & special functions to Meijer G forms', () => {
        const eNeg = meijerGReduce('exp(-x)', 'x');
        expect(eNeg.orders).toEqual({ m: 1, n: 0, p: 0, q: 1 });
        expect(eNeg.b).toEqual([['0'], []]);
        expect(eNeg.argument).toBe('x');

        const s = meijerGReduce('sin(x)', 'x');
        expect(s.prefactor).toBe('sqrt(pi)');
        expect(s.orders).toEqual({ m: 1, n: 0, p: 0, q: 2 });
        expect(s.b).toEqual([['1/2'], ['0']]);
        expect(s.argument).toBe('x^2/4');

        const c = meijerGReduce('cos(x)', 'x');
        expect(c.b).toEqual([['0'], ['1/2']]);

        const lg = meijerGReduce('log(1 + x)', 'x');
        expect(lg.orders).toEqual({ m: 1, n: 2, p: 2, q: 2 });
        expect(lg.a).toEqual([['1', '1'], []]);
        expect(lg.b).toEqual([['1'], ['0']]);

        const at = meijerGReduce('atan(x)', 'x');
        expect(at.prefactor).toBe('1/2');
        expect(at.a).toEqual([['1/2', '1'], []]);

        const ef = meijerGReduce('erf(x)', 'x');
        expect(ef.prefactor).toBe('1/sqrt(pi)');
        expect(ef.orders).toEqual({ m: 1, n: 1, p: 1, q: 2 });

        const efc = meijerGReduce('erfc(x)', 'x');
        expect(efc.orders).toEqual({ m: 2, n: 0, p: 1, q: 2 });

        const bj = meijerGReduce('besselJ(0, x)', 'x');
        expect(bj.orders).toEqual({ m: 1, n: 0, p: 0, q: 2 });
        expect(bj.b).toEqual([['0'], ['0']]);

        const bk = meijerGReduce('besselK(1, x)', 'x');
        expect(bk.prefactor).toBe('1/2');
        expect(bk.b).toEqual([['1/2', '-1/2'], []]);

        const sincForm = meijerGReduce('sin(x)/x', 'x');
        expect(sincForm.prefactor).toBe('sqrt(pi)/2');
        expect(sincForm.b).toEqual([['0'], ['-1/2']]);

        // Additional MeijerG families: neg, scalar mul/div, powers, hyperbolic, inverse trig, Bessel I/Y/K, shift identity
        expect(meijerGReduce('-exp(-x)', 'x').prefactor).toBe('-1');
        expect(meijerGReduce('3*sin(x)', 'x').prefactor).toBe('3*sqrt(pi)');
        expect(meijerGReduce('cos(x)/2', 'x').prefactor).toBe('(sqrt(pi))/2');
        expect(meijerGReduce('exp(-x)/2', 'x').prefactor).toBe('1/2');
        expect(meijerGReduce('x^2*exp(-x)', 'x').b).toEqual([['2'], []]);
        expect(meijerGReduce('1/(1 + x)^2', 'x').a).toEqual([['-1'], []]);
        expect(meijerGReduce('(1 + x)^(-2)', 'x').a).toEqual([['-1'], []]);
        expect(meijerGReduce('sqrt(1 + x)', 'x').a).toEqual([['3/2'], []]);
        expect(meijerGReduce('sinh(x)', 'x').prefactor).toBe('-i*sqrt(pi)');
        expect(meijerGReduce('cosh(x)', 'x').argument).toBe('-x^2/4');
        expect(meijerGReduce('asin(x)', 'x').prefactor).toBe('-i/(2*sqrt(pi))');
        expect(meijerGReduce('asinh(x)', 'x').prefactor).toBe('1/(2*sqrt(pi))');
        expect(meijerGReduce('atanh(x)', 'x').prefactor).toBe('-i/2');
        expect(meijerGReduce('besselI(0, x)', 'x').prefactor).toBe('1');
        expect(meijerGReduce('besselI(1, x)', 'x').prefactor).toBe('-i');
        expect(meijerGReduce('besselI(v, x)', 'x').prefactor).toBe('(-i)^(v)');
        expect(meijerGReduce('besselY(0, x)', 'x').orders).toEqual({ m: 2, n: 0, p: 1, q: 3 });

        // Verify every oracle entry produces a valid MeijerGForm
        for (const row of oracle.meijerG) {
          const mg = meijerGReduce(row.source, 'x');
          expect(mg.text).toContain('MeijerG(');
        }
      });

      it('reduces stretched exponentials, Mittag-Leffler, and Meijer G lifts to Fox H forms', () => {
        const stretched = foxHReduce('exp(-x^2)', 'x');
        expect(stretched.prefactor).toBe('1/2');
        expect(stretched.b[0]).toEqual([{ param: '0', scale: '1/2' }]);
        expect(stretched.argument).toBe('x');
        expect(stretched.text).toContain('FoxH(');

        const stretchedFrac = foxHReduce('exp(-2*x^(3/2))', 'x');
        expect(stretchedFrac.b[0][0].scale).toBe('2/3');
        expect(stretchedFrac.text).toContain('FoxH(');

        const ml2 = foxHReduce('mittagLeffler(1/2, -x)', 'x');
        expect(ml2.orders).toEqual({ m: 1, n: 1, p: 1, q: 2 });

        const ml = foxHReduce('mittagLeffler(alpha, beta, -x)', 'x');
        expect(ml.orders).toEqual({ m: 1, n: 1, p: 1, q: 2 });
        expect(ml.b[1]).toEqual([{ param: '1 - beta', scale: 'alpha' }]);

        const lifted = foxHReduce('sin(x)', 'x');
        expect(lifted.prefactor).toBe('sqrt(pi)');
        expect(lifted.b[0]).toEqual([{ param: '1/2', scale: '1' }]);
        expect(lifted.b[1]).toEqual([{ param: '0', scale: '1' }]);
      });

      it('covers extended discontinuity, continuity, analyticity, meromorphicity, convexity, and surjectivity branches', () => {
        // Trig, step, branch-cut, and inverse-trig discontinuities
        expect(functionDiscontinuities('cot(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('sec(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('csc(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('ceil(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('round(x)', 'x').conditions.length).toBeGreaterThanOrEqual(
          1
        );
        expect(functionDiscontinuities('frac(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('sign(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('log(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('sqrt(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('asin(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('acos(x)', 'x').conditions.length).toBeGreaterThanOrEqual(1);
        expect(functionDiscontinuities('atanh(x)', 'x').conditions.length).toBeGreaterThanOrEqual(
          1
        );
        expect(functionDiscontinuities('1/(x^2 - 1)', 'x').points.length).toBeGreaterThanOrEqual(2);

        // Interval-scoped continuity, analyticity, meromorphicity
        expect(functionContinuous('1/(x^2 - 1)', 'x', [2, 5])).toBe(true);
        expect(functionContinuous('1/(x^2 - 1)', 'x', [-2, 2])).toBe(false);
        expect(functionContinuous('sqrt(x)', 'x', [1, 4])).toBe(true);
        expect(functionContinuous('log(x)', 'x', [1, 4])).toBe(true);
        expect(functionContinuous('tan(x)', 'x', [-1, 1])).toBe(true);
        expect(functionContinuous('tan(x)', 'x', [0, 3])).toBe(false);
        expect(functionContinuous('floor(x)', 'x', [0.2, 0.8])).toBe(true);
        expect(functionContinuous('floor(x)', 'x', [0, 2])).toBe(false);

        expect(functionAnalytic('exp(x) + cos(x)', 'x')).toBe(true);
        expect(functionAnalytic('abs(x)', 'x', [1, 5])).toBe(true);
        expect(functionAnalytic('abs(x)', 'x', [-1, 1])).toBe(false);
        expect(functionAnalytic('sqrt(x)', 'x', [1, 5])).toBe(true);
        expect(functionAnalytic('1/x', 'x', [1, 5])).toBe(true);
        expect(functionAnalytic('1/x', 'x', [-1, 1])).toBe(false);

        expect(functionMeromorphic('1/(x^2 + 1)', 'x')).toBe(true);
        expect(functionMeromorphic('tan(x)', 'x')).toBe(true);
        expect(functionMeromorphic('sqrt(x)', 'x')).toBe(false);
        expect(functionMeromorphic('log(x)', 'x')).toBe(false);
        expect(functionMeromorphic('exp(1/x)', 'x')).toBe(false);
        expect(functionMeromorphic('abs(x)', 'x')).toBe(false);

        // Convexity across intervals
        expect(functionConvexity('x^3', 'x', [0, 5])).toBe(1);
        expect(functionConvexity('x^3', 'x', [-5, 0])).toBe(-1);
        expect(functionConvexity('log(x)', 'x', [0.5, 5])).toBe(-1);
        expect(functionConvexity('1/x', 'x', [0.5, 5])).toBe(1);
        expect(functionConvexity('sin(x)', 'x', [0, 3])).toBe(-1);

        // Surjectivity & bijectivity with explicit domains/codomains
        expect(functionSurjective('x^3', 'x', 'reals', 'reals')).toBe(true);
        expect(functionSurjective('exp(x)', 'x', 'reals', 'positiveReals')).toBe(true);
        expect(functionSurjective('exp(x)', 'x', 'reals', 'reals')).toBe(false);
        expect(functionSurjective('x^2', 'x', 'reals', 'nonNegativeReals')).toBe(true);
        expect(functionSurjective('2*x + 1', 'x', [0, 2], [1, 5])).toBe(true);
        expect(functionSurjective('2*x + 1', 'x', [0, 2], [0, 10])).toBe(false);
        expect(functionBijective('sin(x)', 'x', [-1.5, 1.5], [Math.sin(-1.5), Math.sin(1.5)])).toBe(
          true
        );
        expect(functionBijective('x^2', 'x', [0, 3], [0, 9])).toBe(true);
        expect(functionBijective('x^2', 'x', [-3, 3], [0, 9])).toBe(false);
      });

      it('rejects invalid types and unsupported inputs cleanly', () => {
        for (const fn of [
          functionDiscontinuities,
          functionContinuous,
          functionAnalytic,
          functionMeromorphic,
          functionConvexity,
          functionSurjective,
          functionBijective,
          meijerGReduce,
          foxHReduce,
        ]) {
          expect(() => invokeRuntime(fn, 123)).toThrow(TypeError);
        }
        expect(() => meijerGReduce('unknownFn(x)', 'x')).toThrow();
        expect(() => foxHReduce('unknownFn(x)', 'x')).toThrow();
      });
    });
  }
);
