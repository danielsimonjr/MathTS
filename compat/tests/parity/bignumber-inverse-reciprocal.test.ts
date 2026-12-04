import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it, vi } from 'vitest';

const functions = ['acot', 'asec', 'acsc', 'acoth', 'asech', 'acsch'] as const;

it('divides in the receiving instance before applying inverse trig', () => {
  const actual = compat.create(compat.all, { precision: 4 });
  const reference = mathjs.create(mathjs.all, { precision: 4 });
  const A = actual.BigNumber,
    B = Reflect.get(reference, 'BigNumber');
  const foreign = { precision: 11, rounding: 2 as const, minE: -20, maxE: 20 };
  const X = A.clone(foreign),
    Y = B.clone(foreign);
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    const bounds = { rounding, minE: -2, maxE: 2 };
    A.set(bounds);
    B.set(bounds);
    for (const text of ['-.001', '-0', '-Infinity']) {
      for (const name of functions) {
        const expected = reference[name](new Y(text)).valueOf();
        const spy = vi.spyOn(NativeBigNumber.prototype, 'divide');
        try {
          const result = actual[name](new X(text)) as InstanceType<typeof A>;
          expect(result.valueOf()).toBe(expected);
          expect(result.constructor).toBe(A);
          expect(spy).toHaveBeenCalled();
        } finally {
          spy.mockRestore();
        }
      }
    }
  }
});

it('keeps Decimal division when native bounds or the scaled numerator cannot fit the fast path', () => {
  const saved = NativeBigNumber.config();
  const actual = compat.create(compat.all);
  const reference = mathjs.create(mathjs.all);
  for (const [precision, narrow, input] of [
    [4, true, '2.5'],
    [2048, false, '1'],
  ] as const) {
    actual.config({ precision });
    reference.config({ precision });
    const x = actual.bignumber(input);
    const expected = reference.asec(reference.bignumber(input)).valueOf();
    const spy = vi.spyOn(NativeBigNumber.prototype, 'divide');
    try {
      if (narrow) NativeBigNumber.config({ minExponent: -1, maxExponent: 1 });
      const result = actual.asec(x) as InstanceType<typeof actual.BigNumber>;
      expect(result.valueOf()).toBe(expected);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      NativeBigNumber.config(saved);
      spy.mockRestore();
    }
  }
});

it('keeps the ordinary Decimal formula for finite arguments inside a tight range', () => {
  const a = compat.create(compat.all, { precision: 17 });
  a.BigNumber.set({ minE: -2, maxE: 2, rounding: 0 });
  const b = mathjs.create(mathjs.all, { precision: 17 });
  Reflect.get(b, 'BigNumber').set({ rounding: 0 });
  // Restricting the acos iteration itself to [-2, 2] prevents convergence.
  const spy = vi.spyOn(NativeBigNumber.prototype, 'divide');
  try {
    const actual = a.asec(a.bignumber('2.5')) as InstanceType<typeof a.BigNumber>;
    expect(actual.valueOf()).toBe(b.asec(b.bignumber('2.5')).valueOf());
    expect(spy).not.toHaveBeenCalled();
  } finally {
    spy.mockRestore();
  }
});

it('uses native division to round an ordinary finite reciprocal before inverse trig', () => {
  const actual = compat.create(compat.all, { precision: 4 });
  const reference = mathjs.create(mathjs.all, { precision: 4 });
  actual.BigNumber.set({ rounding: 2 });
  Reflect.get(reference, 'BigNumber').set({ rounding: 2 });
  const text = '.999999999999999999999999999999';
  const expected = reference.acsch(reference.bignumber(text)).valueOf();
  const spy = vi.spyOn(NativeBigNumber.prototype, 'divide');
  try {
    const result = actual.acsch(actual.bignumber(text)) as InstanceType<typeof actual.BigNumber>;
    expect(result.valueOf()).toBe(expected);
    expect(spy).toHaveBeenCalled();
  } finally {
    spy.mockRestore();
  }
});
