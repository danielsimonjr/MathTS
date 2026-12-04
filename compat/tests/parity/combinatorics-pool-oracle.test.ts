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
