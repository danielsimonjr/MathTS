import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  apart,
  assume,
  cancel,
  clearAssumptions,
  coeffs,
  coeffsWithTerms,
  collect,
  compose,
  divisors,
  evaluate,
  expandDenominator,
  expandNumerator,
  frac,
  horner,
  numden,
  partialFractionElements,
  partialFractions,
  polynomialExpressionQ,
  rationalExpressionQ,
  simplifyFraction,
  subexpr,
  together,
} from '../../../src/index.js';
import { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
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
  '#1618 Rational, partial fractions & polynomial formula manipulation (SymPy ' +
    oracle.sympy +
    ')',
  () => {
    beforeEach(() => clearAssumptions());
    afterEach(() => clearAssumptions());

    describe('Row 2: collect (multivariate, multi-var array, subexpression)', () => {
      it('collects multivariate polynomials, multi-var lists, and subexpressions', () => {
        expect(collect('x*y + x', 'x')).toBe('(y + 1)*x');
        expect(collect('x^2*y + x*y + y', 'x')).toBe('y*x^2 + y*x + y');
        expect(collect('a*sin(x) + b*sin(x)', 'sin(x)')).toBe('(a + b)*sin(x)');
        expect(collect('sin(y)*x + cos(y)*x + 1', 'x')).toMatch(
          /\(.*sin\(y\).*cos\(y\).*\)\*x \+ 1/
        );
        const multi = collect('a*x*y + b*x*y + a*x + b*x', ['x', 'y']);
        for (const pt of oracle.points) {
          close(evaluate(multi, pt), evaluate('a*x*y + b*x*y + a*x + b*x', pt));
        }
      });
    });

    describe('Rows 6, 51, 52: apart, partialFractions, partialFractionElements', () => {
      it('decomposes repeated linear factors and irreducible quadratics exactly over Q', () => {
        const a1 = apart('1/((x - 1)^2*(x + 2))');
        expect(a1).not.toBe('1/((x - 1)^2*(x + 2))');
        expect(a1).toContain('(x - 1)^2');
        expect(a1).toContain('(x + 2)');

        const pf = partialFractions('1/((x - 1)^2*(x + 2))', 'x');
        expect(pf.variable).toBe('x');
        expect(pf.polynomialPart).toEqual([]);
        expect(pf.terms.length).toBe(3);

        const elems = partialFractionElements('(x^3 + 1)/((x - 1)*(x^2 + 1))', 'x');
        expect(elems.length).toBeGreaterThanOrEqual(3);
        for (const pt of oracle.points) {
          const sumVal = elems.reduce((acc, el) => acc + Number(evaluate(el, pt)), 0);
          close(sumVal, Number(evaluate('(x^3 + 1)/((x - 1)*(x^2 + 1))', pt)));
        }
      });

      it.each(oracle.apart)(
        'apart & partialFractions match SymPy oracle on $source',
        ({ source, values }) => {
          const out = apart(source);
          const pf = partialFractions(source, 'x');
          expect(out).not.toBe(source);
          oracle.points.forEach((pt, idx) => {
            close(evaluate(out, pt), values[idx]);
            close(evaluate(pf.text, pt), values[idx]);
          });
        }
      );
    });

    describe('Row 8: coeffs & coeffsWithTerms', () => {
      it('extracts ascending, descending, All, symbolic, and multivariate coefficients', () => {
        expect(coeffs('3*x^2 + 2*x + 1', 'x')).toEqual(['1', '2', '3']);
        expect(coeffs('a*x^2 + b*x + c', 'x')).toEqual(['c', 'b', 'a']);
        expect(coeffs('x^2 + 1', 'x')).toEqual(['1', '1']);
        expect(coeffs('x^2 + 1', 'x', 'All')).toEqual(['1', '0', '1']);
        expect(coeffs('x^3 + 2*x + 5', 'x', 'All')).toEqual(['1', '0', '2', '5']);
        expect(coeffs('x^3 + 2*x + 5', 'x', 'asc-all')).toEqual(['5', '2', '0', '1']);
        expect(coeffsWithTerms('3*x^2 + 5', 'x')).toEqual({
          coeffs: ['5', '3'],
          terms: ['1', 'x^2'],
        });
        const mv = coeffsWithTerms('x^2 + 2*x*y + 3*y^2', ['x', 'y']);
        expect(mv.coeffs.length).toBe(3);
        expect(() => coeffs('sin(x)', 'x')).toThrow();
      });
    });

    describe('Row 10: compose', () => {
      it('composes symbolic expressions with default and explicit variable mappings', () => {
        const c1 = compose('x^2 + 1', 'sin(x)');
        expect(c1).toBe('sin(x)^2 + 1');
        const c2 = compose('1/(1 + x^2)', 'tan(y)');
        for (const pt of oracle.points) {
          close(evaluate(c2, pt), 1 / (1 + Math.tan(pt.y) ** 2));
        }
        const c3 = compose('x^2 + y', 't + 1', 'x', 't', 'z');
        for (const pt of oracle.points) {
          close(evaluate(c3, pt), (pt.z + 1) ** 2 + pt.y);
        }
        const c4 = compose('x^2 + 1', 'y + 2', 'z');
        for (const pt of oracle.points) {
          close(evaluate(c4, pt), (pt.z + 2) ** 2 + 1);
        }
      });
    });

    describe('Row 11: divisors (negative integers + polynomials)', () => {
      it('supports negative integers and univariate/multivariate polynomials', () => {
        expect(divisors(-12)).toEqual([1, 2, 3, 4, 6, 12]);
        expect(divisors(-12n)).toEqual([1n, 2n, 3n, 4n, 6n, 12n]);
        expect(() => divisors(0)).toThrow();
        expect(divisors('x^2 - 1')).toEqual(['1', 'x - 1', 'x + 1', 'x^2 - 1']);
        expect(divisors('x^2 - y^2')).toEqual(['1', 'x - y', 'x + y', 'x^2 - y^2']);
        expect(divisors('12')).toEqual(['1', '2', '3', '4', '6', '12']);
        const dCubic = divisors('x^3 - x') as string[];
        expect(dCubic).toContain('1');
        expect(dCubic).toContain('x');
        expect(dCubic).toContain('x - 1');
        expect(dCubic).toContain('x + 1');
        expect(dCubic).toContain('x^3 - x');
      });
    });

    describe('Row 12: frac (MATLAB x - fix(x))', () => {
      it('computes signed fractional part across numbers, exact types, arrays, matrices, and symbols', () => {
        expect(frac(2.75)).toBeCloseTo(0.75, 14);
        expect(frac(-2.75)).toBeCloseTo(-0.75, 14);
        expect(frac(5)).toBe(0);
        expect(frac(-5)).toBe(0);
        expect(Number.isNaN(frac(NaN) as number)).toBe(true);
        expect(Number.isNaN(frac(Infinity) as number)).toBe(true);
        expect(Number.isNaN(frac(-Infinity) as number)).toBe(true);
        expect(frac(17n)).toBe(0n);

        const fPos = frac(new Fraction(7, 3)) as Fraction;
        expect(fPos.numerator).toBe(1n);
        expect(fPos.denominator).toBe(3n);
        const fNeg = frac(new Fraction(-7, 3)) as Fraction;
        expect(fNeg.numerator).toBe(-1n);
        expect(fNeg.denominator).toBe(3n);

        const bn = frac(new BigNumber('2.75')) as BigNumber;
        expect(bn.toString()).toBe('0.75');

        expect(frac([1.25, -2.5])).toEqual([0.25, -0.5]);
        const dm = frac(new DenseMatrix([[1.5, -3.25]])) as DenseMatrix;
        expect(dm.get(0, 0)).toBeCloseTo(0.5, 14);
        expect(dm.get(0, 1)).toBeCloseTo(-0.25, 14);

        expect(frac('7/3')).toBe('1/3');
        expect(frac('-7/3')).toBe('-1/3');
        expect(frac('x')).toBe('frac(x)');
        assume('n', 'integer');
        expect(frac('n')).toBe('0');
      });
    });

    describe('Row 13: horner', () => {
      it.each(oracle.horner)('horner matches SymPy oracle on $source', ({ source, values }) => {
        const out = horner(source, 'x');
        if (source !== 'x^4 + 1') {
          expect(out).not.toMatch(/x\^[23]/);
        }
        oracle.points.forEach((pt, idx) => {
          close(evaluate(out, pt), values[idx]);
        });
      });

      it('produces exact MATLAB-style nested Horner forms for strings and ascending coefficient arrays', () => {
        expect(horner('x^3 - 6*x^2 + 11*x - 6', 'x')).toBe('x*(x*(x - 6) + 11) - 6');
        expect(horner('2*x^3 + 3*x^2 + 4*x + 5', 'x')).toBe('x*(x*(2*x + 3) + 4) + 5');
        expect(horner('a*x^2 + b*x + c', 'x')).toBe('x*(a*x + b) + c');
        expect(horner('x^4 + 1', 'x')).toBe('x^4 + 1');
        expect(horner([5, 4, 3, 2], 'x')).toBe('x*(x*(2*x + 3) + 4) + 5');
        expect(horner([7], 'x')).toBe('7');
      });
    });

    describe('Rows 15 & 17: numden, simplifyFraction, multivariate cancel & together', () => {
      it.each(oracle.rationalCancel)(
        'cancel & simplifyFraction match SymPy oracle on $source',
        ({ source, values }) => {
          const c = cancel(source);
          const sf = simplifyFraction(source);
          expect(c).not.toBe(source);
          oracle.points.forEach((pt, idx) => {
            close(evaluate(c, pt), values[idx]);
            close(evaluate(sf, pt), values[idx]);
          });
        }
      );

      it.each(oracle.together)('together matches SymPy oracle on $source', ({ source, values }) => {
        const t = together(source);
        expect(t).not.toBe(source);
        oracle.points.forEach((pt, idx) => {
          close(evaluate(t, pt), values[idx]);
        });
      });

      it('extracts numerator and denominator via numden', () => {
        expect(numden('(x^2 - 1)/(x - 1)')).toEqual(['x + 1', '1']);
        expect(numden('1/x + 1/y')).toEqual(['x + y', 'x*y']);
        expect(numden('6/4')).toEqual(['3', '2']);
        expect(numden('1/2 + 1/3')).toEqual(['5', '6']);
        expect(numden('sin(x)/cos(x)')).toEqual(['sin(x)', 'cos(x)']);
        expect(simplifyFraction('(x^2 - 1)/(x^2 + 2*x + 1)', { expand: true })).toBe(
          '(x - 1)/(x + 1)'
        );
      });
    });

    describe('Row 18: subexpr (CSE)', () => {
      it('extracts repeated compound subexpressions and preserves numeric value', () => {
        const res = subexpr('sin(x + 1)^2 + 3*sin(x + 1) + 5', 's');
        expect(res.subexpression).toBe('sin(x + 1)');
        expect(res.symbol).toBe('s');
        expect(res.replacements.length).toBeGreaterThanOrEqual(1);
        expect(res.expression).toContain('s');

        // Reconstruct value via replacements
        for (const pt of oracle.points) {
          const scope: Record<string, number> = { ...pt };
          for (const r of res.replacements) {
            scope[r.symbol] = Number(evaluate(r.expression, scope));
          }
          close(
            evaluate(res.expression, scope),
            Number(evaluate('sin(x + 1)^2 + 3*sin(x + 1) + 5', pt))
          );
        }

        const none = subexpr('x + y');
        expect(none.subexpression).toBeNull();
        expect(none.replacements).toEqual([]);
      });
    });

    describe('Rows 29, 30, 53, 57: expandNumerator, expandDenominator, polynomialExpressionQ, rationalExpressionQ', () => {
      it('expands only numerator or only denominator', () => {
        const en = expandNumerator('(x + 1)^2/(x - 1)^2');
        expect(en).toContain('x^2 + 2*x + 1');
        expect(en).toContain('(x - 1)^2');

        const ed = expandDenominator('(x + 1)^2/(x - 1)^2');
        expect(ed).toContain('(x + 1)^2');
        expect(ed).toContain('x^2 - 2*x + 1');

        for (const pt of oracle.points) {
          const expected = (pt.x + 1) ** 2 / (pt.x - 1) ** 2;
          close(evaluate(en, pt), expected);
          close(evaluate(ed, pt), expected);
        }
      });

      it('tests polynomialExpressionQ and rationalExpressionQ accurately', () => {
        expect(polynomialExpressionQ('x^3 + 2*x - 5', 'x')).toBe(true);
        expect(polynomialExpressionQ('sin(a)*x^2 + b*x + 1', 'x')).toBe(true);
        expect(polynomialExpressionQ('sin(a)*x^2 + b*x + 1', ['x', 'a'])).toBe(false);
        expect(polynomialExpressionQ('(x + 1)/2', 'x')).toBe(true);
        expect(polynomialExpressionQ('1/x', 'x')).toBe(false);
        expect(polynomialExpressionQ('sqrt(x)', 'x')).toBe(false);
        expect(polynomialExpressionQ('x^(-1)', 'x')).toBe(false);
        expect(polynomialExpressionQ('x/0', 'x')).toBe(false);

        expect(rationalExpressionQ('(x^2 + 1)/(x - 1)', 'x')).toBe(true);
        expect(rationalExpressionQ('1/x + 1/(x + 1)', 'x')).toBe(true);
        expect(rationalExpressionQ('x^(-2) + 3*x', 'x')).toBe(true);
        expect(rationalExpressionQ('sin(a)/(x + b)', 'x')).toBe(true);
        expect(rationalExpressionQ('sin(x)/x', 'x')).toBe(false);
        expect(rationalExpressionQ('sqrt(x)', 'x')).toBe(false);
        expect(rationalExpressionQ('2^x', 'x')).toBe(false);
      });

      it('rejects wrong argument types with clear TypeError', () => {
        for (const fn of [
          coeffs,
          numden,
          simplifyFraction,
          subexpr,
          expandNumerator,
          expandDenominator,
          partialFractions,
          partialFractionElements,
          polynomialExpressionQ,
          rationalExpressionQ,
        ]) {
          expect(() => invokeRuntime(fn, 123)).toThrow(TypeError);
        }
        expect(() => invokeRuntime(compose, 1, 'x')).toThrow(TypeError);
        expect(() => invokeRuntime(horner, {})).toThrow(TypeError);
      });

      it('covers frac typed-array/sparse/non-finite branches, coeffs modes, compose arities, and multivariate divisors', () => {
        // frac on Float64Array, SparseMatrix, non-finite, integer Fraction, nested arrays, decimal strings
        const f64 = frac(new Float64Array([1.25, -2.75, 4])) as Float64Array;
        expect(Array.from(f64)).toEqual([0.25, -0.75, 0]);

        const spIn = new SparseMatrix(2, 2, [1.5, -2.25], [0, 1], [0, 1, 2]);
        const sp = frac(spIn) as SparseMatrix;
        expect(sp.get(0, 0)).toBeCloseTo(0.5, 14);
        expect(sp.get(1, 1)).toBeCloseTo(-0.25, 14);

        expect(Number.isNaN(frac(NaN) as number)).toBe(true);
        expect(Number.isNaN(frac(Infinity) as number)).toBe(true);
        expect(Number.isNaN(frac(-Infinity) as number)).toBe(true);
        expect((frac(new BigNumber(Infinity)) as BigNumber).isNaN()).toBe(true);
        expect((frac(new Fraction(6, 3)) as Fraction).numerator).toBe(0n);
        expect(frac([[1.5, -2.25]])).toEqual([[0.5, -0.25]]);
        expect(frac('2.5')).toBe('0.5');
        expect(() => frac('')).toThrow(SyntaxError);

        // coeffs modes: 'all', 'All', 'asc-all', 'desc', multivariate 'All', constants
        expect(coeffs('x^2 + 1', 'x', 'all')).toEqual(['1', '0', '1']);
        expect(coeffs('x^2 + 1', 'x', 'asc-all')).toEqual(['1', '0', '1']);
        expect(coeffs('3*x^2 + 2*x + 1', 'x', 'desc')).toEqual(['3', '2', '1']);
        expect(coeffs('x*y + x + 1', ['x', 'y'], 'All').length).toBe(3);
        expect(coeffs('0', 'x')).toEqual(['0']);
        expect(coeffsWithTerms('5', 'x')).toEqual({ coeffs: ['5'], terms: ['1'] });

        // compose with 1, 2, and 3 explicit variables
        expect(compose('x^2 + 1', 't + 2', 'z')).toContain('z');
        expect(compose('x^2 + y', 't + 1', 'x', 'u')).toContain('u');
        expect(compose('x^2 + y', 'a*s + b', 'x', 's', 'w')).toContain('w');

        // divisors for negative numbers, bigints, multivariate polynomials, and errors
        expect(divisors(-12)).toEqual([1, 2, 3, 4, 6, 12]);
        expect(divisors(-12n)).toEqual([1n, 2n, 3n, 4n, 6n, 12n]);
        expect(() => divisors(0)).toThrow(/nonzero/);
        const multiDivs = divisors('x^2 - y^2');
        expect(multiDivs.length).toBeGreaterThanOrEqual(4);

        // partialFractions / partialFractionElements on improper & higher-order rationals
        expect(partialFractionElements('(x^3 + 2)/(x^2 - 1)', 'x').length).toBe(3);
        expect(partialFractionElements('(x^3 + 1)/(x^2 - 1)', 'x').length).toBe(2);
        expect(partialFractions('1/(x^2 + 1)', 'x').text).toBe('1/(x^2 + 1)');
      });
    });
  }
);
