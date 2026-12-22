import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  $Assumptions,
  Booleans,
  NegativeIntegers,
  NegativeRationals,
  NegativeReals,
  NonNegativeIntegers,
  NonNegativeRationals,
  NonNegativeReals,
  NonPositiveIntegers,
  NonPositiveRationals,
  NonPositiveReals,
  PositiveIntegers,
  PositiveRationals,
  PositiveReals,
  assume,
  assumeAlso,
  assumeFunction,
  assumptionsOf,
  casSimplify,
  clearAssumptions,
  combine,
  complexExpand,
  complexityFunction,
  evaluate,
  excludedForms,
  fullSimplify,
  functionExpand,
  generateConditions,
  getAssumptions,
  powerExpand,
  refine,
  timeConstraint,
  transformationFunctions,
  trigExpand,
  trigFactor,
  trigReduce,
  withAssumptions,
} from '../../../src/index.js';
import { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import oracle from './cas-1618-ref.golden.json';
import { invokeRuntime } from '../../helpers/runtime-call.js';

function close(actual: unknown, expected: number, rel = 1e-12): void {
  if (typeof actual !== 'number') {
    throw new TypeError(`Expected real number, got ${typeof actual}`);
  }
  expect(Number.isFinite(actual)).toBe(true);
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(rel * Math.max(1, Math.abs(expected)));
}

describe(
  '#1618 CAS simplify, trig, powerExpand, combine & assumptions (SymPy ' + oracle.sympy + ')',
  () => {
    beforeEach(() => clearAssumptions());
    afterEach(() => clearAssumptions());

    describe('Row 1: casSimplify and fullSimplify (rational cancel, trig, exp/log, exact rationals, decimals)', () => {
      it('cancels univariate and multivariate rationals and applies trig/exp/log identities', () => {
        expect(casSimplify('(x^2 - 1)/(x - 1)')).toBe('x + 1');
        expect(fullSimplify('(x^2 - 1)/(x - 1)')).toBe('x + 1');
        expect(casSimplify('(x^2 - y^2)/(x - y)')).toBe('x + y');
        expect(casSimplify('sin(x)^2 + cos(x)^2')).toBe('1');
        expect(fullSimplify('sin(x)^2 + cos(x)^2')).toBe('1');
        expect(casSimplify('3*sin(x)^2 + 3*cos(x)^2')).toBe('3');
        expect(casSimplify('cosh(x)^2 - sinh(x)^2')).toBe('1');
        expect(casSimplify('sec(x)^2 - tan(x)^2')).toBe('1');
        expect(casSimplify('csc(x)^2 - cot(x)^2')).toBe('1');
        expect(casSimplify('sin(x)/cos(x)')).toBe('tan(x)');
        expect(casSimplify('sin(x)*csc(x)')).toBe('1');
        expect(casSimplify('cos(x)*sec(x)')).toBe('1');
        expect(casSimplify('tan(x)*cot(x)')).toBe('1');
        expect(casSimplify('exp(log(x))')).toBe('x');
        expect(casSimplify('exp(ln(x))')).toBe('x');
        expect(casSimplify('exp(0)')).toBe('1');
        expect(casSimplify('log(1)')).toBe('0');
        expect(casSimplify('log(e)')).toBe('1');
        expect(casSimplify('sin(0)')).toBe('0');
        expect(casSimplify('cos(0)')).toBe('1');
        expect(casSimplify('sin(pi/2)')).toBe('1');
        expect(casSimplify('cos(pi)')).toBe('-1');
        expect(casSimplify('tan(pi/4)')).toBe('1');
        expect(casSimplify('sqrt(9)')).toBe('3');
        expect(casSimplify('sqrt(x)^2')).toBe('x');
      });

      it('preserves exact rational coefficients and never corrupts decimals', () => {
        expect(casSimplify('1/2 + 1/3')).toBe('5/6');
        const ratLin = casSimplify('1/2*x + 1/3*x');
        expect(ratLin).toMatch(/5.*6/);
        expect(evaluate(ratLin, { x: 6 })).toBeCloseTo(5, 12);

        // Regression pin from #1618: must not corrupt decimals into `0.5*x.25*x`
        const dec1 = casSimplify('0.5*x+0.25*x');
        const dec2 = fullSimplify('0.5*x+0.25*x');
        expect(dec1).not.toMatch(/x\.25/);
        expect(dec2).not.toMatch(/x\.25/);
        expect(evaluate(dec1, { x: 4 })).toBeCloseTo(3, 12);
        expect(evaluate(dec2, { x: 4 })).toBeCloseTo(3, 12);
      });

      it.each(oracle.simplify)(
        'casSimplify & fullSimplify match SymPy oracle on $source',
        ({ source, values }) => {
          for (const fn of [casSimplify, fullSimplify]) {
            const out = fn(source);
            oracle.points.forEach((pt, idx) => {
              close(evaluate(out, pt), values[idx]);
            });
          }
        }
      );
    });

    describe('Row 3: powerExpand (AST-based + assumption-aware)', () => {
      it('expands powers, roots, and logarithms over the AST', () => {
        expect(powerExpand('log(x*y)')).toBe('log(x) + log(y)');
        expect(powerExpand('log(x/y)')).toBe('log(x) - log(y)');
        expect(powerExpand('log(x^3)')).toBe('3*log(x)');
        expect(powerExpand('ln(a*b*c)')).toBe('ln(a) + ln(b) + ln(c)');
        expect(powerExpand('log(exp(x))')).toBe('x');
        expect(powerExpand('sqrt(x^2)')).toBe('x');
        expect(powerExpand('sqrt(x*y)')).toBe('sqrt(x)*sqrt(y)');
        expect(powerExpand('(a*b)^3')).toBe('a^3 * b^3');
        expect(powerExpand('(a^2)^3')).toBe('a^6');
        expect(powerExpand('(exp(a))^b')).toBe('exp(a*b)');
      });

      it('respects explicit negative or real-only assumptions in powerExpand', () => {
        expect(powerExpand('sqrt(x^2)', { assumptions: 'x < 0' })).toBe('-x');
        expect(powerExpand('sqrt(x^2)', { assumptions: { x: 'real' } })).toBe('abs(x)');
        assume('y', 'negative');
        expect(powerExpand('sqrt(y^2)')).toBe('-y');
      });

      it.each(oracle.powerExpand)('matches SymPy oracle on $source', ({ source, values }) => {
        const out = powerExpand(source);
        oracle.points.forEach((pt, idx) => {
          close(evaluate(out, pt), values[idx]);
        });
      });
    });

    describe('Rows 4, 7, 20, 21, 25, 42-50, 54-56: Assumptions, refine, assumeAlso, assumeFunction, $Assumptions & 13 Domains', () => {
      it('consults global and local assumptions in refine and casSimplify', () => {
        expect(casSimplify('sqrt(x^2)')).toBe('sqrt(x^2)');
        assume('x', 'positive');
        expect(casSimplify('sqrt(x^2)')).toBe('x');
        expect(casSimplify('abs(x)')).toBe('x');
        expect(casSimplify('sign(x)')).toBe('1');
        expect(casSimplify('log(exp(x))')).toBe('x');
        expect(refine('sqrt(x^2)')).toBe('x');

        clearAssumptions();
        expect(refine('sqrt(x^2)', 'x > 0')).toBe('x');
        expect(refine('sqrt(x^2)', 'x < 0')).toBe('-x');
        expect(refine('sqrt(x^2)', 'x in Reals')).toBe('abs(x)');
        expect(refine('abs(y)', { y: 'negative' })).toBe('-y');
        expect(refine('sign(y)', { y: NegativeReals })).toBe('-1');
        expect(refine('sin(n*pi)', { n: 'integer' })).toBe('0');
        expect(refine('cos(2*n*pi)', { n: PositiveIntegers })).toBe('1');
        expect(refine('floor(n)', { n: 'integer' })).toBe('n');
        expect(refine('frac(n)', { n: 'integer' })).toBe('0');
        expect(refine('re(z) + im(z)', { z: 'real' })).toBe('z');
      });

      it('supports assumeAlso, replace option, assumeFunction, $Assumptions, and withAssumptions', () => {
        assume('x', 'real');
        assumeAlso('x', 'positive');
        expect(getAssumptions('x').has('real')).toBe(true);
        expect(getAssumptions('x').has('positive')).toBe(true);

        assume('x', 'negative', { replace: true });
        expect(getAssumptions('x').has('positive')).toBe(false);
        expect(getAssumptions('x').has('negative')).toBe(true);
        expect(assumptionsOf('x').has('real')).toBe(true);
        expect(assumptionsOf('x').has('nonpositive')).toBe(true);

        // Row 20: assume on functions
        assumeFunction('f', 'positive');
        expect(refine('sqrt(f(x)^2)')).toBe('f(x)');
        expect(refine('abs(f(x))')).toBe('f(x)');
        assume('g(x) < 0');
        expect(refine('sqrt(g(x)^2)')).toBe('-g(x)');

        // Row 21: $Assumptions controller
        $Assumptions.set('a > 0 && b < 0');
        expect($Assumptions.has('a', 'positive')).toBe(true);
        expect($Assumptions.has('b', 'negative')).toBe(true);
        expect($Assumptions.size).toBe(2);
        expect($Assumptions.get().a).toContain('positive');
        $Assumptions.add('c', PositiveIntegers);
        expect($Assumptions.has('c', 'integer')).toBe(true);
        $Assumptions.clear('a');
        expect($Assumptions.has('a', 'positive')).toBe(false);

        // Scoped withAssumptions restores prior state
        const inside = withAssumptions('w > 0', () => refine('sqrt(w^2)'));
        expect(inside).toBe('w');
        expect(assumptionsOf('w').size).toBe(0);
      });

      it('validates all 13 mathematical domain constants and accepts them in assume()', () => {
        expect(Booleans.contains(true)).toBe(true);
        expect(Booleans.contains(false)).toBe(true);
        expect(Booleans.contains(1)).toBe(false);

        expect(PositiveIntegers.contains(5)).toBe(true);
        expect(PositiveIntegers.contains(0)).toBe(false);
        expect(PositiveIntegers.contains(1.5)).toBe(false);
        expect(PositiveRationals.contains(new Fraction(3, 4))).toBe(true);
        expect(PositiveRationals.contains(-1)).toBe(false);
        expect(PositiveReals.contains(0.25)).toBe(true);
        expect(PositiveReals.contains(0)).toBe(false);
        expect(PositiveReals.contains(NaN)).toBe(false);
        expect(PositiveReals.contains(Infinity)).toBe(false);

        expect(NegativeIntegers.contains(-3)).toBe(true);
        expect(NegativeIntegers.contains(0)).toBe(false);
        expect(NegativeRationals.contains(new Fraction(-2, 5))).toBe(true);
        expect(NegativeReals.contains(-0.1)).toBe(true);

        expect(NonNegativeIntegers.contains(0)).toBe(true);
        expect(NonNegativeIntegers.contains(-1)).toBe(false);
        expect(NonNegativeRationals.contains(new Fraction(0, 1))).toBe(true);
        expect(NonNegativeReals.contains(0)).toBe(true);
        expect(NonNegativeReals.contains(-0.01)).toBe(false);

        expect(NonPositiveIntegers.contains(0)).toBe(true);
        expect(NonPositiveIntegers.contains(-4)).toBe(true);
        expect(NonPositiveIntegers.contains(1)).toBe(false);
        expect(NonPositiveRationals.contains(new Fraction(-1, 2))).toBe(true);
        expect(NonPositiveReals.contains(0)).toBe(true);
        expect(NonPositiveReals.contains(0.01)).toBe(false);

        for (const dom of [
          Booleans,
          PositiveIntegers,
          PositiveRationals,
          PositiveReals,
          NegativeIntegers,
          NegativeRationals,
          NegativeReals,
          NonNegativeIntegers,
          NonNegativeRationals,
          NonNegativeReals,
          NonPositiveIntegers,
          NonPositiveRationals,
          NonPositiveReals,
        ]) {
          assume('v', dom, { replace: true });
          expect(assumptionsOf('v').has(dom.name)).toBe(true);
        }
      });
    });

    describe('Rows 5 & 19: trigReduce, trigExpand, trigFactor, complexExpand, functionExpand', () => {
      it('reduces powers and products of trig/hyperbolic functions', () => {
        expect(trigReduce('sin(x)^2')).toBe('(1 - cos(2*x))/2');
        expect(trigReduce('cos(x)^2')).toBe('(1 + cos(2*x))/2');
        expect(trigReduce('sin(x)^2 + cos(x)^2')).toBe('1');
        expect(trigReduce('cos(x)^2 - sin(x)^2')).toBe('cos(2*x)');
        expect(trigReduce('sin(x)*cos(x)')).toBe('sin(2*x)/2');
      });

      it.each(oracle.trigReduce)(
        'trigReduce matches SymPy oracle on $source',
        ({ source, values }) => {
          const out = trigReduce(source);
          // Reduced form should not retain `^2` or `^3` on sin/cos
          expect(out).not.toMatch(/(?:sin|cos|sinh|cosh)\([^)]*\)\^[23]/);
          oracle.points.forEach((pt, idx) => {
            close(evaluate(out, pt), values[idx]);
          });
        }
      );

      it.each(oracle.trigExpand)(
        'trigExpand matches SymPy oracle on $source',
        ({ source, values }) => {
          const out = trigExpand(source);
          oracle.points.forEach((pt, idx) => {
            close(evaluate(out, pt), values[idx]);
          });
        }
      );

      it.each(oracle.trigFactor)(
        'trigFactor matches SymPy oracle on $source',
        ({ source, values }) => {
          const out = trigFactor(source);
          expect(out).not.toBe(source);
          oracle.points.forEach((pt, idx) => {
            close(evaluate(out, pt), values[idx]);
          });
        }
      );

      it('expands complex expressions and elementary/special functions over AST', () => {
        expect(complexExpand('exp(i*x)')).toBe('cos(x) + i*sin(x)');
        expect(complexExpand('exp(a + i*b)')).toBe('exp(a)*cos(b) + i*exp(a)*sin(b)');
        expect(complexExpand('re(a + i*b)')).toBe('a');
        expect(complexExpand('im(a + i*b)')).toBe('b');
        expect(complexExpand('conj(a + i*b)')).toBe('a - i*b');
        expect(complexExpand('abs(a + i*b)')).toBe('sqrt(a^2 + b^2)');

        expect(functionExpand('tan(x)')).toBe('sin(x)/cos(x)');
        expect(functionExpand('cot(x)')).toBe('cos(x)/sin(x)');
        expect(functionExpand('sec(x)')).toBe('1/cos(x)');
        expect(functionExpand('csc(x)')).toBe('1/sin(x)');
        expect(functionExpand('beta(a, b)')).toBe('gamma(a)*gamma(b)/gamma(a + b)');
        expect(functionExpand('sinc(x)')).toBe('sin(x)/x');
        expect(functionExpand('gamma(x + 1)')).toBe('x*gamma(x)');
      });
    });

    describe('Row 9: MATLAB combine(expr, target)', () => {
      it('combines log, exp, power, sincos, atan, gamma, and target arrays', () => {
        expect(combine('log(a) + log(b)', 'log')).toBe('log(a*b)');
        expect(combine('log(a) - log(b)', 'log')).toBe('log(a/b)');
        expect(combine('exp(a)*exp(b)', 'exp')).toBe('exp(a + b)');
        expect(combine('exp(a)/exp(b)', 'exp')).toBe('exp(a - b)');
        expect(combine('x^a * x^b', 'power')).toBe('x^(a + b)');
        expect(combine('x^a * y^a', 'power')).toBe('(x*y)^a');
        expect(combine('2*sin(x)*cos(x)', 'sincos')).toBe('sin(2*x)');
        expect(combine('x*gamma(x)', 'gamma')).toBe('gamma(x + 1)');
        expect(combine('log(a) + log(b) + exp(x)*exp(y)', ['log', 'exp'])).toBe(
          'log(a*b) + exp(x + y)'
        );
        expect(combine('log(a) + log(b)', 'log', { ignoreAnalyticConstraints: true })).toBe(
          'log(a*b)'
        );
      });

      it.each(oracle.combine)(
        'combine($source, $target) matches SymPy oracle',
        ({ source, target, values }) => {
          const out = combine(source, target as 'log' | 'exp' | 'power' | 'sincos' | 'atan');
          oracle.points.forEach((pt, idx) => {
            close(evaluate(out, pt), values[idx]);
          });
        }
      );
    });

    describe('Rows 26, 28, 39, 61, 62: ComplexityFunction, ExcludedForms, GenerateConditions, TimeConstraint, TransformationFunctions', () => {
      it('supports ComplexityFunction, ExcludedForms, TransformationFunctions, TimeConstraint, and GenerateConditions', () => {
        expect(complexityFunction('x')).toBeLessThan(complexityFunction('x^2 + 2*x + 1'));

        // ExcludedForms protects matching subexpressions
        const protectedForm = casSimplify('(x^2 - 1)/(x - 1)', {
          excludedForms: excludedForms('(x^2 - 1)/(x - 1)'),
        });
        expect(protectedForm).toBe('(x^2 - 1)/(x - 1)');

        // TransformationFunctions runs custom rewriters and picks lowest complexity
        const customTf = casSimplify('x + x', {
          transformationFunctions: transformationFunctions('automatic', (s) =>
            s === '2*x' ? 'z' : s
          ),
          complexityFunction: (s) => (s === 'z' ? 1 : 100),
        });
        expect(customTf).toBe('z');

        // TimeConstraint validates budget and works as option
        const tc = timeConstraint(2.5);
        expect(tc.seconds).toBe(2.5);
        expect(casSimplify('sin(x)^2 + cos(x)^2', { timeConstraint: tc })).toBe('1');
        expect(() => timeConstraint(0)).toThrow(RangeError);
        expect(() => timeConstraint(-1)).toThrow(RangeError);
        expect(() => timeConstraint(NaN)).toThrow(RangeError);

        // GenerateConditions records cancellation & domain conditions
        const gc1 = generateConditions('(x^2 - 1)/(x - 1)');
        expect(gc1.simplified).toBe('x + 1');
        expect(gc1.conditions).toContain('x - 1 != 0');

        const gc2 = generateConditions('sqrt(x^2)', { assumptions: 'x > 0' });
        expect(gc2.simplified).toBe('x');
        expect(gc2.conditions).toContain('x >= 0');
      });

      it('rejects wrong argument types with clear TypeError', () => {
        expect(() => invokeRuntime(complexityFunction, 42)).toThrow(TypeError);
        expect(() => invokeRuntime(refine, 42)).toThrow(TypeError);
        expect(() => invokeRuntime(powerExpand, 42)).toThrow(TypeError);
        expect(() => invokeRuntime(trigReduce, 42)).toThrow(TypeError);
        expect(() => invokeRuntime(trigExpand, 42)).toThrow(TypeError);
        expect(() => invokeRuntime(trigFactor, 42)).toThrow(TypeError);
        expect(() => invokeRuntime(timeConstraint, '5')).toThrow(TypeError);
        expect(() => invokeRuntime(generateConditions, null)).toThrow(TypeError);
      });

      it('exercises all 13 assumption domains, $Assumptions API, and compound sign/real/integer inference', () => {
        const fPos = new Fraction(3, 2);
        const fNeg = new Fraction(-5, 2);
        const fZero = new Fraction(0, 1);
        const fIntPos = new Fraction(4, 1);
        const bnPos = new BigNumber('2.5');
        const bnNeg = new BigNumber('-3');
        const bnZero = new BigNumber('0');

        expect(Booleans.contains(true)).toBe(true);
        expect(Booleans.contains(false)).toBe(true);
        expect(Booleans.contains(1)).toBe(false);

        expect(PositiveIntegers.contains(3n)).toBe(true);
        expect(PositiveIntegers.contains(0n)).toBe(false);
        expect(PositiveIntegers.contains(fIntPos)).toBe(true);
        expect(PositiveIntegers.contains(fPos)).toBe(false);
        expect(PositiveIntegers.contains(new BigNumber('5'))).toBe(true);
        expect(PositiveIntegers.contains(bnPos)).toBe(false);
        expect(PositiveIntegers.contains(NaN)).toBe(false);

        expect(NegativeIntegers.contains(-2n)).toBe(true);
        expect(NegativeIntegers.contains(bnNeg)).toBe(true);
        expect(NegativeIntegers.contains(0)).toBe(false);

        expect(NonNegativeIntegers.contains(0n)).toBe(true);
        expect(NonNegativeIntegers.contains(bnZero)).toBe(true);
        expect(NonNegativeIntegers.contains(-1)).toBe(false);

        expect(NonPositiveIntegers.contains(0n)).toBe(true);
        expect(NonPositiveIntegers.contains(-4n)).toBe(true);
        expect(NonPositiveIntegers.contains(2)).toBe(false);

        expect(PositiveRationals.contains(fPos)).toBe(true);
        expect(PositiveRationals.contains(fNeg)).toBe(false);
        expect(PositiveRationals.contains(2n)).toBe(true);
        expect(PositiveRationals.contains(bnPos)).toBe(true);

        expect(NegativeRationals.contains(fNeg)).toBe(true);
        expect(NegativeRationals.contains(-3n)).toBe(true);
        expect(NegativeRationals.contains(fZero)).toBe(false);

        expect(NonNegativeRationals.contains(fZero)).toBe(true);
        expect(NonNegativeRationals.contains(0n)).toBe(true);
        expect(NonNegativeRationals.contains(fNeg)).toBe(false);

        expect(NonPositiveRationals.contains(fZero)).toBe(true);
        expect(NonPositiveRationals.contains(fNeg)).toBe(true);
        expect(NonPositiveRationals.contains(fPos)).toBe(false);

        expect(PositiveReals.contains(bnPos)).toBe(true);
        expect(PositiveReals.contains(fPos)).toBe(true);
        expect(PositiveReals.contains(Infinity)).toBe(false);
        expect(NegativeReals.contains(bnNeg)).toBe(true);
        expect(NegativeReals.contains(fNeg)).toBe(true);
        expect(NonNegativeReals.contains(bnZero)).toBe(true);
        expect(NonNegativeReals.contains(fZero)).toBe(true);
        expect(NonPositiveReals.contains(bnZero)).toBe(true);
        expect(NonPositiveReals.contains(bnNeg)).toBe(true);

        // $Assumptions full CRUD + withAssumptions rollback + assumeFunction
        $Assumptions.set({ x: 'positive', y: ['real', 'negative'] });
        expect($Assumptions.size).toBe(2);
        expect($Assumptions.has('x', PositiveReals)).toBe(true);
        expect($Assumptions.has('y', NegativeReals)).toBe(true);
        expect($Assumptions.get().x).toContain('positive');
        $Assumptions.add('z', NonNegativeIntegers);
        expect($Assumptions.has('z', 'integer')).toBe(true);
        $Assumptions.clear('z');
        expect($Assumptions.has('z', 'integer')).toBe(false);

        const scoped = withAssumptions('w > 0 && k in Integers', () => ({
          w: refine('abs(w)'),
          k: refine('floor(2*k + 1)'),
        }));
        expect(scoped).toEqual({ w: 'w', k: '2*k + 1' });
        expect(assumptionsOf('w').size).toBe(0);

        assumeFunction('f(x)', 'positive');
        expect(refine('abs(f(x))')).toBe('f(x)');
        expect(getAssumptions('f(x)')).toContain('positive');
        assumeAlso('u', 'real');
        expect(assumptionsOf('u').has('real')).toBe(true);

        // Compound sign, reality, and integrality inference in refine/casSimplify
        expect(refine('abs(x + y)', 'x > 0 && y >= 0')).toBe('x + y');
        expect(refine('abs(x*y)', 'x < 0 && y < 0')).toBe('x*y');
        expect(refine('abs(-x)', 'x > 0')).toBe('x');
        expect(refine('sign(x^2 + 1)', 'x in Reals')).toBe('1');
        expect(refine('sign(-exp(x))', 'x in Reals')).toBe('-1');
        expect(refine('re(sin(x) + cosh(x) + abs(z))', 'x in Reals')).toBe(
          'sin(x) + cosh(x) + abs(z)'
        );
        expect(refine('im(exp(x) + sqrt(a))', 'x in Reals && a >= 0')).toBe('0');
        expect(refine('conj(log(a) + atan(x))', 'x in Reals && a > 0')).toBe('log(a) + atan(x)');
        expect(refine('sqrt(x^4)', 'x in Reals')).toBe('x^2');
        expect(refine('sqrt(x^2)', 'x <= 0')).toBe('-x');
        expect(refine('log(exp(x))', 'x in Reals')).toBe('x');
        expect(refine('(-1)^(2*n)', 'n in Integers')).toBe('1');
        expect(refine('sin(n*pi)', 'n in Integers')).toBe('0');
        expect(refine('cos(2*n*pi)', 'n in Integers')).toBe('1');
        expect(refine('ceil(n^2 + 1)', 'n in Integers')).toBe('n^2 + 1');
        expect(refine('frac(n)', 'n in Integers')).toBe('0');
        expect(refine('abs(x/y)', 'x > 0 && y > 0')).toBe('x/y');
        expect(refine('abs(x/y)', 'x < 0 && y > 0')).toBe('-(x/y)');
        expect(refine('abs(x^3)', 'x < 0')).toBe('-x^3');
        expect(refine('abs(x^2)', 'x in Reals')).toBe('x^2');
        expect(refine('sign(cosh(x))', 'x in Reals')).toBe('1');
        expect(refine('abs(sqrt(a))', 'a >= 0')).toBe('sqrt(a)');
        expect(refine('abs(a + b)', 'a <= 0 && b <= 0')).toBe('-a - b');
        expect(refine('abs(a * b)', 'a >= 0 && b <= 0')).toBe('-a*b');
        expect(refine('abs(a * b)', 'a <= 0 && b <= 0')).toBe('a*b');
        expect(refine('abs(a * b)', 'a >= 0 && b >= 0')).toBe('a*b');
      });

      it('covers special trig angles, hyperbolic identities, combine targets, complexExpand, functionExpand, and trig transforms', () => {
        // Special trig & inverse trig angles
        expect(casSimplify('sin(pi/6)')).toBe('1/2');
        expect(casSimplify('sin(pi/4)')).toBe('sqrt(2)/2');
        expect(casSimplify('sin(pi/3)')).toBe('sqrt(3)/2');
        expect(casSimplify('sin(pi/2)')).toBe('1');
        expect(casSimplify('sin(pi)')).toBe('0');
        expect(casSimplify('cos(pi/6)')).toBe('sqrt(3)/2');
        expect(casSimplify('cos(pi/4)')).toBe('sqrt(2)/2');
        expect(casSimplify('cos(pi/3)')).toBe('1/2');
        expect(casSimplify('cos(pi/2)')).toBe('0');
        expect(casSimplify('cos(pi)')).toBe('-1');
        expect(casSimplify('tan(pi/4)')).toBe('1');
        expect(casSimplify('tan(pi/3)')).toBe('sqrt(3)');
        expect(casSimplify('asin(1)')).toBe('pi/2');
        expect(casSimplify('acos(0)')).toBe('pi/2');
        expect(casSimplify('acos(1)')).toBe('0');
        expect(casSimplify('atan(1)')).toBe('pi/4');
        expect(casSimplify('log2(2)')).toBe('1');
        expect(casSimplify('log10(10)')).toBe('1');

        // Quotients, reciprocals, Pythagorean & hyperbolic identities
        expect(casSimplify('sin(x)/cos(x)')).toBe('tan(x)');
        expect(casSimplify('cos(x)/sin(x)')).toBe('cot(x)');
        expect(casSimplify('sinh(x)/cosh(x)')).toBe('tanh(x)');
        expect(casSimplify('sin(x)*csc(x)')).toBe('1');
        expect(casSimplify('cos(x)*sec(x)')).toBe('1');
        expect(casSimplify('tan(x)*cot(x)')).toBe('1');
        expect(casSimplify('cosh(x)^2 - sinh(x)^2')).toBe('1');
        expect(casSimplify('sec(x)^2 - tan(x)^2')).toBe('1');
        expect(casSimplify('csc(x)^2 - cot(x)^2')).toBe('1');
        expect(casSimplify('1 - sin(x)^2')).toBe('cos(x)^2');
        expect(casSimplify('1 - cos(x)^2')).toBe('sin(x)^2');
        expect(casSimplify('1 + tan(x)^2')).toBe('sec(x)^2');
        expect(casSimplify('1 + sinh(x)^2')).toBe('cosh(x)^2');

        // Extra combine targets
        expect(combine('ln(a) + ln(b)', 'ln')).toBe('ln(a*b)');
        expect(combine('2*log(x)', 'log')).toBe('log(x^2)');
        expect(combine('exp(a)^b', 'exp')).toBe('exp(a*b)');
        expect(combine('x^a/x^b', 'power')).toBe('x^(a - b)');
        expect(combine('(x^a)^b', 'power')).toBe('x^(a*b)');
        expect(combine('gamma(x + 1)/x', 'gamma')).toBe('gamma(x)');
        expect(combine('sinh(x)^2', 'sinhcosh')).toContain('cosh(2*x)');
        expect(combine('log(a) + log(b)', 'all')).toBe('log(a*b)');

        // Extended complexExpand & functionExpand
        expect(complexExpand('sin(x + i*y)')).toBe('sin(x)*cosh(y) + i*cos(x)*sinh(y)');
        expect(complexExpand('cos(x + i*y)')).toBe('cos(x)*cosh(y) - i*sin(x)*sinh(y)');
        expect(complexExpand('sinh(x + i*y)')).toBe('sinh(x)*cos(y) + i*cosh(x)*sin(y)');
        expect(complexExpand('cosh(x + i*y)')).toBe('cosh(x)*cos(y) + i*sinh(x)*sin(y)');
        expect(complexExpand('log(x + i*y)')).toContain('atan2(y, x)');
        expect(complexExpand('(a + i*b)^2')).toContain('a^2');
        expect(complexExpand('(a + i*b)/(c + i*d)')).toContain('c^2 + d^2');
        expect(complexExpand('re(z) + im(z)', ['z'])).toBe('re(z) + im(z)');

        expect(functionExpand('tanh(x)')).toBe('sinh(x)/cosh(x)');
        expect(functionExpand('coth(x)')).toBe('cosh(x)/sinh(x)');
        expect(functionExpand('sech(x)')).toBe('1/cosh(x)');
        expect(functionExpand('csch(x)')).toBe('1/sinh(x)');
        expect(functionExpand('exp(a + b)')).toBe('exp(a)*exp(b)');
        expect(functionExpand('exp(a - b)')).toBe('exp(a)/exp(b)');
        expect(functionExpand('ln(a*b)')).toBe('ln(a) + ln(b)');
        expect(functionExpand('ln(a/b)')).toBe('ln(a) - ln(b)');
        expect(functionExpand('ln(a^n)')).toBe('n*ln(a)');
        expect(functionExpand('log2(x)')).toBe('log(x)/log(2)');
        expect(functionExpand('log10(x)')).toBe('log(x)/log(10)');
        expect(functionExpand('binomial(n, k)')).toContain('gamma(n + 1)');

        // Extended trigExpand / trigReduce / trigFactor
        expect(trigExpand('tan(a + b)')).toContain('tan(a)');
        expect(trigExpand('tan(a - b)')).toContain('tan(b)');
        expect(trigExpand('tan(2*x)')).toContain('tan(x)');
        expect(trigExpand('sinh(a + b)')).toContain('sinh(a)');
        expect(trigExpand('cosh(a + b)')).toContain('cosh(a)');
        expect(trigExpand('sin(3*x)')).toContain('sin(x)');
        expect(trigExpand('cos(3*x)')).toContain('cos(x)');
        expect(trigReduce('sin(x)^4')).toContain('cos(4*x)');
        expect(trigReduce('cos(x)^4')).toContain('cos(4*x)');
        expect(trigReduce('sinh(x)*cosh(y)')).toContain('sinh(x + y)');
        expect(trigFactor('sin(x)^2 - 1')).toBe('-cos(x)^2');
        expect(trigFactor('sin(x)^2 - 4')).toContain('sin(x)');
      });
    });
  }
);
