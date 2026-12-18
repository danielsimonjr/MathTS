import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

function snap(value: object) {
  return ['d', 'e', 's'].map((field) => Reflect.get(value, field)).concat(value.valueOf());
}

it('matches MathJS arithmetic when the right BigNumber has one missing leading coefficient', () => {
  const a = compat.create(compat.all);
  const b = mathjs.create(mathjs.all);
  for (const precision of [1, 2, 20, 64])
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const A = a.BigNumber.clone({ precision, rounding });
      const B = Reflect.get(b, 'BigNumber').clone({ precision, rounding });
      for (const left of ['2', '-2', '0', '-0', '1e-10', '1e10'])
        for (const right of ['1234567890123456', '-1234567890123456'])
          for (const op of ['plus', 'minus', 'times', 'div'] as const) {
            const x = new A(right);
            const y = new B(right);
            delete x.d![0];
            delete y.d[0];
            const actual = new A(left)[op](x);
            const expected = new B(left)[op](y);
            expect(snap(actual), [precision, rounding, left, right, op].join(' ')).toEqual(
              snap(expected)
            );
            expect(actual.constructor).toBe(A);
          }
    }
});
