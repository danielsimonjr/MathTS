import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function snapshot(value: unknown) {
  const decimal = value as { d: number[] | null; e: number; s: number; valueOf(): unknown };
  return [decimal.d, decimal.e, decimal.s, decimal.valueOf()];
}

it('matches addition and subtraction of nonzero decimals after deleting a leading word', () => {
  for (const precision of [1, 2, 10, 64]) {
    for (const rounding of [0, 1, 4, 8] as const) {
      const A = compat.BigNumber.clone({ precision, rounding });
      const B = Reflect.get(mathjs, 'BigNumber').clone({ precision, rounding });
      for (const input of ['1234567890123456', '-99999990123456']) {
        for (const right of ['2', '-2', '1234567']) {
          for (const operation of ['plus', 'minus'] as const) {
            const actual = new A(input);
            const expected = new B(input);
            delete actual.d![0];
            delete expected.d[0];
            const result = actual[operation](new A(right));
            expect(snapshot(result)).toEqual(snapshot(expected[operation](new B(right))));
            expect(result.constructor).toBe(A);
          }
        }
      }
    }
  }
});
