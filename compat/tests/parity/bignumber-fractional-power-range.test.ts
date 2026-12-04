import Decimal from 'decimal.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it, vi } from 'vitest';

it('resolves fractional powers with a binary64 terminal estimate far beyond the owner range', () => {
  const a = compat.create(compat.all),
    b = oracle.create(oracle.all);
  for (const precision of [1, 7, 1050])
    for (const rounding of [0, 3, 6, 8] as const) {
      for (const [minE, maxE, base, exponent, terminal] of [
        [-2000, 2, '1.2345e-1200', '-0.5', 'Infinity'],
        [-2, 2000, '1.2345e1200', '-0.5', '0'],
        [-300, 300, '1e100', '10.5', 'Infinity'],
        [-300, 300, '1e100', '-10.5', '0'],
        [-3, 3, '0.0199', '650.5', '0'],
        [-9e15, 9e15, '19.95', '18000000000000004.5', 'Infinity'],
        [-3, 3, '10', '10000.5', 'Infinity'],
      ] as const) {
        const settings = { precision, rounding, minE, maxE };
        const A = a.BigNumber.clone(settings),
          B = Reflect.get(b, 'BigNumber').clone(settings);
        const expected = b.pow(new B(base), b.bignumber(exponent));
        const spy = vi.spyOn(Decimal.prototype, 'pow');
        try {
          const z = a.pow(new A(base), a.bignumber(exponent)) as InstanceType<typeof A>;
          expect([z.valueOf(), expected.valueOf(), z.constructor === A]).toEqual([
            terminal,
            terminal,
            true,
          ]);
          expect(spy).not.toHaveBeenCalled();
        } finally {
          spy.mockRestore();
        }
      }
    }
});

it('preserves the MathJS precision error for an out-of-range result with finite binary64 estimate', () => {
  const a = compat.create(compat.all),
    b = oracle.create(oracle.all);
  const settings = { precision: 1050, minE: -2, maxE: 2 };
  const A = a.BigNumber.clone(settings),
    B = Reflect.get(b, 'BigNumber').clone(settings);
  expect(() => b.pow(new B(10), b.bignumber('8.5'))).toThrow('Precision limit exceeded');
  expect(() => a.pow(new A(10), a.bignumber('8.5'))).toThrow('Precision limit exceeded');
});
