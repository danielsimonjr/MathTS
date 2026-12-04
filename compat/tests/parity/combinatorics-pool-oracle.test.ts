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
