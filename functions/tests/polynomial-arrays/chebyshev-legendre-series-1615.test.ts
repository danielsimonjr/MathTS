/**
 * Chebyshev and Legendre series (#1615), all 55 rows, against NumPy 2.5.5 values pinned in
 * `orthogonal-series-ref.json` (generator: `orthogonal-series-ref.py`).
 */
import { describe, it, expect } from 'vitest';
import { chebinterpolate, chebpts1, chebpts2, chebval, chebweight } from '../../src/index.js';
import {
  expectClose,
  familyNames,
  fixture,
  testFunctionsAgainstNumpy,
} from '../helpers/orthogonal-series-oracle.js';

describe('Chebyshev series against numpy.polynomial.chebyshev', () => {
  testFunctionsAgainstNumpy([...familyNames('cheb'), 'chebpts1', 'chebpts2']);

  it('chebinterpolate', () => {
    const { exp6, exp0, args } = fixture.interpolate;
    expectClose(chebinterpolate(Math.exp, 6), exp6, 1e-12);
    expectClose(chebinterpolate(Math.exp, 0), exp0, 1e-12);
    const wave = (x: number, a: number, b: number) => Math.sin(a * x) + b;
    expectClose(chebinterpolate(wave, 9, [3, 0.5]), args, 1e-12);
  });

  it('chebinterpolate reproduces the function at its points', () => {
    const c = chebinterpolate(Math.exp, 7);
    for (const x of chebpts1(8)) expect(chebval(x, c)).toBeCloseTo(Math.exp(x), 13);
  });

  it('the points are symmetric with an exact 0 in the middle', () => {
    for (const points of [chebpts1(7), chebpts2(7)]) {
      expect(points[3]).toBe(0);
      expect(points.map((x) => -x).reverse()).toEqual(points.map((x) => (x === 0 ? -0 : x)));
    }
  });

  it('chebpts and chebinterpolate reject bad arguments', () => {
    expect(() => chebpts1(0)).toThrow(RangeError);
    expect(() => chebpts2(1)).toThrow(RangeError);
    expect(() => chebpts1(2.5)).toThrow(TypeError);
    expect(() => chebpts1(1e12)).toThrow(RangeError);
    expect(() => chebinterpolate(Math.exp, -1)).toThrow(RangeError);
    expect(() => chebinterpolate(Math.exp, 1.5)).toThrow(TypeError);
    expect(() => Reflect.apply(chebinterpolate, undefined, [3, 2])).toThrow(TypeError);
    expect(() => Reflect.apply(chebinterpolate, undefined, [() => '1', 2])).toThrow(TypeError);
  });

  it('chebweight is infinite at the ends of [-1, 1] and NaN outside', () => {
    expect(chebweight([1, -1, 2])).toEqual([Infinity, Infinity, NaN]);
  });
});

describe('Legendre series against numpy.polynomial.legendre', () => {
  testFunctionsAgainstNumpy(familyNames('leg'));
});

describe('oracle', () => {
  it('records the NumPy version', () => {
    expect(fixture.versions.numpy).toBe('2.5.5');
  });
});
