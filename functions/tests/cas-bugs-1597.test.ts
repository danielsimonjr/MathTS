import { describe, expect, it } from 'vitest';
import {
  casSimplify,
  collect,
  fullSimplify,
  evaluate,
  coefficientList,
  degree,
  resultant,
  discriminant,
  polynomialQuotient,
  polynomialRemainder,
  combine,
  zTransform,
} from '../src/index.js';
import oracle from './cas/symbolic-core/cas-bugs-1597-ref.golden.json';
import { invokeRuntime } from './helpers/runtime-call.js';

// Five reproducible random points. Keep x positive for fractional powers.
let seed = 1597;
function sample() {
  seed = (seed * 16807) % 2147483647;
  return (4 * seed) / 2147483647 - 2;
}
const points = Array.from({ length: 5 }, () => ({
  x: sample() + 2,
  y: sample(),
  a: sample(),
  b: sample(),
  xx: sample(),
}));

function close(actual: unknown, expected: unknown) {
  if (typeof actual !== 'number' || typeof expected !== 'number')
    throw new TypeError('Expected real values');
  expect(Number.isFinite(expected)).toBe(true);
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1e-12 * Math.max(1, Math.abs(expected)));
}

describe('CAS #1597 against SymPy ' + oracle.sympy, () => {
  it('preserves negation and recognizes cancellation', () => {
    expect(casSimplify('-(x^2+x+1)')).toBe('-x^2 - x - 1');
    expect(casSimplify('(x+1)^2-(x^2+2*x+1)')).toBe('0');
  });
  it('collects polynomial coefficients in the other symbols', () => {
    expect(collect('x*y + x', 'x')).toBe('(y + 1)*x');
    expect(collect('x*y + 2*x', 'x')).toBe('(y + 2)*x');
    expect(collect('a*x^2+b*x^2+x', 'x')).toBe('(a + b)*x^2 + x');
    expect(collect('sin(x) + x', 'x')).toBe('sin(x) + x');
  });
  for (const simplify of [fullSimplify, casSimplify]) {
    it(simplify.name + ' reads whole decimal tokens', () => {
      expect(simplify('2.1*x')).toBe('2.1*x');
      expect(simplify('3.0*x+1')).toBe('3*x + 1');
      expect(simplify('y + 2.0*x')).toBe('y + 2*x');
      expect(simplify('1*sin(x+1)')).toBe('sin(x+1)');
      expect(simplify('0*cos(x)')).toBe('0');
      expect(simplify('1e300*x*1e300')).toBe('1e300*x*1e300');
    });
  }
  for (const [name, rows, transform] of [
    ['casSimplify', [...oracle.simplify, ...oracle.decimal], (s: string) => casSimplify(s)],
    ['fullSimplify', oracle.decimal, fullSimplify],
    ['collect', oracle.collect, (s: string) => collect(s, 'x')],
  ] satisfies [string, typeof oracle.decimal, (s: string) => string][]) {
    it.each(rows)(name + ' preserves $source', ({ source, expected }) => {
      const result = transform(source);
      for (const scope of points) {
        const value = evaluate(result, scope);
        close(value, evaluate(source, scope));
        close(value, evaluate(expected, scope));
      }
    });
  }
  it('rejects strings and mixed coefficients at the JavaScript boundary', () => {
    for (const fn of [coefficientList, degree, discriminant]) {
      for (const input of ['3*x^2+2*x+1', 'x^3+1', 'x^2+b*x+c']) {
        expect(() => invokeRuntime(fn, input, 'x')).toThrow(TypeError);
        expect(() => invokeRuntime(fn, input)).toThrow(TypeError);
      }
      expect(() => invokeRuntime(fn, [1, '2'])).toThrow(TypeError);
    }
    for (const fn of [resultant, polynomialQuotient, polynomialRemainder]) {
      for (const args of [
        ['x^2-2', 'x^2-3', 'x'],
        ['x^2+2x+1', 'x+1'],
        [[1], 'x'],
        [[1, '2'], [1]],
      ]) {
        expect(() => invokeRuntime(fn, ...args)).toThrow(TypeError);
      }
    }
  });
  it('keeps ascending coefficient arrays', () => {
    expect(coefficientList([1, 2, 3, 0])).toEqual([1, 2, 3]);
    expect(degree([1, 0, 0, 1])).toBe(3);
    expect(discriminant([3, 2, 1])).toBe(-8);
    expect(resultant([-2, 0, 1], [-3, 0, 1])).toBe(1);
    expect(polynomialQuotient([1, 2, 1], [1, 1])).toEqual([1, 1]);
    expect(polynomialRemainder([1, 2, 1], [1, 1])).toEqual([0]);
  });
  it('requires two string expressions for addition', () => {
    for (const args of [['log(a)+log(b)'], ['x', 2], [1, 'y'], ['x', 'y', 'z']]) {
      expect(() => invokeRuntime(combine, ...args)).toThrow(/combine.*two string/);
    }
    expect(combine(' a ', ' b ')).toBe('a + b');
  });
  it.each(oracle.transforms)('transforms $source', ({ source, expected }) => {
    const output = zTransform(source, 'n', 'z');
    for (const scope of [
      { z: 4, a: 1.25 },
      { z: 7, a: -0.5 },
    ]) {
      close(evaluate(output, scope), evaluate(expected, scope));
    }
  });
  it.each(['n^3-2*n+4', '2*n^2*0.5^n', 'sin(w*n)', 'cos(n*w)', 'sin(n)', 'a^n*(n+1)'])(
    'matches a direct one-sided sum for %s',
    (source) => {
      const scope = { z: 5, w: 0.7, a: 1.5 };
      let sum = 0;
      for (let n = 0; n < 64; n++) sum += Number(evaluate(source, { ...scope, n })) / scope.z ** n;
      close(evaluate(zTransform(source, 'n', 'z'), scope), sum);
    }
  );
  it('respects index names and rejects unsupported inputs', () => {
    expect(zTransform('k^2', 'k', 'q')).toBe('q*(q + 1)/(q - 1)^3');
    expect(() => zTransform('n^171', 'n', 'z')).toThrow(RangeError);
    for (const source of ['sin(n^2)', '1/n', 'n^n', 'cos(n+1)']) {
      expect(() => zTransform(source, 'n', 'z')).toThrow(/zTransform: unsupported expression/);
    }
  });
});
