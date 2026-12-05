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

it('rounds the signed tiny sinh remainder in its operand class', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = mathjs.create(mathjs.all, { precision: 3 });
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    for (const text of ['9.999e-8', '-9.999e-8']) {
      const settings = { rounding, precision: 4 };
      const A = a.BigNumber.clone(settings);
      const B = Reflect.get(b, 'BigNumber').clone(settings);
      const expected = b.sinh(new B(text));
      const away = rounding === 0 || rounding === (text.startsWith('-') ? 3 : 2);
      const exact = away ? text.replace('9.999e-8', '1e-7') : text;
      const spy = vi.spyOn(Decimal.prototype, 'sinh');
      try {
        const result = a.sinh(new A(text)) as InstanceType<typeof A>;
        expect([result.valueOf(), result.constructor]).toEqual([expected.valueOf(), A]);
        expect(result.valueOf()).toBe(new A(exact).valueOf());
        expect(spy).not.toHaveBeenCalled();
      } finally {
        spy.mockRestore();
      }
    }
  }
});

it('keeps the sinh formula for custom bounds, excess digits and argument reduction', () => {
  for (const [text, precision, minE] of [
    ['.00001', 5, -5],
    ['1.2345e-10', 4, -9e15],
    ['1.000000000000001e-20', 16, -9e15],
    ['.01', 7, -9e15],
  ] as const) {
    const settings = { precision, minE, rounding: 2 as const };
    const A = compat.BigNumber.clone(settings);
    const B = Reflect.get(mathjs, 'BigNumber').clone(settings);
    const expected = mathjs.sinh(new B(text)).valueOf();
    const spy = vi.spyOn(Decimal.prototype, 'sinh');
    try {
      expect((compat.sinh(new A(text)) as InstanceType<typeof A>).valueOf()).toBe(expected);
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
});

it('rounds tiny atanh outward or to the input at the operand precision', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = mathjs.create(mathjs.all, { precision: 3 });
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    for (const [text, precision, minE, native] of [
      ['1.000000000000001e-20', 16, -9e15, true],
      ['-9.999e-8', 4, -9e15, true],
      ['-9.999e-8', 4, -8, false],
      ['.0012345', 4, -9e15, false],
      ['.01', 7, -9e15, false],
    ] as const) {
      const settings = { rounding, precision, minE };
      const A = a.BigNumber.clone(settings);
      const B = Reflect.get(b, 'BigNumber').clone(settings);
      const expected = b.atanh(new B(text)).valueOf();
      const spy = vi.spyOn(Decimal.prototype, 'atanh');
      try {
        const result = a.atanh(new A(text)) as InstanceType<typeof A>;
        expect([result.valueOf(), result.constructor]).toEqual([expected, A]);
        expect(spy.mock.calls.length > 0).toBe(!native);
      } finally {
        spy.mockRestore();
      }
    }
  }
});

it('rounds tiny finite cos in the operand class across all rounding modes', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = mathjs.create(mathjs.all, { precision: 3 });
  for (const precision of [1, 7, 16, 64, 1000]) {
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const settings = { precision, rounding, toExpPos: 0 };
      const A = a.BigNumber.clone(settings);
      const B = Reflect.get(b, 'BigNumber').clone(settings);
      const e = -Math.ceil(precision / 2) - 1;
      for (const sign of ['', '-']) {
        const t = sign + '9.99999e' + e;
        const expected = b.cos(new B(t));
        const spy = vi.spyOn(Decimal.prototype, 'cos');
        try {
          const z = Reflect.apply(a.cos, a, [new A(t)]) as InstanceType<typeof A>;
          expect([z.valueOf(), z.constructor]).toEqual([expected.valueOf(), A]);
          const predecessor = '0.' + '9'.repeat(precision);
          const exact = rounding === 1 || rounding === 3 ? predecessor : '1';
          expect(z.valueOf()).toBe(new A(exact).valueOf());
          expect(spy).not.toHaveBeenCalled();
        } finally {
          spy.mockRestore();
        }
      }
    }
  }
});

it('keeps the regular cos formula above the tiny interval, for custom bounds, and above the pi table', () => {
  const a = compat.create(compat.all),
    b = mathjs.create(mathjs.all);
  for (const [s, precision, minE] of [
    ['-3e-3', 7, -9e15],
    ['-1e-5', 7, -20],
  ] as const) {
    const settings = { precision, rounding: 4, minE } as const;
    const A = a.BigNumber.clone(settings),
      B = Reflect.get(b, 'BigNumber').clone(settings);
    const expected = b.cos(new B(s)).valueOf();
    const spy = vi.spyOn(Decimal.prototype, 'cos');
    try {
      expect((Reflect.apply(a.cos, a, [new A(s)]) as InstanceType<typeof A>).valueOf()).toBe(
        expected
      );
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
  const highPrec = { precision: 1020 } as const;
  const AHigh = a.BigNumber.clone(highPrec);
  const BHigh = Reflect.get(b, 'BigNumber').clone(highPrec);
  expect(() => b.cos(new BHigh('1e-600'))).toThrow('[DecimalError] Precision limit exceeded');
  expect(() => Reflect.apply(a.cos, a, [new AHigh('1e-600')])).toThrow(
    '[DecimalError] Precision limit exceeded'
  );
});

it('rounds tiny finite tan outward or to the input in the operand class across all rounding modes', () => {
  const a = compat.create(compat.all, { precision: 3 });
  const b = mathjs.create(mathjs.all, { precision: 3 });
  for (const precision of [1, 7, 16, 64, 990]) {
    const roundings =
      precision === 990 ? ([0, 4] as const) : ([0, 1, 2, 3, 4, 5, 6, 7, 8] as const);
    for (const rounding of roundings) {
      const settings = { precision, rounding, toExpPos: 0 };
      const A = a.BigNumber.clone(settings);
      const B = Reflect.get(b, 'BigNumber').clone(settings);
      const e = -Math.ceil(precision / 2) - 1;
      const mantissa = precision === 1 ? '9' : '9.99999';
      for (const sign of ['', '-']) {
        const t = sign + mantissa + 'e' + e;
        const expected = b.tan(new B(t));
        const spy = vi.spyOn(Decimal.prototype, 'tan');
        try {
          const z = Reflect.apply(a.tan, a, [new A(t)]) as InstanceType<typeof A>;
          expect([z.valueOf(), z.constructor]).toEqual([expected.valueOf(), A]);
          expect(spy).not.toHaveBeenCalled();
        } finally {
          spy.mockRestore();
        }
      }
    }
  }
});

it('keeps the regular tan formula above the tiny interval, for custom bounds, and above the pi table', () => {
  const a = compat.create(compat.all),
    b = mathjs.create(mathjs.all);
  for (const [s, precision, minE] of [
    ['-3e-3', 7, -9e15],
    ['-1e-5', 7, -20],
  ] as const) {
    const settings = { precision, rounding: 4, minE } as const;
    const A = a.BigNumber.clone(settings),
      B = Reflect.get(b, 'BigNumber').clone(settings);
    const expected = b.tan(new B(s)).valueOf();
    const spy = vi.spyOn(Decimal.prototype, 'tan');
    try {
      expect((Reflect.apply(a.tan, a, [new A(s)]) as InstanceType<typeof A>).valueOf()).toBe(
        expected
      );
      expect(spy).toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
  const highPrec = { precision: 1020 } as const;
  const AHigh = a.BigNumber.clone(highPrec);
  const BHigh = Reflect.get(b, 'BigNumber').clone(highPrec);
  expect(() => b.tan(new BHigh('1e-600'))).toThrow('[DecimalError] Precision limit exceeded');
  expect(() => Reflect.apply(a.tan, a, [new AHigh('1e-600')])).toThrow(
    '[DecimalError] Precision limit exceeded'
  );
});
