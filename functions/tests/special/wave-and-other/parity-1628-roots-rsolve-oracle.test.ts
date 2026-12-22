/**
 * Differential oracle and edge-case tests for Issue #1628 (FN-SPEC-2):
 * Algebraic `Root`, holonomic `DifferenceRoot`, holonomic `DifferentialRoot`,
 * and symbolic linear recurrence solver `RSolve`.
 *
 * Reference oracles: mpmath 1.3.0 (dps=30), sympy 1.14.0, closed form identities.
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import {
  Root,
  root,
  DifferenceRoot,
  DifferentialRoot,
  RSolve,
  airyAi,
  evaluate,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

function relErr(got: number, ref: number): number {
  if (ref === 0) return Math.abs(got);
  return Math.abs((got - ref) / ref);
}

describe('Issue #1628: Root, DifferenceRoot, DifferentialRoot, and RSolve (mpmath & closed form)', () => {
  describe('Root(poly, index) — algebraic number root object', () => {
    it('computes real and complex roots in canonical Mathematica ordering to < 1e-14', () => {
      // x^2 - 2 = 0 -> [-sqrt(2), +sqrt(2)]
      const r1 = Root([-2, 0, 1], 1);
      const r2 = Root([-2, 0, 1], 2);
      expect(r1.kind).toBe('Root');
      expect(r1.degree).toBe(2);
      expect(r1.isReal).toBe(true);
      expect(r1.toNumber()).toBeCloseTo(-Math.SQRT2, 14);
      expect(r2.toNumber()).toBeCloseTo(Math.SQRT2, 14);
      expect(Object.isFrozen(r1)).toBe(true);
      expect(r2.toString()).toBe('Root([-2, 0, 1], 2)');

      // Bring radical: x^5 - x - 1 = 0 has 1 real root and 2 complex conjugate pairs
      // Real root from mpmath (dps=30): 1.167303978261418684256...
      const bring = Root('x^5 - x - 1', 1);
      expect(bring.isReal).toBe(true);
      expect(bring.degree).toBe(5);
      expect(relErr(bring.toNumber(), 1.1673039782614187)).toBeLessThan(1e-14);
      expect(Root([-1, -1, 0, 0, 0, 1], 1).toNumber()).toBeCloseTo(bring.toNumber(), 14);

      // Complex conjugate roots ordered by (Re, |Im|, Im): -i before +i
      const c1 = Root([1, 0, 1], 1);
      const c2 = Root([1, 0, 1], 2);
      expect(c1.isReal).toBe(false);
      expect(c1.toNumber()).toBeNaN();
      const c1Val = c1.toComplex();
      const c2Val = c2.toComplex();
      expect(c1Val).toBeInstanceOf(Complex);
      expect(c1Val.re).toBeCloseTo(0, 14);
      expect(c1Val.im).toBeCloseTo(-1, 14);
      expect(c2Val.re).toBeCloseTo(0, 14);
      expect(c2Val.im).toBeCloseTo(1, 14);

      // Cubic x^3 - 6x^2 + 11x - 6 = (x-1)(x-2)(x-3)
      expect(Root('x^3 - 6*x^2 + 11*x - 6', 1).toNumber()).toBeCloseTo(1, 13);
      expect(Root('x^3 - 6*x^2 + 11*x - 6', 2).toNumber()).toBeCloseTo(2, 13);
      expect(Root('x^3 - 6*x^2 + 11*x - 6', 3).toNumber()).toBeCloseTo(3, 13);

      // Leaves existing numeric `root` solver completely untouched
      expect(typeof root).toBe('function');
      expect(root((x: number) => x * x - 2, 1.5)).toBeCloseTo(Math.SQRT2, 10);
    });

    it('rejects out-of-range index, constant/zero polynomials, and invalid inputs', () => {
      expect(() => Root([5], 1)).toThrow(RangeError);
      expect(() => Root([0, 0, 0], 1)).toThrow(RangeError);
      expect(() => Root([-2, 0, 1], 0)).toThrow(RangeError);
      expect(() => Root([-2, 0, 1], 3)).toThrow(RangeError);
      expect(() => Root([-2, 0, 1], 1.5)).toThrow(RangeError);
      expect(() => Root('', 1)).toThrow(TypeError);
      expect(() => Root('x + y', 1)).toThrow(TypeError);
      expect(() => invokeRuntime(Root, 123, 1)).toThrow(TypeError);
      expect(() => invokeRuntime(Root, [-2, 0, 1], '1')).toThrow(TypeError);
    });
  });

  describe('DifferenceRoot(spec, n?) — holonomic recurrence object', () => {
    it('evaluates Fibonacci forward and backward, factorial, and inhomogeneous recurrences', () => {
      // Fibonacci: y(n+2) - y(n+1) - y(n) = 0, y(0) = 0, y(1) = 1
      const fib = DifferenceRoot({ coeffs: [-1, -1, 1], initial: [0, 1] });
      expect(fib.kind).toBe('DifferenceRoot');
      expect(fib.order).toBe(2);
      expect(Object.isFrozen(fib)).toBe(true);
      expect(fib.evaluate(0)).toBe(0);
      expect(fib.evaluate(1)).toBe(1);
      expect(fib.evaluate(10)).toBe(55);
      expect(fib.evaluate(20)).toBe(6765);
      // Negafibonacci: F(-k) = (-1)^(k+1) F(k)
      expect(fib.evaluate(-1)).toBe(1);
      expect(fib.evaluate(-2)).toBe(-1);
      expect(fib.evaluate(-6)).toBe(-8);
      expect(fib.sequence(7, 0)).toEqual([0, 1, 1, 2, 3, 5, 8]);

      // Direct 2-arg evaluation
      expect(DifferenceRoot({ coeffs: [-1, -1, 1], initial: [0, 1] }, 12)).toBe(144);

      // Variable-coefficient factorial: y(n+1) - (n+1)*y(n) = 0, y(0) = 1
      // Ascending polynomial coeffs for -(n+1) is [-1, -1]
      const fact = DifferenceRoot({ coeffs: [[-1, -1], 1], initial: [1] });
      expect(fact.evaluate(0)).toBe(1);
      expect(fact.evaluate(5)).toBe(120);
      expect(fact.evaluate(10)).toBe(3628800);

      // Inhomogeneous recurrence: y(n+1) - 2*y(n) = 1, y(0) = 0 -> y(n) = 2^n - 1
      const mersenne = DifferenceRoot({ coeffs: [-2, 1], rhs: 1, initial: [0] });
      expect(mersenne.evaluate(8)).toBe(255);
      expect(mersenne.evaluate(NaN)).toBeNaN();
    });

    it('throws clear errors on invalid specs, non-integer n, and singular coefficients', () => {
      const fib = DifferenceRoot({ coeffs: [-1, -1, 1], initial: [0, 1] });
      expect(() => fib.evaluate(2.5)).toThrow(RangeError);
      expect(() => invokeRuntime(fib.evaluate, '5')).toThrow(TypeError);
      expect(() => DifferenceRoot({ coeffs: [1], initial: [] })).toThrow(RangeError);
      expect(() => DifferenceRoot({ coeffs: [-1, -1, 1], initial: [0] })).toThrow(RangeError);
      // Singular leading coefficient at n = 0
      const sing = DifferenceRoot({ coeffs: [-1, (n) => n], initial: [1] });
      expect(() => sing.evaluate(2)).toThrow(RangeError);
      expect(() => invokeRuntime(DifferenceRoot, null)).toThrow(TypeError);
    });
  });

  describe('DifferentialRoot(spec, x?) — holonomic ODE object', () => {
    it('integrates exp, harmonic oscillator, inhomogeneous ODE, and Airy ODE to < 1e-10', () => {
      // y' - y = 0, y(0) = 1 -> y(x) = exp(x)
      const expObj = DifferentialRoot({ coeffs: [-1, 1], initial: [1] });
      expect(expObj.kind).toBe('DifferentialRoot');
      expect(expObj.order).toBe(1);
      expect(Object.isFrozen(expObj)).toBe(true);
      expect(relErr(expObj.evaluate(0), 1)).toBe(0);
      expect(relErr(expObj.evaluate(2), Math.exp(2))).toBeLessThan(1e-11);
      expect(relErr(expObj.evaluate(-1.5), Math.exp(-1.5))).toBeLessThan(1e-11);

      // y'' + y = 0, y(0) = 0, y'(0) = 1 -> y(x) = sin(x), y'(x) = cos(x)
      const sinObj = DifferentialRoot({ coeffs: [1, 0, 1], initial: [0, 1] });
      const [yVal, dyVal] = sinObj.evaluateWithDerivatives(2.3);
      expect(relErr(yVal, Math.sin(2.3))).toBeLessThan(1e-11);
      expect(relErr(dyVal, Math.cos(2.3))).toBeLessThan(1e-11);

      // Airy ODE: y'' - x*y = 0 with Ai(0), Ai'(0) -> Ai(x)
      const ai0 = 0.3550280538878172;
      const aiP0 = -0.2588194037928068;
      expect(
        relErr(
          DifferentialRoot({ coeffs: [(x) => -x, 0, 1], initial: [ai0, aiP0] }, 1.5),
          airyAi(1.5)
        )
      ).toBeLessThan(1e-10);
      expect(
        relErr(
          DifferentialRoot({ coeffs: [(x) => -x, 0, 1], initial: [ai0, aiP0] }, -2.0),
          airyAi(-2.0)
        )
      ).toBeLessThan(1e-10);

      // Inhomogeneous ODE: y' + y = 1, y(0) = 0 -> y(x) = 1 - exp(-x)
      expect(
        relErr(DifferentialRoot({ coeffs: [1, 1], rhs: 1, initial: [0] }, 1.2), 1 - Math.exp(-1.2))
      ).toBeLessThan(1e-11);

      expect(expObj.evaluate(NaN)).toBeNaN();
    });

    it('throws clear errors on invalid specs, non-finite x, and singular leading coefficients', () => {
      const expObj = DifferentialRoot({ coeffs: [-1, 1], initial: [1] });
      expect(() => expObj.evaluate(Infinity)).toThrow(RangeError);
      expect(() => invokeRuntime(expObj.evaluate, '1')).toThrow(TypeError);
      expect(() => DifferentialRoot({ coeffs: [1], initial: [] })).toThrow(RangeError);
      expect(() => DifferentialRoot({ coeffs: [1, 0, 1], initial: [0] })).toThrow(RangeError);
      // Singular leading coefficient x * y' - y = 0 at x0 = 0
      const sing = DifferentialRoot({ coeffs: [-1, [0, 1]], initial: [1], x0: 0 });
      expect(() => sing.evaluate(1)).toThrow(RangeError);
      expect(() => invokeRuntime(DifferentialRoot, null)).toThrow(TypeError);
    });
  });

  describe('RSolve — symbolic linear recurrence solver', () => {
    it('solves Fibonacci with exact radicals and matches both .evaluate(n) and MathTS evaluate()', () => {
      const fib = RSolve(['a(n+2) == a(n+1) + a(n)', 'a(0) == 0', 'a(1) == 1'], 'a', 'n');
      expect(fib.order).toBe(2);
      expect(fib.functionName).toBe('a');
      expect(fib.variable).toBe('n');
      expect(fib.particular).toBe('0');
      expect(fib.expression).toContain('sqrt(5)');
      const expected = [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55];
      for (let n = 0; n < expected.length; n++) {
        expect(fib.evaluate(n)).toBeCloseTo(expected[n], 11);
        const evalOut = evaluate(fib.expression, { n });
        expect(typeof evalOut === 'number' ? evalOut : NaN).toBeCloseTo(expected[n], 11);
      }
    });

    it('solves first-order homogeneous, constant/polynomial/geometric/resonance inhomogeneous recurrences', () => {
      // 1. First-order geometric: a(n+1) == 3*a(n), a(0) == 2 -> 2 * 3^n
      const g1 = RSolve(['a(n+1) == 3*a(n)', 'a(0) == 2'], 'a', 'n');
      expect(g1.evaluate(0)).toBeCloseTo(2, 12);
      expect(g1.evaluate(5)).toBeCloseTo(486, 11);

      // 2. Constant forcing: a(n+1) == 2*a(n) + 1, a(0) == 0 -> 2^n - 1
      const c1 = RSolve('a(n+1) == 2*a(n) + 1', 'a', 'n', { 0: 0 });
      for (let n = 0; n <= 8; n++) {
        expect(c1.evaluate(n)).toBeCloseTo(Math.pow(2, n) - 1, 11);
      }

      // 3. Polynomial forcing (sum of first n integers): a(n+1) == a(n) + n + 1, a(0) == 0 -> n*(n+1)/2
      const poly = RSolve(['a(n+1) == a(n) + n + 1', 'a(0) == 0'], 'a', 'n');
      for (let n = 0; n <= 10; n++) {
        expect(poly.evaluate(n)).toBeCloseTo((n * (n + 1)) / 2, 10);
      }

      // 4. Geometric forcing (non-resonant): a(n+1) == 2*a(n) + 3^n, a(0) == 1 -> 3^n
      const geom = RSolve(['a(n+1) == 2*a(n) + 3^n', 'a(0) == 1'], 'a', 'n');
      for (let n = 0; n <= 7; n++) {
        expect(geom.evaluate(n)).toBeCloseTo(Math.pow(3, n), 10);
      }

      // 5. Resonant geometric forcing: a(n+1) == 2*a(n) + 2^n, a(0) == 0 -> n * 2^(n-1)
      const res = RSolve(['a(n+1) == 2*a(n) + 2^n', 'a(0) == 0'], 'a', 'n');
      for (let n = 0; n <= 8; n++) {
        expect(res.evaluate(n)).toBeCloseTo(n * Math.pow(2, n - 1), 10);
      }
    });

    it('solves repeated roots, complex conjugate roots, undetermined constants, and factorial recurrence', () => {
      // Repeated root r = 2 (mult 2): a(n+2) - 4*a(n+1) + 4*a(n) == 0, a(0) = 1, a(1) = 4 -> (1 + n)*2^n
      const rep = RSolve(['a(n+2) - 4*a(n+1) + 4*a(n) == 0', 'a(0) == 1', 'a(1) == 4'], 'a', 'n');
      for (let n = 0; n <= 8; n++) {
        expect(rep.evaluate(n)).toBeCloseTo((1 + n) * Math.pow(2, n), 10);
      }

      // Complex conjugate roots: a(n+2) + a(n) == 0, a(0) = 1, a(1) = 0 -> cos(n*pi/2) = [1,0,-1,0,1,...]
      const osc = RSolve(['a(n+2) + a(n) == 0', 'a(0) == 1', 'a(1) == 0'], 'a', 'n');
      const oscExpected = [1, 0, -1, 0, 1, 0, -1, 0];
      for (let n = 0; n < oscExpected.length; n++) {
        expect(osc.evaluate(n)).toBeCloseTo(oscExpected[n], 10);
      }

      // Undetermined constant C1 when no initial condition is given
      const gen = RSolve('a(n+1) == 2*a(n)', 'a', 'n');
      expect(gen.expression).toContain('C1');
      expect(gen.evaluate(4, [3])).toBeCloseTo(48, 12);

      // First-order variable-coefficient factorial: a(n+1) == (n+1)*a(n), a(0) == 1 -> factorial(n)
      const fact = RSolve(['a(n+1) == (n + 1) * a(n)', 'a(0) == 1'], 'a', 'n');
      expect(fact.expression).toContain('factorial(n)');
      expect(fact.evaluate(0)).toBe(1);
      expect(fact.evaluate(6)).toBe(720);
      expect(fact.evaluate(8)).toBe(40320);

      // Accepts Mathematica bracket notation a[n] as well
      const mat = RSolve(['a[n+1] == 2*a[n]', 'a[0] == 5'], 'a[n]', 'n');
      expect(mat.evaluate(3)).toBeCloseTo(40, 12);
    });

    it('rejects nonlinear recurrences and invalid argument types', () => {
      expect(() => RSolve('a(n+1) == a(n)^2', 'a', 'n')).toThrow(Error);
      expect(() => RSolve([], 'a', 'n')).toThrow(TypeError);
      expect(() => invokeRuntime(RSolve, 42, 'a', 'n')).toThrow(TypeError);
      expect(() => RSolve('a(n+1) == a(n)', 'a', '123bad')).toThrow(TypeError);
    });
  });
});
