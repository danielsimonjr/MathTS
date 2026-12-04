import Decimal from 'decimal.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it, vi } from 'vitest';

it('saturates separated integer powers with the receiver bounds and exact odd parity', () => {
  const a = compat.create(compat.all),
    b = mathjs.create(mathjs.all);
  for (const precision of [1, 64, 1050])
    for (const rounding of [0, 3, 6, 8] as const) {
      for (const [base, exponent, maxE, terminal] of [
        ['-11', '9007199254740993', 9e15, '-Infinity'],
        ['-11', '-9007199254740993', 9e15, '0'],
        ['-2', '100000000000000001', 9e15, '-Infinity'],
        ['-2', '100000000000000002', 9e15, 'Infinity'],
        ['-0.5', '-100000000000000001', 9e15, '-Infinity'],
        ['0.099999999999999999', '9007199254740993', 9e15, '0'],
        ['-3', '9007199254740993', 100, '-Infinity'],
        ['-3', '9007199254740993', 2, 'Infinity'],
      ] as const) {
        const settings = { precision, rounding, maxE, toExpPos: 0 };
        const A = a.BigNumber.clone(settings),
          B = Reflect.get(b, 'BigNumber').clone(settings);
        const expected = b.pow(new B(base), b.bignumber(exponent));
        const spy = vi.spyOn(Decimal.prototype, 'pow');
        try {
          const z = a.pow(new A(base), a.bignumber(exponent)) as InstanceType<typeof A>;
          expect(z.valueOf()).toBe(expected.valueOf());
          expect(z.toFixed()).toBe(terminal);
          expect(z.constructor).toBe(A);
          expect(spy).not.toHaveBeenCalled();
        } finally {
          spy.mockRestore();
        }
      }
    }
});

it('retains nonterminal powers and the logarithm precision limit below the bound', () => {
  const a = compat.create(compat.all),
    b = mathjs.create(mathjs.all);
  for (const precision of [64, 1050]) {
    const A = a.BigNumber.clone({ precision }),
      B = Reflect.get(b, 'BigNumber').clone({ precision });
    const actual = () =>
      a.pow(new A(-2), a.bignumber('9007199254740993')) as InstanceType<typeof A>;
    const expected = () => b.pow(new B(-2), b.bignumber('9007199254740993'));
    if (precision === 1050) {
      expect(expected).toThrow('Precision limit exceeded');
      expect(actual).toThrow('Precision limit exceeded');
    } else expect(actual().valueOf()).toBe(expected().valueOf());
  }
});
