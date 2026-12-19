import { invoke } from '../../../arithmetic/runtime-dispatch.js';
/**
 * #1869: `sparse(data, datatype)` and `sparse(datatype)` set the datatype, as
 * `matrix(data, 'sparse', datatype)` does. The expected values were read from mathjs 15.3.0.
 */
import { describe, expect, it } from 'vitest';
import { bignumber, evaluate, fraction, runWithConfig, sparse } from '../../../../src/index.js';

interface Typed {
  datatype(): unknown;
  storage(): string;
  toArray(): unknown;
  _values: unknown[];
}

// The cast lets a test pass a datatype of the wrong type.
const make = (...args: unknown[]) => invoke(sparse, ...args) as Typed;

describe('sparse(data, datatype) sets the datatype (mathjs 15.3.0)', () => {
  it('keeps number entries and records the datatype', () => {
    const m = make(
      [
        [1, 0],
        [0, 2],
      ],
      'number'
    );
    expect(m.storage()).toBe('sparse');
    expect(m.datatype()).toBe('number');
    expect(m.toArray()).toEqual([
      [1, 0],
      [0, 2],
    ]);
  });

  it.each([
    ['BigNumber', bignumber(3), bignumber(5)],
    ['Fraction', fraction(3), fraction(5)],
    ['bigint', 3n, 5n],
  ] as const)('converts %s entries to numbers', (_name, a, b) => {
    const m = make(
      [
        [a, 0],
        [b, 0],
      ],
      'number'
    );
    expect(m.datatype()).toBe('number');
    expect(m._values).toEqual([3, 5]);
    expect(m._values.every((v) => typeof v === 'number')).toBe(true);
  });

  it('sparse(datatype) is an empty matrix of that datatype', () => {
    const m = make('number');
    expect(m.storage()).toBe('sparse');
    expect(m.datatype()).toBe('number');
    expect(m.toArray()).toEqual([]);
  });

  it('one argument leaves the datatype undefined and keeps the entries (edge: unchanged)', () => {
    const big = bignumber(3);
    const m = make([[big, 0]]);
    expect(m.datatype()).toBeUndefined();
    expect(m._values[0]).toBe(big);
  });

  it('a datatype that is not a string is a TypeError (edge)', () => {
    expect(() => make([[1, 2]], 5)).toThrow(TypeError);
  });

  it('a string first argument with a datatype is a TypeError (edge: mathjs has no string, string form)', () => {
    expect(() => make('number', 'number')).toThrow(TypeError);
  });

  it.each(['BigNumber', 'Fraction', 'bigint'] as const)(
    'the expression form gives numbers under number: %s',
    (number) => {
      const m = invoke(runWithConfig, { number }, () =>
        evaluate('sparse([3, 0; 5, 0], "number")')
      ) as Typed;
      expect(m.storage()).toBe('sparse');
      expect(m.datatype()).toBe('number');
      expect(m.toArray()).toEqual([
        [3, 0],
        [5, 0],
      ]);
    }
  );
});
