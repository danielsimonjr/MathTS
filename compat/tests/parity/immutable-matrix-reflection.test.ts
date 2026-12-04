import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('keeps ImmutableDenseMatrix markers on the prototype like MathJS', () => {
  for (const [actual, expected] of [
    [compat, mathjs],
    [compat.default, mathjs.create(mathjs.all)],
    [compat.create(compat.all), mathjs.create(mathjs.all)],
  ] as const) {
    const Actual = actual.ImmutableDenseMatrix;
    const Expected = Reflect.get(expected, 'ImmutableDenseMatrix') as typeof Actual;
    const value = new Actual([[1, 2]]);
    const oracle = new Expected([[1, 2]]);

    for (const key of ['type', 'isImmutableDenseMatrix'] as const) {
      expect(Object.getOwnPropertyDescriptor(value, key)).toEqual(
        Object.getOwnPropertyDescriptor(oracle, key)
      );
      expect(Object.getOwnPropertyDescriptor(Actual.prototype, key)).toEqual(
        Object.getOwnPropertyDescriptor(Expected.prototype, key)
      );
    }
    expect(value).toBeInstanceOf(Actual);
    expect(value.type).toBe(oracle.type);
    expect(value.isImmutableDenseMatrix).toBe(oracle.isImmutableDenseMatrix);
    expect(value.clone().type).toBe(oracle.clone().type);
    const revived = JSON.parse(JSON.stringify(value), actual.reviver);
    const oracleRevived = JSON.parse(JSON.stringify(oracle), expected.reviver);
    expect(revived.type).toBe(oracleRevived.type);
    expect(revived.isImmutableDenseMatrix).toBe(oracleRevived.isImmutableDenseMatrix);
  }
});
