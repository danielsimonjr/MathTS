import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('copies a missing leading word when the requested precision covers its intact tail', () => {
  for (const surface of [compat, compat.create(compat.all)]) {
    const reference = mathjs.create(mathjs.all);
    const A = surface.BigNumber.clone({ precision: 64, toExpPos: 4 });
    const B = Reflect.get(reference, 'BigNumber').clone({ precision: 64, toExpPos: 4 });
    for (const input of [
      '12345678',
      '-12345678',
      '1.000000000000001e-50',
      '-1.000000000000001e50',
    ]) {
      const x = new A(input),
        y = new B(input);
      const first = x.d![0];
      delete x.d![0];
      delete y.d[0];
      const boundary = 1 + 7 * (x.d!.length - 1);
      for (const precision of [undefined, boundary, boundary + 1]) {
        for (const mode of [0, 3, 6, 8]) {
          const z = x.toSD(precision, mode) as unknown as typeof x;
          const rz = y.toSD(precision, mode);
          expect([z.constructor === A, z.d, z.e, z.s, z.valueOf(), z.toJSON()]).toEqual([
            true,
            rz.d,
            rz.e,
            rz.s,
            rz.valueOf(),
            rz.toJSON(),
          ]);
          expect(z.d).not.toBe(x.d);
          z.d![0] = first;
          rz.d[0] = first;
          expect(z.valueOf()).toBe(rz.valueOf());
          expect(0 in x.d!).toBe(false);
        }
      }
    }
  }
});

it('applies receiver bounds when copying a previously constructed malformed value', () => {
  const A = compat.BigNumber.clone({});
  const B = Reflect.get(mathjs, 'BigNumber').clone({});
  const pairs = ['1.23456789e40', '-1.23456789e-40'].map((s) => [new A(s), new B(s)]);
  A.set({ minE: -2, maxE: 2 });
  B.set({ minE: -2, maxE: 2 });
  for (const [x, y] of pairs) {
    delete x.d[0];
    delete y.d[0];
    expect(x.toSD().valueOf()).toBe(y.toSD().valueOf());
    expect(() => x.toSD(64, -1)).toThrow('[DecimalError]');
  }
});
