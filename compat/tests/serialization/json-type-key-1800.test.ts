/**
 * #1800: the native packages renamed their serialization key to `mathts`. compat output
 * must stay identical to mathjs, so compat keeps writing the key `mathjs`; its reviver
 * reads both keys.
 */
import { requireMembers } from '../helpers/runtime-surface.js';
import { describe, it, expect } from 'vitest';
import { create as createOracle, all as oracleAll } from 'mathjs';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { Complex, Range } from '@danielsimonjr/mathts-core';
import { replacer as nativeReplacer } from '@danielsimonjr/mathts-functions';
import { create, all, replacer, reviver } from '../../src/index.js';

/** The calls these tests make on both instances: compat's and the mathjs oracle's. */
interface SerializableSurface {
  complex(re: number, im: number): unknown;
  fraction(n: number, d: number): unknown;
  bignumber(value: string): unknown;
  unit(value: number, name: string): unknown;
  matrix(data: number[][]): unknown;
  sparse(data: number[][]): unknown;
  Range: new (start: number, end: number) => unknown;
  index(...ranges: number[]): unknown;
  evaluate(expression: string): unknown;
  chain(value: number): unknown;
  parse(expression: string): unknown;
}

describe('#1800 compat keeps the mathjs serialization key', () => {
  const math = create(all);
  const oracle = createOracle(oracleAll);

  it('loading compat leaves the native key active', () => {
    expect(getJsonTypeKey()).toBe('mathts');
    const values = [new Complex(1, 2), math.complex(1, 2), new Range(1, 3), new math.Range(1, 3)];
    expect(JSON.parse(JSON.stringify(values))).toEqual([
      { mathts: 'Complex', re: 1, im: 2 },
      { mathjs: 'Complex', re: 1, im: 2 },
      { mathts: 'Range', start: 1, end: 3, step: 1 },
      { mathjs: 'Range', start: 1, end: 3, step: 1 },
    ]);
  });

  const builders: [string, (m: SerializableSurface) => unknown][] = [
    ['Complex', (m) => m.complex(1, 2)],
    ['Fraction', (m) => m.fraction(1, 3)],
    ['BigNumber', (m) => m.bignumber('2.5')],
    ['Unit', (m) => m.unit(2, 'cm')],
    ['DenseMatrix', (m) => m.matrix([[1, 2]])],
    ['SparseMatrix', (m) => m.sparse([[1, 0]])],
    ['Range', (m) => new m.Range(2, 4)],
    ['Index', (m) => m.index(1)],
    ['ResultSet', (m) => m.evaluate('1\n2')],
    ['Chain', (m) => m.chain(2)],
    ['OperatorNode', (m) => m.parse('1 + x')],
    ['FunctionAssignmentNode', (m) => m.parse('f(x) = a[1] ? {b: 2} : (3:4)')],
  ];

  for (const [type, build] of builders) {
    it(`${type} serializes exactly as in mathjs`, () => {
      const text = JSON.stringify(
        build(
          requireMembers<SerializableSurface>(
            math,
            'complex',
            'fraction',
            'bignumber',
            'unit',
            'matrix'
          )
        )
      );
      expect(text).toBe(
        JSON.stringify(
          build(
            requireMembers<SerializableSurface>(
              oracle,
              'complex',
              'fraction',
              'bignumber',
              'unit',
              'matrix'
            )
          )
        )
      );
      expect(text).toContain(`"mathjs":"${type}"`);
      expect(text).not.toContain('"mathts"');
    });
  }

  it('replacer writes the mathjs key', () => {
    const values = [Infinity, NaN, 5n];
    const text = JSON.stringify(values, replacer);
    expect(text).toBe(JSON.stringify(values, oracle.replacer));
    expect(JSON.stringify(values, math.replacer)).toBe(text);
    expect(text).not.toContain('"mathts"');
  });

  it('uses the shim key for exceptional primitives under a native write key', () => {
    const previousKey = getJsonTypeKey();
    setJsonTypeKey('mathts');
    try {
      const values = [Infinity, -Infinity, NaN, 5n];
      const expected = JSON.stringify(values, oracle.replacer);
      expect(JSON.stringify(values, replacer)).toBe(expected);
      expect(JSON.stringify(values, math.replacer)).toBe(expected);
      expect(JSON.stringify(values, nativeReplacer)).toContain('"mathts":"bigint"');
      expect(getJsonTypeKey()).toBe('mathts');
    } finally {
      setJsonTypeKey(previousKey);
    }
  });

  for (const key of ['mathjs', 'mathts']) {
    it(`reviver reads values tagged with ${key}`, () => {
      const text =
        `{"z":{"${key}":"Complex","re":1,"im":2},"f":{"${key}":"Fraction","n":"1","d":"3"},` +
        `"b":{"${key}":"BigNumber","value":"2.5"},"u":{"${key}":"Unit","value":2,"unit":"cm","fixPrefix":false},` +
        `"m":{"${key}":"DenseMatrix","data":[[1,2]],"size":[1,2]},"n":{"${key}":"bigint","value":"5"}}`;
      for (const revive of [reviver, math.reviver]) {
        const back = JSON.parse(text, revive) as Record<string, unknown>;
        expect(math.isComplex(back.z)).toBe(true);
        expect(String(back.z)).toBe('1 + 2i');
        expect(math.isFraction(back.f)).toBe(true);
        expect(math.isBigNumber(back.b)).toBe(true);
        expect(String(back.b)).toBe('2.5');
        expect(math.isUnit(back.u)).toBe(true);
        expect(String(back.u)).toBe('2 cm');
        expect(math.isDenseMatrix(back.m)).toBe(true);
        expect(back.n).toBe(5n);
      }
    });
  }
});
