import Decimal from 'decimal.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it, vi } from 'vitest';

it('rounds tiny finite cosh in the operand class across all rounding modes', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = mathjs.create(mathjs.all, { precision: 3 });
  for (const precision of [1, 7, 16, 64, 1050]) {
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const settings = { precision, rounding, toExpPos: 0 };
      const A = a.BigNumber.clone(settings);
      const B = Reflect.get(b, 'BigNumber').clone(settings);
      const e = -Math.ceil(precision / 2) - 1;
      for (const sign of ['', '-']) {
        const t = sign + '9.99999e' + e;
        const expected = b.cosh(new B(t));
        const spy = vi.spyOn(Decimal.prototype, 'cosh');
        try {
          const z = a.cosh(new A(t)) as InstanceType<typeof A>;
          expect([z.valueOf(), z.constructor]).toEqual([expected.valueOf(), A]);
          const successor = precision === 1 ? '2' : '1.' + '0'.repeat(precision - 2) + '1';
          const exact = rounding === 0 || rounding === 2 ? successor : '1';
          expect(z.valueOf()).toBe(new A(exact).valueOf());
          expect(spy).not.toHaveBeenCalled();
        } finally {
          spy.mockRestore();
        }
      }
    }
  }
});

it('keeps the regular formula above the tiny interval and for custom exponent limits', () => {
  const a = compat.create(compat.all),
    b = mathjs.create(mathjs.all);
  for (const [s, minE] of [
    ['-3e-3', -9e15],
    ['-1e-5', -20],
  ] as const) {
    const settings = { precision: 7, rounding: 4, minE } as const;
    const A = a.BigNumber.clone(settings),
      B = Reflect.get(b, 'BigNumber').clone(settings);
    const expected = b.cosh(new B(s)).valueOf();
    const spy = vi.spyOn(Decimal.prototype, 'cosh');
    try {
      expect((a.cosh(new A(s)) as InstanceType<typeof A>).valueOf()).toBe(expected);
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
});
