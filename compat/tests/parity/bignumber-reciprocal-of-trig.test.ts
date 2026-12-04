import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import Decimal from 'decimal.js';
import { expect, it, vi } from 'vitest';

const methods = [
  ['cot', 'tan'],
  ['sec', 'cos'],
  ['csc', 'sin'],
  ['coth', 'tanh'],
  ['sech', 'cosh'],
  ['csch', 'sinh'],
] as const;

it('evaluates trig at the operand precision before dividing at the receiving precision', () => {
  const actual = compat.create(compat.all, { precision: 7 });
  const reference = mathjs.create(mathjs.all, { precision: 7 });
  const A = actual.BigNumber,
    B = Reflect.get(reference, 'BigNumber');
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    A.set({ rounding });
    B.set({ rounding });
    const settings = { precision: 2, rounding: ((rounding + 1) % 9) as Decimal.Rounding };
    const X = A.clone(settings),
      Y = B.clone(settings);
    for (const [name, method] of methods) {
      const x = new X('-.75');
      const expected = reference[name](new Y('-.75')).valueOf();
      const trig = vi.spyOn(Decimal.prototype, method);
      const divide = vi.spyOn(NativeBigNumber.prototype, 'divide');
      try {
        const result = actual[name](x) as InstanceType<typeof A>;
        expect(result.constructor).toBe(A);
        expect(result.valueOf()).toBe(expected);
        // tan(-0.75) rounds toward zero to -0.93. ROUND_UP at seven digits
        // takes its exact reciprocal, -100/93, to -1.075269.
        if (name === 'cot' && rounding === 0) expect(result.valueOf()).toBe('-1.075269');
        expect(trig).toHaveBeenCalled();
        expect(divide).toHaveBeenCalled();
        expect(trig.mock.invocationCallOrder[0]).toBeLessThan(divide.mock.invocationCallOrder[0]);
      } finally {
        divide.mockRestore();
        trig.mockRestore();
      }
    }
  }
});

it('keeps Decimal division for custom bounds on either owner and for an oversized native scale', () => {
  for (const [operandMin, instanceMax, precision] of [
    [-2, 9e15, 7],
    [-9e15, 2, 7],
    [-9e15, 9e15, 2048],
  ] as const) {
    const a = compat.create(compat.all, { precision });
    const b = mathjs.create(mathjs.all, { precision });
    a.BigNumber.set({ maxE: instanceMax });
    Reflect.get(b, 'BigNumber').set({ maxE: instanceMax });
    const X = a.BigNumber.clone({ precision: 4, minE: operandMin });
    const Y = Reflect.get(b, 'BigNumber').clone({ precision: 4, minE: operandMin });
    const text = precision === 2048 ? '-0' : '.75';
    const expected = b.csc(new Y(text)).valueOf();
    const spy = vi.spyOn(NativeBigNumber.prototype, 'divide');
    try {
      expect((a.csc(new X(text)) as InstanceType<typeof X>).valueOf()).toBe(expected);
      expect(spy).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  }
});
