import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';
import { sweepPool } from './sweep.js';

it.each(['combinations', 'composition', 'permutations'])(
  'matches %s on inputs built by each library',
  (name) => {
    expect([...sweepPool({ only: [name] }).labels]).toEqual([]);
  }
);

it('matches composition signatures and bigint conversion on named and instance calls', () => {
  const actual = compat.create(compat.all);
  const expected = oracle.create(oracle.all);
  for (const [candidate, reference] of [
    [compat.composition, oracle.composition],
    [actual.composition, expected.composition],
  ]) {
    const signatures = Reflect.get(candidate, 'signatures');
    const oracleSignatures = Reflect.get(reference, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(oracleSignatures));
    expect(signatures['number,number'](5, 2)).toBe(oracleSignatures['number,number'](5, 2));
    expect(Reflect.apply(candidate, undefined, [3n, 2n])).toBe(
      Reflect.apply(reference, undefined, [3n, 2n])
    );
    expect(() => Reflect.apply(candidate, undefined, [9007199254740993n, 1n])).toThrow(
      /Cannot implicitly convert bigint to number/
    );
  }
  const actualBig = Reflect.get(actual.composition, 'signatures')['BigNumber,number'](
    actual.bignumber(15),
    4
  );
  const expectedBig = Reflect.get(expected.composition, 'signatures')['BigNumber,number'](
    expected.bignumber(15),
    4
  );
  expect(actualBig).toBeInstanceOf(actual.BigNumber);
  expect(String(actualBig)).toBe(String(expectedBig));
});

it('exposes the native compatibility signatures for Bell, Catalan and Stirling numbers', () => {
  const actual = compat.create(compat.all);
  const expected = oracle.create(oracle.all);
  for (const [name, signature, args] of [
    ['bellNumbers', 'number', [5]],
    ['catalan', 'bigint', [5n]],
    ['stirlingS2', 'bigint,number', [5n, 3]],
  ] as const) {
    for (const [candidate, reference] of [
      [compat[name], oracle[name]],
      [actual[name], expected[name]],
    ]) {
      const signatures = Reflect.get(candidate, 'signatures');
      const oracleSignatures = Reflect.get(reference, 'signatures');
      expect(Object.keys(signatures).sort()).toEqual(Object.keys(oracleSignatures).sort());
      expect(Reflect.apply(signatures[signature], undefined, args)).toBe(
        Reflect.apply(oracleSignatures[signature], undefined, args)
      );
      expect(Reflect.apply(candidate, undefined, args)).toBe(
        Reflect.apply(reference, undefined, args)
      );
    }
  }
});

it('matches the rounding and cached decimal results of the Stirling recurrence', () => {
  const actual = compat.create(compat.all, { precision: 7 });
  const expected = oracle.create(oracle.all, { precision: 7 });
  for (const precision of [7, 25, 7]) {
    actual.config({ precision });
    expected.config({ precision });
    for (const [n, k] of [
      [25, 10],
      [23, 11],
    ]) {
      const got = actual.stirlingS2(actual.bignumber(n), actual.bignumber(k));
      const reference = expected.stirlingS2(expected.bignumber(n), expected.bignumber(k));
      expect(got).toBeInstanceOf(actual.BigNumber);
      expect(String(got)).toBe(String(reference));
    }
  }
});
