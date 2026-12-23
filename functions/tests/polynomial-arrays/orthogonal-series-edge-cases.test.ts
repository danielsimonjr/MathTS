/**
 * Edge cases of the series functions of #1615 and #1616: empty input, non-finite numbers, wrong
 * types, option validation, Matrix storage and round trips. The expected values are identities.
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as functions from '../../src/index.js';
import {
  chebadd,
  chebder,
  chebdiv,
  chebfit,
  chebfromroots,
  chebint,
  chebmul,
  chebroots,
  chebyshevFit,
  chebyshevT,
  chebval,
  chebvander,
  hermroots,
  lagroots,
  legroots,
  legval,
  matrix,
} from '../../src/index.js';
import { runtimeExport } from '../helpers/runtime-call.js';
import { expectClose } from '../helpers/orthogonal-series-oracle.js';

describe.each(['cheb', 'leg', 'lag', 'herm', 'herme'])('%s family', (prefix) => {
  const f = (suffix: string) => runtimeExport(functions, prefix + suffix);
  const from = runtimeExport(functions, `poly2${prefix}`);
  const c = [0.5, -1.25, 2, 0.75, -0.125];

  it('rejects empty coefficients with a RangeError', () => {
    for (const name of ['mulx', 'pow', 'der', 'int', 'trim', '2poly', 'companion', 'roots']) {
      expect(() => f(name)([], 1), name).toThrow(RangeError);
    }
    for (const name of ['add', 'sub', 'mul', 'div', 'val']) {
      expect(() => f(name)([1], []), name).toThrow(RangeError);
    }
    expect(() => from([])).toThrow(RangeError);
    expect(() => f('fit')([], [], 1)).toThrow(RangeError);
    expect(f('val')([], c)).toEqual([]);
    expect(f('fromroots')([])).toEqual([1]);
  });

  it('rejects wrong types with a TypeError', () => {
    for (const name of [
      'mulx',
      'der',
      'int',
      'trim',
      '2poly',
      'companion',
      'roots',
      'fromroots',
      'weight',
    ]) {
      for (const bad of ['12', ['1'], [true], null, undefined, {}]) {
        expect(() => f(name)(bad), `${name} ${String(bad)}`).toThrow(TypeError);
      }
    }
    for (const name of ['add', 'sub', 'mul', 'div', 'val']) {
      expect(() => f(name)([1], '1'), name).toThrow(TypeError);
      expect(() => f(name)('1', [1]), name).toThrow(TypeError);
    }
    expect(() => f('add')([[1], [2]], [1])).toThrow(TypeError);
    expect(() => f('val')([[1], [2, 3]], c)).toThrow(TypeError);
    expect(() => f('line')('1', 2)).toThrow(TypeError);
    expect(() => f('vander')([1], 1.5)).toThrow(TypeError);
    expect(() => f('vander')([1], -1)).toThrow(RangeError);
    expect(() => f('vander2d')([1], [2], 3)).toThrow(TypeError);
    expect(() => f('vander3d')([1], [2], [3], [1, 2])).toThrow(TypeError);
    expect(() => f('valnd')(3, c)).toThrow(TypeError);
    expect(() => f('valnd')([], c)).toThrow(TypeError);
    expect(() => f('weight')(new Complex(1, 1))).toThrow(TypeError);
  });

  it('rejects bad options and shapes', () => {
    expect(() => f('div')([1, 2], [0, 0])).toThrow(RangeError);
    expect(() => f('pow')(c, 17)).toThrow(RangeError);
    expect(() => f('pow')(c, -1)).toThrow(RangeError);
    expect(() => f('pow')(c, 1.5)).toThrow(TypeError);
    expect(() => f('trim')(c, -1)).toThrow(RangeError);
    expect(() => f('trim')(c, NaN)).toThrow(RangeError);
    expect(() => f('companion')([3, 0, 0])).toThrow(RangeError);
    expect(() => f('der')(c, -1)).toThrow(RangeError);
    expect(() => f('der')(c, 1, 1, 1)).toThrow(RangeError);
    expect(() => f('der')(c, { order: 2 })).toThrow(TypeError);
    expect(() => f('int')(c, 1, [1, 2])).toThrow(RangeError);
    expect(() => f('int')(c, { lbnd: '0' })).toThrow(TypeError);
    expect(() => f('int')(c, 1e9)).toThrow(RangeError);
    expect(() => f('val')(1, c, { tensors: true })).toThrow(TypeError);
    expect(() => f('val')(1, c, { domain: [1, 1] })).toThrow(RangeError);
    expect(() => f('val')([1, 2], [[1, 2, 3]], false)).toThrow(RangeError);
    expect(() => f('val2d')([1, 2], [1], [[1]])).toThrow(RangeError);
    expect(() => f('val2d')(1, 1, [1, 2])).toThrow(RangeError);
    expect(() => f('grid3d')(1, 1, 1, [[1]])).toThrow(RangeError);
    const [x, y] = [
      [1, 2, 3],
      [1, 2, 4],
    ];
    expect(() => f('fit')(x, [1, 2], 1)).toThrow(RangeError);
    expect(() => f('fit')(x, y, -1)).toThrow(RangeError);
    expect(() => f('fit')(x, y, [])).toThrow(TypeError);
    expect(() => f('fit')(x, y, [1, 1])).toThrow(RangeError);
    expect(() => f('fit')(x, y, 1, { w: [1] })).toThrow(RangeError);
    expect(() => f('fit')(x, y, 1, { rcond: -1 })).toThrow(RangeError);
    expect(() => f('fit')(x, y, 1, { full: 1 })).toThrow(TypeError);
    expect(() => f('fit')(x, y, 1, { weights: [1, 1, 1] })).toThrow(TypeError);
  });

  it('carries NaN through and refuses it in the solvers', () => {
    expect(f('val')(NaN, c)).toBeNaN();
    expect(f('val')([NaN, 0], [2])).toEqual([NaN, 2]);
    expect(f('val')(Infinity, [2])).toBeNaN();
    expect((f('add')([NaN, 1], [1]) as number[])[0]).toBeNaN();
    expect(f('trim')([1, NaN])).toEqual([1, NaN]);
    expect(f('vander')([NaN], 1)).toEqual([[NaN, NaN]]);
    expect(() => f('roots')([1, NaN])).toThrow(RangeError);
    expect(() => f('roots')([1, Infinity])).toThrow(RangeError);
    expect(() => f('fit')([1, NaN, 3], [1, 2, 3], 1)).toThrow(RangeError);
  });

  it('round trips', () => {
    expectClose(from(f('2poly')(c)), c, 1e-13);
    expectClose(f('der')(f('int')(c, 3), 3), c, 1e-13);
    const product = f('add')(f('mul')(c, [1, -2, 0.5]), [3, 1]);
    const { quotient, remainder } = f('div')(product, [1, -2, 0.5]) as Record<string, number[]>;
    expectClose(quotient, c, 1e-12);
    expectClose(remainder, [3, 1], 1e-11);
    const z = [new Complex(1, 2), new Complex(0, -1), new Complex(0.5, 0.25)];
    // The remainder of this exact division holds only rounding errors.
    const exact = f('div')(f('mul')(z, c), c) as Record<string, (Complex | number)[]>;
    expectClose(exact.quotient, z, 1e-12);
    for (const v of exact.remainder) {
      expect(typeof v === 'number' ? Math.abs(v) : v.abs()).toBeLessThan(1e-10);
    }
    const complexRoots = f('roots')(z) as Complex[];
    for (const root of complexRoots) {
      expect((f('val')(root, z) as Complex).abs()).toBeLessThan(1e-12);
    }
  });

  it('keeps the storage of Matrix operands', () => {
    const boxed = f('add')(matrix([1, 2]), [1]) as { size(): number[]; toArray(): unknown };
    expect(boxed.size()).toEqual([2]);
    expect(boxed.toArray()).toEqual([2, 2]);
    const dense = f('vander')(DenseMatrix.fromArray([0, 0.5]), 2);
    expect(dense).toBeInstanceOf(DenseMatrix);
    expect((dense as DenseMatrix).toArray()).toEqual(f('vander')([0, 0.5], 2));
    const grid = matrix([
      [0.1, 0.2, 0.3],
      [0.4, 0.5, 0.6],
    ]);
    const values = f('val')(grid, c) as { toArray(): unknown };
    expect(values.toArray()).toEqual(f('val')(grid.toArray(), c));
    expect(f('val2d')(0.5, 0.25, matrix([[1, 2, 3]]))).toBe(f('val2d')(0.5, 0.25, [[1, 2, 3]]));
    expect(f('mulx')(new Float64Array([1, 2]))).toEqual(f('mulx')([1, 2]));
  });

  it('does not change its arguments', () => {
    const input = c.slice();
    f('der')(input);
    f('int')(input);
    f('mul')(input, input);
    f('div')(input, [1, 2]);
    f('roots')(input);
    expect(input).toEqual(c);
  });
});

describe('series functions beside the older ones', () => {
  it('chebval sums the basis polynomials', () => {
    const c = [1, -2, 0.5, 3];
    const sum = c.reduce((total, v, k) => total + v * (chebyshevT(k, 0.3) as number), 0);
    expect(chebval(0.3, c)).toBeCloseTo(sum, 13);
    expect(chebvander([0.3], 3)[0]).toEqual(
      [0, 1, 2, 3].map((k) => expect.closeTo(chebyshevT(k, 0.3) as number, 14))
    );
  });

  it('chebfit without options agrees with chebyshevFit, and maps a domain on request', () => {
    const x = [0, 1, 2, 3];
    const y = [0, 1, 4, 9];
    expectClose(chebfit(x, y, 2), chebyshevFit(x, y, 2), 1e-10);
    const c = chebfit(x, y, 2, { domain: [0, 3] });
    expectClose(chebval(x, c, { domain: [0, 3] }), y, 1e-12);
  });

  it('gives exact integers where the result is an integer', () => {
    expect(chebmul([1, 2, 3], [3, 2, 1])).toEqual([6.5, 12, 12, 4, 1.5]);
    expect(chebder([1, 2, 3, 4])).toEqual([14, 12, 24]);
    // T_4(0) = 1, and the integral is 0 at the lower bound 0.
    expect(chebint(chebder([0, 0, 0, 0, 1]))).toEqual([-1, 0, 0, 0, 1]);
    expect(chebadd([1, 2], [-1, -2])).toEqual([0]);
    expect(chebdiv([1, 2, 3], [2])).toEqual({ quotient: [0.5, 1, 1.5], remainder: [0] });
  });

  it('finds the roots of basis polynomials of high degree', () => {
    const unit = (n: number) => [...new Array<number>(n).fill(0), 1];
    const cheb = chebroots(unit(60));
    cheb.forEach((z, k) => {
      expect(z.im).toBe(0);
      expect(z.re).toBeCloseTo(-Math.cos((Math.PI * (k + 0.5)) / 60), 13);
    });
    for (const z of legroots(unit(40))) {
      expect(Math.abs(legval(z.re, unit(40)))).toBeLessThan(1e-12);
    }
    expect(hermroots(unit(30)).every((z) => z.im === 0)).toBe(true);
    expect(lagroots(unit(30)).every((z) => z.im === 0 && z.re > 0)).toBe(true);
  });

  it('separates a double root and finds complex pairs', () => {
    const double = chebroots(chebfromroots([0.5, 0.5, -1]));
    expect(double[0].re).toBeCloseTo(-1, 12);
    expect(double[1].re).toBeCloseTo(0.5, 7);
    expect(double[2].re).toBeCloseTo(0.5, 7);
    const [low, high] = chebroots(chebfromroots([new Complex(1, 2), new Complex(1, -2)]));
    expect(low.re).toBeCloseTo(1, 13);
    expect(low.im).toBeCloseTo(-2, 13);
    expect(high.im).toBe(-low.im);
  });
});
