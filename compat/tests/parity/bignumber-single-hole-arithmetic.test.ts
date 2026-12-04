import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches terminating arithmetic with one single-word hole and an intact operand', () => {
  const a = compat.create(compat.all);
  const b = mathjs.create(mathjs.all);
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    const settings = { precision: 3, rounding, minE: -2, maxE: 2 };
    const A = a.BigNumber.clone(settings);
    const B = Reflect.get(b, 'BigNumber').clone(settings);
    for (const src of ['2', '-2', '0', '-0', '2e2', '-2e-2', '2e30', '-2e-30']) {
      for (const arg of ['1.23456', '-1.23456', '0', '-0', 'Infinity', '-Infinity', 'NaN']) {
        for (const left of [true, false]) {
          const x = (left ? new A(src) : a.bignumber(src)) as unknown as InstanceType<typeof A>;
          const y = left ? new B(src) : b.bignumber(src);
          if (x.d?.length !== 1) continue;
          delete x.d[0];
          delete y.d[0];
          const intact = left ? a.bignumber(arg) : new A(arg);
          const reference = left ? b.bignumber(arg) : new B(arg);
          for (const op of ['plus', 'minus', 'times', 'div'] as const) {
            const v = (left ? x[op](intact) : intact[op](x)) as unknown as InstanceType<typeof A>;
            const w = left ? y[op](reference) : reference[op](y);
            expect(
              [v.constructor === A, v.valueOf(), v.s, v.e, v.d],
              [rounding, src, arg, left, op].join(' ')
            ).toEqual([true, w.valueOf(), w.s, w.e, w.d]);
          }
        }
      }
    }
  }
});
