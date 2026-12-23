/**
 * #1622: steps, pulses and impulses against SymPy, and `polygamma` at complex arguments against
 * mpmath (`steps-1622-ref.py`).
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as mathts from '../../../src/index.js';
import { evaluate } from '../../../src/support/evaluate.js';

const {
  dirac,
  diracComb,
  diracDelta,
  discreteIndicator,
  heavisidePi,
  heavisideTheta,
  polygamma,
  ramp,
  rectangularPulse,
  triangularPulse,
  unitBox,
  unitStep,
  unitTriangle,
} = mathts;

const ref = JSON.parse(readFileSync(new URL('./steps-1622-ref.json', import.meta.url), 'utf8')) as {
  points: number[];
  unary: Record<string, Array<number | 'oo'>>;
  rectangles: Array<[number, number, number[]]>;
  triangles: Array<[number, number, number, number[]]>;
  polygamma: Array<[number, number, number, number, number]>;
};
type Unary = (...args: unknown[]) => unknown;
const named = (name: string): Unary => Reflect.get(mathts, name) as Unary;

describe('#1622 steps, pulses and impulses', () => {
  it.each(Object.entries(ref.unary))('%s against SymPy', (name, values) => {
    const f = named(name);
    const expected = values.map((v) => (v === 'oo' ? Infinity : v));
    expect(ref.points.map((x) => f(x))).toEqual(expected);
    // Arrays, typed arrays and matrices keep their form.
    expect(f(ref.points)).toEqual(expected);
    expect(f(Float64Array.from(ref.points))).toEqual(Float64Array.from(expected));
    const matrix = f(DenseMatrix.fromArray([ref.points.slice(0, 5), ref.points.slice(5, 10)]));
    expect((matrix as DenseMatrix).toArray()).toEqual([
      expected.slice(0, 5),
      expected.slice(5, 10),
    ]);
    // The expression evaluator has the same function.
    expect(evaluate(`${name}(0.125)`)).toBe(expected[6]);
    expect(f(NaN)).toBeNaN();
    expect(() => f('text')).toThrow('Cannot convert "text" to a number');
    expect(() => f({})).toThrow(TypeError);
    expect(() => f(null)).toThrow(TypeError);
  });

  it.each(ref.rectangles)('rectangularPulse(%d, %d, x)', (a, b, expected) => {
    ref.points.forEach((x, i) => expect(rectangularPulse(a, b, x)).toBeCloseTo(expected[i], 15));
    expect(rectangularPulse(a, b, ref.points)).toEqual(
      ref.points.map((x) => rectangularPulse(a, b, x))
    );
  });

  it.each(ref.triangles)('triangularPulse(%d, %d, %d, x)', (a, b, c, expected) => {
    ref.points.forEach((x, i) => expect(triangularPulse(a, b, c, x)).toBeCloseTo(expected[i], 15));
    if (b === (a + c) / 2)
      expect(triangularPulse(a, c, 0.125)).toBe(triangularPulse(a, b, c, 0.125));
    expect(triangularPulse(a, b, c, ref.points)).toEqual(
      ref.points.map((x) => triangularPulse(a, b, c, x))
    );
  });

  it('has the documented special values', () => {
    // MATLAB: dirac(1, 0) is -Inf and dirac(2, 0) is Inf.
    expect(dirac(1, 0)).toBe(-Infinity);
    expect(dirac(2, 0)).toBe(Infinity);
    expect(dirac(1, [-1, 0, 3])).toEqual([0, -Infinity, 0]);
    // Wolfram: UnitStep(0) and UnitBox(1/2) are 1.
    expect([unitStep(0), unitBox(0.5), heavisideTheta(0), heavisidePi(0.5)]).toEqual([
      1, 1, 0.5, 0.5,
    ]);
    // Infinite arguments.
    expect([unitStep(Infinity), unitStep(-Infinity), ramp(Infinity), ramp(-Infinity)]).toEqual([
      1,
      0,
      Infinity,
      0,
    ]);
    expect([unitBox(Infinity), unitTriangle(-Infinity), dirac(Infinity)]).toEqual([0, 0, 0]);
    expect(diracComb(Infinity)).toBeNaN();
    expect(rectangularPulse(0, Infinity, 5)).toBe(1);
    expect(rectangularPulse(-Infinity, 0, -5)).toBe(1);
  });

  it('dirac of NaN is NaN for every order', () => {
    expect(dirac(1, NaN)).toBeNaN();
    expect(dirac(0.5, NaN)).toBeNaN();
    expect(() => dirac(0.5, 1)).toThrow(RangeError);
  });

  it('multiplies over several arguments', () => {
    expect(diracDelta(0, 0, 0)).toBe(Infinity);
    expect(diracDelta(0, 1)).toBe(0);
    expect(unitStep(1, 0, 2)).toBe(1);
    expect(unitStep(1, -1)).toBe(0);
    expect(heavisideTheta(0, 0)).toBe(0.25);
    expect(unitTriangle(0.5, 0.25)).toBe(0.375);
    expect(unitBox(0.5, -0.5, 0.75)).toBe(0);
  });

  it('checks the shape arguments', () => {
    expect(() => triangularPulse(2, 1, 3, 1)).toThrow(RangeError);
    expect(() => dirac(-1, 0)).toThrow(RangeError);
    expect(() => dirac(1.5, 0)).toThrow(RangeError);
    expect(ramp([])).toEqual([]);
  });

  it('discreteIndicator is 1 at its point only', () => {
    expect([1, 2, 3].map((x) => discreteIndicator(x, 2, [1, 2, 3]))).toEqual([0, 1, 0]);
    expect(discreteIndicator('b', 'b', ['a', 'b'])).toBe(1);
    expect(() => discreteIndicator(4, 2, [1, 2, 3])).toThrow(RangeError);
    expect(() => discreteIndicator(1, 4, [1, 2, 3])).toThrow(RangeError);
    expect(() => Reflect.apply(discreteIndicator, undefined, [1, 1, 3])).toThrow(TypeError);
    expect(() => Reflect.apply(discreteIndicator, undefined, [{}, 1, [1]])).toThrow(TypeError);
  });
});

describe('#1622 polygamma at a complex argument', () => {
  it.each(ref.polygamma)('psi^(%d)(%d + %d i)', (m, re, im, a, b) => {
    const w = polygamma(m, new Complex(re, im));
    expect(Math.hypot(w.re - a, w.im - b) / Math.hypot(a, b)).toBeLessThan(1e-13);
  });

  it('has a complex NaN at a pole and agrees with the real function', () => {
    expect(polygamma(1, new Complex(-2, 0)).re).toBeNaN();
    expect(polygamma(3, new Complex(2.5, 0)).re).toBeCloseTo(polygamma(3, 2.5), 12);
  });
});
