import { describe, it, expect } from 'vitest';
import { BigNumber, Complex, Fraction, Unit } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { factoryTyped } from '@danielsimonjr/mathts-matrix/internal';
import * as trig from '../src/internal.js';

describe('standalone typed dispatch', () => {
  it('uses the matrix algorithms for both operand orders', () => {
    expect(trig.atan2([1, 0], 1)).toEqual([Math.PI / 4, 0]);
    const m = DenseMatrix.fromArray([[1, 0]]);
    const dense: unknown = trig.atan2(1, m);
    if (!(dense instanceof DenseMatrix)) throw new Error('Expected a dense result');
    expect(dense.toArray()).toEqual([[Math.PI / 4, Math.PI / 2]]);
    const sparse: unknown = trig.atan2(SparseMatrix.fromDense(m), 1);
    if (!(sparse instanceof SparseMatrix)) throw new Error('Expected a sparse result');
    expect(sparse.toArray()).toEqual([[Math.PI / 4, 0]]);
    expect(trig.atan2([1, 1], [1, 0])).toEqual([Math.PI / 4, Math.PI / 2]);
  });

  it('applies angle units in radians across scalar types', () => {
    for (const fn of [trig.sin, trig.cos, trig.tan, trig.csc, trig.sec, trig.cot]) {
      for (const x of [0.5, new Complex(1, 2), new BigNumber(1)]) {
        const call = fn as (value: unknown) => unknown;
        expect(call(new Unit(x, 'rad'))).toEqual(call(x));
      }
      expect(String(fn(new Unit(new Fraction(1, 2), 'rad')))).toBe(String(fn(new BigNumber(0.5))));
    }
    expect(() => trig.sin(new Unit(1, 'm'))).toThrow(/no angle/);
    expect(() => trig.sin(new Unit(null, 'rad'))).toThrow(/valueless/);
    const angle = new Unit(1, 'rad');
    Object.assign(angle, { value: 1n });
    expect(trig.sin(angle)).toEqual(trig.sin(new BigNumber(1)));
    Object.assign(angle, { value: 'bad' });
    expect(() => trig.sin(angle)).toThrow(/Unexpected type/);
  });

  it('promotes real arguments outside inverse function domains', () => {
    for (const fn of [trig.acsc, trig.asec, trig.acosh]) expect(fn(0.5)).toBeInstanceOf(Complex);
    expect(trig.atanh(2)).toBeInstanceOf(Complex);
  });

  it('preserves exact entries in mixed hypotenuse inputs', () => {
    expect(String(trig.hypot([3n, new Fraction(4, 1)]))).toBe('5');
    expect(String(trig.hypot(3, new BigNumber(4), 12))).toBe('13');
    expect(trig.hypot(DenseMatrix.fromArray([[3, 4]]))).toBe(5);
    expect(() => trig.hypot(['3', 4])).toThrow(/expects number/);
  });
});

describe('standalone leaf factories', () => {
  const scope = { typed: factoryTyped, Complex, BigNumber, config: { predictable: false } };
  const creators = Object.entries(trig).filter(
    ([key]) => key.startsWith('create') && key !== 'createAtan2' && key !== 'createTrigUnit'
  );
  for (const [key, create] of creators) {
    it(`${key} dispatches real, complex and decimal inputs`, () => {
      const fn = (create as (deps: typeof scope) => (x: unknown) => unknown)(scope);
      expect(typeof fn(1)).toBe('number');
      expect(fn(new Complex(1, 1))).toBeInstanceOf(Complex);
      expect(fn(new BigNumber(1))).toBeInstanceOf(BigNumber);
      if (['createAsin', 'createAcos', 'createAtanh', 'createAsech'].includes(key))
        expect(fn(2)).toBeInstanceOf(Complex);
      if (['createAcoth', 'createAcsc', 'createAsec', 'createAcosh'].includes(key))
        expect(fn(0.5)).toBeInstanceOf(Complex);
      if (key === 'createAcoth') expect(fn(0)).toBeInstanceOf(Complex);
      if (key === 'createAsech') {
        expect(fn(-0)).toEqual(new Complex(Infinity, Math.PI));
        expect(fn(-0.5)).toBeInstanceOf(Complex);
      }
      if (key === 'createSin') {
        expect(fn(new Unit(90, 'deg'))).toBe(1);
        expect(() => fn(new Unit(1, 'm'))).toThrow(/no angle/);
      }
    });
  }
});
