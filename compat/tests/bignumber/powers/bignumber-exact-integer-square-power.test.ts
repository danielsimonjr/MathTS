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

it('uses exact native fourth roots of one-word powers at receiver precision', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    for (const [root, precision] of [
      [2, 1],
      [10, 1],
      [12, 2],
      [56, 64],
    ]) {
      const A = actual.BigNumber.clone({ precision, rounding });
      const B = Reflect.get(expected, 'BigNumber').clone({ precision, rounding });
      const operand = root ** 4;
      const reference = expected.pow(new B(operand), new B('0.25')).valueOf();
      const spy = vi.spyOn(Decimal.prototype, 'pow');
      try {
        const result = actual.pow(new A(operand), new A('0.25')) as InstanceType<typeof A>;
        expect(result.valueOf()).toBe(reference);
        expect(result.toFixed()).toBe(String(root));
        expect(result.constructor).toBe(A);
        expect(spy).not.toHaveBeenCalled();
      } finally {
        spy.mockRestore();
      }
    }
  }
});

it('uses native roots for exact one-word fractional squares', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    const A = actual.BigNumber.clone({ precision: 5, rounding });
    const B = Reflect.get(expected, 'BigNumber').clone({ precision: 5, rounding });
    for (const [base, root] of [
      ['0.04', '0.2'],
      ['0.0016', '0.04'],
      ['0.015625', '0.125'],
      ['4e-14', '0.0000002'],
    ]) {
      const reference = expected.pow(new B(base), new B('0.5')).valueOf();
      const spy = vi.spyOn(Decimal.prototype, 'pow');
      try {
        const result = actual.pow(new A(base), new A('0.5')) as InstanceType<typeof A>;
        expect(result.valueOf()).toBe(reference);
        expect(result.toFixed()).toBe(root);
        expect(result.constructor).toBe(A);
        expect(spy).not.toHaveBeenCalled();
      } finally {
        spy.mockRestore();
      }
    }
  }
});

it('rounds an exact fourth root at precision 1 natively, as mathjs does', () => {
  // 20736 ** 0.25 = 12 is outside the exact-root domain at precision 1, but its rounding digits
  // (20000) are clear of every boundary, so the fixed-point power path (#2416) takes it.
  const a = compat.create(compat.all),
    b = mathjs.create(mathjs.all);
  for (const rounding of [0, 1, 4, 6] as const) {
    const A = a.BigNumber.clone({ precision: 1, rounding }),
      B = Reflect.get(b, 'BigNumber').clone({ precision: 1, rounding });
    const expected = b.pow(new B('20736'), b.bignumber('0.25')).valueOf();
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    try {
      const z = a.pow(new A('20736'), a.bignumber('0.25')) as InstanceType<typeof A>;
      expect(z.valueOf()).toBe(expected);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
});

it('uses native rounding for exact squares outside the proven domain and neighboring exponents', () => {
  const math = compat.create(compat.all);
  for (const [base, y, p] of [
    ['4', '0.50000000000000000001', 7],
    ['100000000', '0.5', 64],
    ['15625', '0.5', 2],
    ['4', '0.5', 65],
    ['16', '0.25', 65],
    ['16', '-0.25', 64],
    ['0.0016', '-0.5', 64],
    ['4e-16', '0.5', 64],
    ['1e-32', '0.25', 64],
  ] as const) {
    const C = math.BigNumber.clone({ precision: p });
    const spy = vi.spyOn(Decimal.prototype, 'pow');
    try {
      const expected = new (Decimal.clone({ precision: p }))(base).pow(y).valueOf();
      spy.mockClear();
      expect((math.pow(new C(base), math.bignumber(y)) as InstanceType<typeof C>).valueOf()).toBe(
        expected
      );
      expect(spy).not.toHaveBeenCalled();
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
      // The exact-root path rejects 1/625 at precision 1; the fixed-point power path (#2416)
      // rounds it natively because its rounding digits are clear of every boundary.
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
});

it('underflows a foreign fractional exponent at the receiving constructor before powering', () => {
  const a = compat.create(compat.all);
  const b = mathjs.create(mathjs.all);
  const spy = vi.spyOn(Decimal.prototype, 'pow');
  try {
    for (const precision of [1, 6, 64, 1050]) {
      for (const minE of [0, -2, -400]) {
        for (const rounding of [0, 3, 4, 8] as const) {
          const settings = { precision, minE, rounding };
          const A = a.BigNumber.clone(settings);
          const B = Reflect.get(b, 'BigNumber').clone(settings);
          for (const base of ['2', '14']) {
            for (const sign of ['', '-']) {
              const exponent = `${sign}125e${minE - 3}`;
              const expected = b.pow(new B(base), b.bignumber(exponent));
              spy.mockClear();
              const result = a.pow(new A(base), a.bignumber(exponent)) as InstanceType<typeof A>;
              expect(result.valueOf(), exponent).toBe(expected.valueOf());
              expect(result.toFixed(), exponent).toBe('1');
              expect(result.constructor).toBe(A);
              expect(spy).not.toHaveBeenCalled();
            }
          }
        }
      }
    }
  } finally {
    spy.mockRestore();
  }
});

it('retains the precision error when the exponent order equals the receiving minimum', () => {
  const a = compat.create(compat.all);
  const b = mathjs.create(mathjs.all);
  const settings = { precision: 1050, minE: -2 };
  const A = a.BigNumber.clone(settings);
  const B = Reflect.get(b, 'BigNumber').clone(settings);
  expect(() => a.pow(new A(2), a.bignumber('0.01'))).toThrow('Precision limit exceeded');
  expect(() => b.pow(new B(2), b.bignumber('0.01'))).toThrow('Precision limit exceeded');
});

it('handles a fractional exponent that overflows at the receiving constructor', () => {
  const a = compat.create(compat.all);
  const b = mathjs.create(mathjs.all);
  const spy = vi.spyOn(Decimal.prototype, 'pow');
  try {
    for (const precision of [1, 6, 64, 1050]) {
      for (const rounding of [0, 3, 4, 8] as const) {
        const settings = { precision, maxE: 0, rounding };
        const A = a.BigNumber.clone(settings);
        const B = Reflect.get(b, 'BigNumber').clone(settings);
        for (const base of [
          '0.001',
          '0.5',
          '0.999999999999999999999999999999',
          '1.000000000000000000000000000001',
          '2',
          '7',
        ]) {
          for (const exponent of ['10.5', '-10.5']) {
            const expected = b.pow(new B(base), b.bignumber(exponent));
            spy.mockClear();
            const result = a.pow(new A(base), a.bignumber(exponent)) as InstanceType<typeof A>;
            expect(result.valueOf(), `${base} ^ ${exponent}`).toBe(expected.valueOf());
            expect(result.constructor).toBe(A);
            expect(spy).not.toHaveBeenCalled();
          }
        }
      }
    }
  } finally {
    spy.mockRestore();
  }
});

it('uses exact native fourth roots of one-word decimal fractions', () => {
  const a = compat.create(compat.all);
  const b = mathjs.create(mathjs.all);
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const)
    for (const precision of [1, 2, 4, 8, 64]) {
      const A = a.BigNumber.clone({ precision, rounding });
      const B = Reflect.get(b, 'BigNumber').clone({ precision, rounding });
      for (const [base, root] of [
        ['0.0016', '0.2'],
        ['0.0001', '0.1'],
        ['1.6e-15', '0.0002'],
        ['1e-28', '0.0000001'],
      ] as const) {
        const reference = b.pow(new B(base), new B('0.25')).valueOf();
        const spy = vi.spyOn(Decimal.prototype, 'pow');
        try {
          const result = a.pow(new A(base), new A('0.25')) as InstanceType<typeof A>;
          expect(result.valueOf()).toBe(reference);
          expect(result.toFixed()).toBe(root);
          expect(result.constructor).toBe(A);
          expect(spy).not.toHaveBeenCalled();
        } finally {
          spy.mockRestore();
        }
      }
    }
});
