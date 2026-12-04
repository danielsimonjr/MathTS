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

it('applies owner bounds and preserves signs when both operands have a single missing word', () => {
  const actual = compat.create(compat.all);
  const reference = mathjs.create(mathjs.all);
  for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
    const settings = { precision: 3, rounding, minE: -2, maxE: 2 };
    const A = actual.BigNumber.clone(settings);
    const B = Reflect.get(reference, 'BigNumber').clone(settings);
    for (const left of ['2e2', '-2e-2', '0', '-0']) {
      for (const right of ['2', '-2', '0', '-0', '2e30', '-2e30', '2e-30', '-2e-30']) {
        const x = new A(left);
        const rx = new B(left);
        const y = actual.bignumber(right) as unknown as InstanceType<typeof A>;
        const ry = reference.bignumber(right);
        for (const v of [x, rx, y, ry]) delete v.d[0];
        for (const op of ['plus', 'minus', 'times', 'div'] as const) {
          const z = x[op](y) as unknown as InstanceType<typeof A>;
          const rz = rx[op](ry);
          expect([z.valueOf(), z.s, z.e, z.d, z.constructor === A]).toEqual([
            rz.valueOf(),
            rz.s,
            rz.e,
            rz.d,
            true,
          ]);
          if (z.d && !(0 in z.d)) {
            expect(z.d).not.toBe(x.d);
            expect(z.d).not.toBe(y.d);
          }
        }
      }
    }
  }
});

it('matches signed products for a leading coefficient hole followed by dense words', () => {
  const compatMath = compat.create(compat.all);
  const referenceMath = mathjs.create(mathjs.all);
  for (const precision of [1, 3, 64]) {
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const settings = { precision, rounding, minE: -60, maxE: 60 };
      const Actual = compatMath.BigNumber.clone(settings);
      const Reference = Reflect.get(referenceMath, 'BigNumber').clone(settings);
      for (const left of ['1234567890123456', '-9.123456789e-50', '8.123456789e50']) {
        const x = new Actual(left);
        const y = new Reference(left);
        delete x.d![0];
        delete y.d[0];
        for (const right of ['2', '-2', '1.23e-58', '-7e58']) {
          const actual = x.times(compatMath.bignumber(right)) as unknown as InstanceType<
            typeof Actual
          >;
          const expected = y.times(referenceMath.bignumber(right));
          expect([
            actual.valueOf(),
            actual.s,
            actual.e,
            actual.d,
            actual.constructor === Actual,
          ]).toEqual([expected.valueOf(), expected.s, expected.e, expected.d, true]);
        }
      }
    }
  }
});

it('matches arithmetic with a missing leading coefficient word and signed zero', () => {
  const compatMath = compat.create(compat.all);
  const referenceMath = mathjs.create(mathjs.all);
  for (const precision of [1, 6, 7, 8, 12, 64]) {
    for (const rounding of [0, 1, 2, 3, 4, 5, 6, 7, 8] as const) {
      const settings = { precision, rounding, minE: -60, maxE: 60 };
      const Actual = compatMath.BigNumber.clone(settings);
      const Reference = Reflect.get(referenceMath, 'BigNumber').clone(settings);
      for (const input of ['1234567890123456', '-9.123456789e-50', '8.123456789e50']) {
        const actual = new Actual(input);
        const expected = new Reference(input);
        delete actual.d![0];
        delete expected.d[0];
        for (const zero of ['0', '-0']) {
          for (const operation of ['plus', 'minus', 'times'] as const) {
            const result = actual[operation](compatMath.bignumber(zero)) as unknown as InstanceType<
              typeof Actual
            >;
            const oracle = expected[operation](referenceMath.bignumber(zero));
            expect(
              [result.valueOf(), result.s, result.e, result.d, result.constructor === Actual],
              [precision, rounding, input, zero, operation].join(' ')
            ).toEqual([oracle.valueOf(), oracle.s, oracle.e, oracle.d, true]);
          }
        }
      }
    }
  }
});
