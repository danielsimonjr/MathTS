import { members } from '../../parity/runtime.js';
/**
 * @danielsimonjr/mathts-compat Tests
 *
 * Tests for the mathjs compatibility layer.
 */

import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import { DenseMatrix as NativeDenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  create,
  all,
  complex,
  fraction,
  bignumber,
  matrix,
  sparse,
  Complex,
  Fraction,
  type CompatFractionValue,
  BigNumber,
  DenseMatrix,
  transpose,
  det,
  identity,
  zeros,
  ones,
  size,
  conj,
  re,
  im,
  arg,
  isComplex_,
  isFraction_,
  isBigNumber_,
  isNumber_,
  isMatrix,
  i,
  pi,
  e,
  phi,
  tau,
} from '../../../src/index.js';

/** mathjs `DenseMatrix#get` takes one array index. */
function cell(matrix: object, index: number[]): unknown {
  return (matrix as { get(index: number[]): unknown }).get(index);
}

describe('@danielsimonjr/mathts-compat', () => {
  describe('create() factory', () => {
    it('should create a math instance with all functions', () => {
      const math = create(all);

      expect(math).toBeDefined();
      expect(typeof math.add).toBe('function');
      expect(typeof math.complex).toBe('function');
      expect(typeof math.matrix).toBe('function');
    });

    it('should support configuration', () => {
      const math = create(all, { precision: 128, epsilon: 1e-15 });
      const config = math.config();

      expect(config.precision).toBe(128);
      expect(config.epsilon).toBe(1e-15);
    });

    it('should allow config updates', () => {
      const math = create(all);
      math.config({ precision: 256 });

      expect(math.config().precision).toBe(256);
    });
  });

  describe('complex()', () => {
    it('should create complex number from real and imaginary parts', () => {
      const c = complex(3, 4);

      expect(c).toBeInstanceOf(Complex);
      expect(c.re).toBe(3);
      expect(c.im).toBe(4);
    });

    it('should create complex number from real only', () => {
      const c = complex(5);

      expect(c.re).toBe(5);
      expect(c.im).toBe(0);
    });

    it('should return COMPLEX_ZERO for undefined', () => {
      const c = complex();

      expect(c.re).toBe(0);
      expect(c.im).toBe(0);
    });

    it('converts a BigNumber pair and rejects a Complex part, as in mathjs (#1220)', () => {
      const c = complex(bignumber(1) as never, bignumber(2) as never);
      expect([c.re, c.im]).toEqual([1, 2]);
      expect(() => complex(new Complex(1, 2), 5)).toThrow(TypeError);
      expect(() => complex(1, new Complex(1, 2) as never)).toThrow(TypeError);
    });

    it('converts as a map callback and rejects a third argument, as the functions complex (#1220)', () => {
      const viaMap = [1, 2].map(complex as never) as Complex[];
      expect(viaMap.map((c) => [c.re, c.im])).toEqual([
        [1, 0],
        [2, 0],
      ]);
      const f = complex as (...a: unknown[]) => Complex;
      expect(() => f(1, 2, 3)).toThrow(/Too many arguments in function complex/);
      expect(() => f(undefined, 1)).toThrow(TypeError);
      expect(() => f(null, 1)).toThrow(TypeError);
      expect(f(true)).toMatchObject({ re: 1, im: 0 });
      expect(f(2n, 3n)).toMatchObject({ re: 2, im: 3 });
    });

    it('clones Complex instances with the same components as MathJS', () => {
      const original = new Complex(1, 2);
      const oracleInput = mathjs.complex(1, 2);
      const expected = mathjs.complex(oracleInput);
      const actual = complex(original);

      expect(expected).not.toBe(oracleInput);
      expect(actual).not.toBe(original);
      expect([actual.re, actual.im]).toEqual([expected.re, expected.im]);
    });

    it('should parse complex string', () => {
      const c = complex('3+4i');

      expect(c.re).toBe(3);
      expect(c.im).toBe(4);
    });
  });

  describe('fraction()', () => {
    it('should create fraction from numerator and denominator', () => {
      const f = fraction(1, 2) as CompatFractionValue;

      expect(f).toBeInstanceOf(Fraction);
      expect(f.s * f.n).toBe(1n);
      expect(f.d).toBe(2n);
    });

    it('should create fraction from string', () => {
      const f = fraction('3/4') as CompatFractionValue;

      expect(f.s * f.n).toBe(3n);
      expect(f.d).toBe(4n);
    });

    it('should create fraction from number', () => {
      const f = fraction(0.5) as CompatFractionValue;

      expect(f.s * f.n).toBe(1n);
      expect(f.d).toBe(2n);
    });

    it('should return zero fraction for zero', () => {
      const f = fraction(0) as CompatFractionValue;

      expect(f.s * f.n).toBe(0n);
      expect(f.d).toBe(1n);
    });
  });

  describe('bignumber()', () => {
    it('should create BigNumber from string', () => {
      const bn = bignumber('123.456');

      expect(bn).toBeInstanceOf(BigNumber);
      expect(bn.toString()).toBe('123.456');
    });

    it('should create BigNumber from number', () => {
      const bn = bignumber(42);

      expect(bn.valueOf()).toBe('42');
    });

    it('should return zero BigNumber for undefined', () => {
      const bn = bignumber();

      expect(bn.valueOf()).toBe('0');
    });
  });

  describe('matrix()', () => {
    it('should create DenseMatrix from 2D array', () => {
      const m = matrix([
        [1, 2],
        [3, 4],
      ]);

      expect(isMatrix(m)).toBe(true);
      expect(typeof (m as { subset?: unknown }).subset).toBe('function');
      const get = (m as { get(index: number[]): number }).get.bind(m);
      expect(get([0, 0])).toBe(1);
      expect(get([1, 1])).toBe(4);
    });

    it('should create SparseMatrix when format is sparse', () => {
      const m = matrix(
        [
          [1, 0],
          [0, 4],
        ],
        'sparse'
      );

      expect(isMatrix(m)).toBe(true);
    });

    it('should return empty DenseMatrix for undefined', () => {
      const m = matrix();

      expect(isMatrix(m)).toBe(true);
      expect((members(m, 'size') as mathjs.Matrix).size()[0]).toBe(0);
      expect(m.cols).toBe(0);
    });
  });

  describe('sparse()', () => {
    it('should create SparseMatrix from 2D array', () => {
      const m = sparse([
        [1, 0],
        [0, 4],
      ]);

      expect(isMatrix(m)).toBe(true);
      const getAt = (m as { get(index: number[]): number }).get.bind(m);
      expect(getAt([0, 0])).toBe(1);
      expect(getAt([1, 1])).toBe(4);
    });
  });

  describe('Matrix operations', () => {
    it('transpose() should transpose matrix', () => {
      const m = matrix([
        [1, 2, 3],
        [4, 5, 6],
      ]);
      const t = transpose(m);
      if (Array.isArray(t)) throw new TypeError('transpose(Matrix) must return a Matrix');

      expect((members(t, 'size') as mathjs.Matrix).size()[0]).toBe(3);
      expect(t.cols).toBe(2);
      expect(cell(t, [0, 0])).toBe(1);
      expect(cell(t, [0, 1])).toBe(4);
    });

    it('transpose() should work with arrays (array in → array out, like mathjs)', () => {
      const t = transpose([
        [1, 2],
        [3, 4],
      ]);

      expect(t).toEqual([
        [1, 3],
        [2, 4],
      ]);
    });

    it('det() should compute determinant', () => {
      const d = det([
        [1, 2],
        [3, 4],
      ]);

      expect(d).toBeCloseTo(-2);
    });

    it('det() should handle 3x3 matrix', () => {
      const d = det([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 10],
      ]);

      expect(d).toBeCloseTo(-3);
    });

    it('identity() should create identity matrix', () => {
      // #1550: the mathjs-shaped factory; the compat instance type is the
      // portable TypedFunction surface, so the matrix shape is asserted here.
      const I = identity(3) as DenseMatrix;

      expect(cell(I, [0, 0])).toBe(1);
      expect(cell(I, [1, 1])).toBe(1);
      expect(cell(I, [2, 2])).toBe(1);
      expect(cell(I, [0, 1])).toBe(0);
    });

    it('zeros() should create zero matrix', () => {
      const z = zeros(2, 3) as DenseMatrix;
      // #1550: the mathjs-shaped factory returns the mathjs DenseMatrix kind.
      expect((z as { isDenseMatrix?: boolean }).isDenseMatrix ?? z instanceof DenseMatrix).toBe(
        true
      );

      expect((members(z, 'size') as mathjs.Matrix).size()[0]).toBe(2);
      expect(z.cols).toBe(3);
      expect(cell(z, [0, 0])).toBe(0);
    });

    it('ones() should create ones matrix', () => {
      const o = ones(2, 2) as DenseMatrix;
      // #1550: the mathjs-shaped factory returns the mathjs DenseMatrix kind.
      expect((o as { isDenseMatrix?: boolean }).isDenseMatrix ?? o instanceof DenseMatrix).toBe(
        true
      );

      expect(cell(o, [0, 0])).toBe(1);
      expect(cell(o, [1, 1])).toBe(1);
    });

    it('size() should return matrix dimensions', () => {
      const s = size([
        [1, 2, 3],
        [4, 5, 6],
      ]);

      expect(s).toEqual([2, 3]);
    });
  });

  describe('Complex operations', () => {
    it('conj() should return conjugate', () => {
      const c = new Complex(3, 4);
      const cj = conj(c);

      expect(cj.re).toBe(3);
      expect(cj.im).toBe(-4);
    });

    it('re() should return real part', () => {
      const c = new Complex(3, 4);

      expect(re(c)).toBe(3);
      expect(re(5)).toBe(5);
    });

    it('im() should return imaginary part', () => {
      const c = new Complex(3, 4);

      expect(im(c)).toBe(4);
      expect(im(5)).toBe(0);
    });

    it('arg() should return argument', () => {
      const c = new Complex(1, 1);

      expect(arg(c)).toBeCloseTo(Math.PI / 4);
    });
  });

  describe('Type checking', () => {
    it('isComplex_() should detect Complex', () => {
      expect(isComplex_(new Complex(1, 2))).toBe(true);
      expect(isComplex_(5)).toBe(false);
    });

    it('isFraction_() should detect Fraction', () => {
      expect(isFraction_(new Fraction(1, 2))).toBe(true);
      expect(isFraction_(0.5)).toBe(false);
    });

    it('isBigNumber_() should detect BigNumber', () => {
      expect(isBigNumber_(new BigNumber(5))).toBe(true);
      expect(isBigNumber_(5)).toBe(false);
    });

    it('isNumber_() should detect numbers', () => {
      expect(isNumber_(5)).toBe(true);
      expect(isNumber_('5')).toBe(false);
    });

    it('isMatrix() should detect matrices', () => {
      expect(isMatrix(new NativeDenseMatrix(2, 2))).toBe(true);
      expect(isMatrix([[1, 2]])).toBe(false);
    });
  });

  describe('Constants', () => {
    it('should export i', () => {
      expect(i).toBeInstanceOf(Complex);
      expect(i.re).toBe(0);
      expect(i.im).toBe(1);
    });

    it('should export pi', () => {
      expect(pi).toBeCloseTo(Math.PI);
    });

    it('should export e', () => {
      expect(e).toBeCloseTo(Math.E);
    });

    it('should export phi (golden ratio)', () => {
      expect(phi).toBeCloseTo((1 + Math.sqrt(5)) / 2);
    });

    it('should export tau', () => {
      expect(tau).toBeCloseTo(2 * Math.PI);
    });
  });

  describe('MathInstance API', () => {
    const math = create(all);

    it('should have arithmetic functions', () => {
      expect(math.add(1, 2)).toBe(3);
      expect(math.subtract(5, 3)).toBe(2);
      expect(math.multiply(3, 4)).toBe(12);
      expect(math.divide(10, 2)).toBe(5);
    });

    it('should have trigonometric functions', () => {
      expect(math.sin(0)).toBe(0);
      expect(math.cos(0)).toBe(1);
      expect(math.tan(0)).toBe(0);
    });

    it('should have type creation functions', () => {
      const c = math.complex(1, 2);
      expect(c.re).toBe(1);
      expect(c.im).toBe(2);
    });

    it('should have constants', () => {
      expect(math.pi).toBe(Math.PI);
      expect(math.e).toBe(Math.E);
    });
  });
});
