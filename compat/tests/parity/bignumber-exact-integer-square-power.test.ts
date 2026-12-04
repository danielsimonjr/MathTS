import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import Decimal from 'decimal.js';
import { expect, it, vi } from 'vitest';

it('uses exact roots of single-word integer squares at receiver precision', () => {
  const a = compat.create(compat.all, { precision: 2 }),
    b = mathjs.create(mathjs.all, { precision: 2 });
  const foreignA = compat.BigNumber.clone({ toExpNeg: 0 });
  const foreignB = Reflect.get(mathjs, 'BigNumber').clone({ toExpNeg: 0 });
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const)
    for (const [precision, root] of [
      [1, 2],
      [3, 125],
      [4, 3162],
      [64, 256],
    ]) {
      const cfg = { precision, rounding, toExpPos: 0 };
      const A = a.BigNumber.clone(cfg),
        B = Reflect.get(b, 'BigNumber').clone(cfg);
      const expected = b.pow(new B(root * root), new foreignB('0.5'));
      const spy = vi.spyOn(Decimal.prototype, 'pow');
      try {
        const z = a.pow(new A(root * root), new foreignA('0.5')) as InstanceType<typeof A>;
        expect(z.valueOf()).toBe(expected.valueOf());
        expect(z.toFixed()).toBe(String(root));
        expect(z.constructor).toBe(A);
        expect(spy).not.toHaveBeenCalled();
      } finally {
        spy.mockRestore();
      }
    }
});

it('preserves the fallback for squares outside the proven domain, close values and neighboring exponents', () => {
  const math = compat.create(compat.all);
  for (const [base, y, p] of [
    ['4.000000000000000000000000000001', '0.5', 7],
    ['4', '0.50000000000000000001', 7],
    ['100000000', '0.5', 64],
    ['15625', '0.5', 2],
    ['4', '0.5', 65],
    ['9', '-0.5', 64],
    ['5', '0.5', 64],
  ] as const) {
    const C = math.BigNumber.clone({ precision: p });
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    try {
      math.pow(new C(base), math.bignumber(y));
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
});

it('resolves terminating reciprocal roots only when the exact coefficient fits', () => {
  const a = compat.create(compat.all),
    b = mathjs.create(mathjs.all);
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const)
    for (const [root, precision, decimal] of [
      [2, 1, '0.5'],
      [25, 1, '0.04'],
      [625, 2, '0.0016'],
      [2048, 8, '0.00048828125'],
    ] as const) {
      const cfg = { precision, rounding };
      const A = a.BigNumber.clone(cfg),
        B = Reflect.get(b, 'BigNumber').clone(cfg);
      const expected = b.pow(new B(root * root), b.bignumber('-0.5'));
      const spy = vi.spyOn(Decimal.prototype, 'pow');
      try {
        const z = a.pow(new A(root * root), a.bignumber('-0.5')) as InstanceType<typeof A>;
        expect(z.valueOf()).toBe(expected.valueOf());
        expect(z.toFixed()).toBe(decimal);
        expect(z.constructor).toBe(A);
        expect(spy).not.toHaveBeenCalled();
      } finally {
        spy.mockRestore();
      }
    }
});

it('keeps constructor-clamped exponent behavior and rejects a reciprocal that needs more digits', () => {
  const a = compat.create(compat.all),
    b = mathjs.create(mathjs.all);
  for (const [base, y, precision, minE] of [
    [4, '0.5', 64, 0],
    [7, '-0.5', 1050, 0],
    [625 ** 2, '-0.5', 1, -9e15],
  ] as const) {
    const settings = { precision, minE, rounding: 0 } as const;
    const A = a.BigNumber.clone(settings),
      B = Reflect.get(b, 'BigNumber').clone(settings);
    const expected = b.pow(new B(base), b.bignumber(y));
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    try {
      const z = a.pow(new A(base), a.bignumber(y)) as InstanceType<typeof A>;
      expect(z.valueOf()).toBe(expected.valueOf());
      if (minE === 0) expect(spy).not.toHaveBeenCalled();
      else expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
});
