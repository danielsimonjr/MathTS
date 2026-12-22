import { describe, expect, it } from 'vitest';
import {
  addSides,
  applySides,
  between,
  divideSides,
  isStrictInequality,
  lhs,
  multiplySides,
  regionFunction,
  rhs,
  strictInequalities,
  subtractSides,
} from '../../../src/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

describe('#1618 Equations, inequalities, Between, StrictInequalities & RegionFunction', () => {
  describe('Rows 14 & 16: lhs and rhs', () => {
    it('extracts lhs and rhs from equations and inequalities', () => {
      expect(lhs('2*x + 1 = 5')).toBe('2*x + 1');
      expect(rhs('2*x + 1 = 5')).toBe('5');
      expect(lhs('a == b + c')).toBe('a');
      expect(rhs('a == b + c')).toBe('b + c');
      expect(lhs('x^2 <= y + 1')).toBe('x^2');
      expect(rhs('x^2 <= y + 1')).toBe('y + 1');
      expect(() => lhs('x + 1')).toThrow();
      expect(() => rhs('x + 1')).toThrow();
      expect(() => invokeRuntime(lhs, 42)).toThrow(TypeError);
      expect(() => invokeRuntime(rhs, 42)).toThrow(TypeError);
    });
  });

  describe('Rows 22, 23, 27, 41, 60: addSides, subtractSides, multiplySides, divideSides, applySides', () => {
    it('adds and subtracts scalars or equations/inequalities side-by-side', () => {
      expect(addSides('x - 3 = 7', '3')).toBe('x = 10');
      expect(addSides('a = b', 'c = d')).toBe('a + c = b + d');
      expect(addSides('x < 3', '2')).toBe('x + 2 < 5');
      expect(addSides('a < b', 'c <= d')).toBe('a + c < b + d');
      expect(() => addSides('a < b', 'c > d')).toThrow();

      expect(subtractSides('x + 3 = 7', '3')).toBe('x = 4');
      expect(subtractSides('a = b', 'c = d')).toBe('a - c = b - d');
      expect(subtractSides('a < b', 'c > d')).toBe('a - c < b - d');
    });

    it('multiplies and divides equations and flips inequality direction on negative factors', () => {
      expect(multiplySides('x/2 = 3', '2')).toBe('x = 6');
      expect(multiplySides('a = b', 'c = d')).toBe('a*c = b*d');
      expect(multiplySides('x < 3', '2')).toBe('2*x < 6');
      expect(multiplySides('x < 3', '-2')).toBe('-2*x > -6');
      expect(multiplySides('x <= 3', 'a', 'a > 0')).toBe('a*x <= 3*a');
      expect(multiplySides('x <= 3', 'a', 'a < 0')).toBe('a*x >= 3*a');
      expect(() => multiplySides('x < 3', '0')).toThrow();
      expect(() => multiplySides('x < 3', 'a')).toThrow();

      expect(divideSides('2*x = 6', '2')).toBe('x = 3');
      expect(divideSides('a = b', 'c = d')).toBe('a/c = b/d');
      expect(divideSides('2*x < 6', '2')).toBe('x < 3');
      expect(divideSides('2*x < 6', '-2')).toBe('-x > -3');
      expect(() => divideSides('x = 3', '0')).toThrow(RangeError);
    });

    it('applies function names and callbacks to every side of equations and chained relations', () => {
      expect(applySides('exp', 'log(x) = y')).toBe('x = exp(y)');
      expect(applySides('sin', 'x = pi/2')).toBe('sin(x) = 1');
      expect(applySides((s) => `(${s})^2`, 'sqrt(x) = 3')).toBe('x = 9');
      expect(applySides((s) => `${s} + 1`, '0 < x < 5')).toBe('1 < x + 1 < 6');
      expect(() => applySides('exp', 'x + 1')).toThrow();
      expect(() => invokeRuntime(applySides, 42, 'x = 1')).toThrow(TypeError);
    });
  });

  describe('Row 24: between', () => {
    it('supports numeric interval tests, multi-interval unions, curried operator form, and symbolic form', () => {
      expect(between(0.5, [0, 1])).toBe(true);
      expect(between(0, [0, 1])).toBe(true);
      expect(between(1, [0, 1])).toBe(true);
      expect(between(1.5, [0, 1])).toBe(false);
      expect(between(NaN, [0, 1])).toBe(false);

      expect(
        between(5, [
          [0, 2],
          [4, 6],
        ])
      ).toBe(true);
      expect(
        between(3, [
          [0, 2],
          [4, 6],
        ])
      ).toBe(false);

      const inUnit = between([0, 1]);
      expect(inUnit(0.25)).toBe(true);
      expect(inUnit(-0.1)).toBe(false);
      expect(inUnit(NaN)).toBe(false);

      const inUnion = between([
        [-2, -1],
        [1, 2],
      ]);
      expect(inUnion(-1.5)).toBe(true);
      expect(inUnion(0)).toBe(false);

      expect(between('x', [0, 1])).toBe('0 <= x && x <= 1');
      expect(() => invokeRuntime(between, 0.5, 2)).toThrow(TypeError);
    });
  });

  describe('Row 59: strictInequalities and isStrictInequality', () => {
    it('converts between strict and weak inequalities and tests strictness', () => {
      expect(strictInequalities('x <= 5')).toBe('x < 5');
      expect(strictInequalities('a >= 0 && b <= 1')).toBe('a > 0 && b < 1');
      expect(strictInequalities('x < 5 && y > 0', false)).toBe('x <= 5 && y >= 0');
      expect(strictInequalities('x <= 5', false)).toBe('x <= 5');

      expect(isStrictInequality('x < 5')).toBe(true);
      expect(isStrictInequality('0 < x < 1 && y > 2')).toBe(true);
      expect(isStrictInequality('x <= 5')).toBe(false);
      expect(isStrictInequality('x = 5')).toBe(false);
      expect(isStrictInequality('x + 1')).toBe(false);

      expect(() => invokeRuntime(strictInequalities, 42)).toThrow(TypeError);
      expect(() => invokeRuntime(isStrictInequality, 42)).toThrow(TypeError);
    });
  });

  describe('Row 58: regionFunction', () => {
    it('evaluates symbolic inequalities, compound boolean regions, chained relations, and JS callbacks', () => {
      const disk = regionFunction('x^2 + y^2 <= 1');
      expect(disk.expression).toBe('x^2 + y^2 <= 1');
      expect(disk.variables).toEqual(['x', 'y']);
      expect(disk(0, 0)).toBe(true);
      expect(disk(0.6, 0.8)).toBe(true);
      expect(disk(1, 1)).toBe(false);
      expect(disk(NaN, 0)).toBe(false);
      expect(disk(Infinity, 0)).toBe(false);

      const pts = [
        [0, 0],
        [0.5, 0.5],
        [1, 1],
      ];
      expect(disk.filter(pts)).toEqual([
        [0, 0],
        [0.5, 0.5],
      ]);

      const triangle = regionFunction('x > 0 && y > 0 && x + y < 1');
      expect(triangle(0.2, 0.3)).toBe(true);
      expect(triangle(0.6, 0.6)).toBe(false);

      const band = regionFunction('-1 <= x <= 1 || y >= 5', ['x', 'y']);
      expect(band(0, 0)).toBe(true);
      expect(band(10, 6)).toBe(true);
      expect(band(10, 0)).toBe(false);

      const negated = regionFunction('!(x < 0)');
      expect(negated(2)).toBe(true);
      expect(negated(-2)).toBe(false);

      const cbRegion = regionFunction((x, y) => x * x + y * y < 4, ['x', 'y']);
      expect(cbRegion(1, 1)).toBe(true);
      expect(cbRegion(2, 2)).toBe(false);
      expect(cbRegion(NaN, 1)).toBe(false);
      expect(
        cbRegion.filter([
          [1, 1],
          [3, 0],
        ])
      ).toEqual([[1, 1]]);

      expect(() => invokeRuntime(regionFunction, 42)).toThrow(TypeError);
      expect(() => regionFunction('x + y')).toThrow(SyntaxError);
    });
  });
});
