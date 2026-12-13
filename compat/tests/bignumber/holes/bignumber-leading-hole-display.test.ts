import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS display and JSON after deleting and restoring a leading word', () => {
  const a = compat.create(compat.all, { precision: 9 });
  const b = mathjs.create(mathjs.all, { precision: 9 });
  const settings = { toExpPos: 2, toExpNeg: -2 };
  const A = a.BigNumber.clone(settings);
  const B = Reflect.get(b, 'BigNumber').clone(settings);
  for (const input of [
    '2',
    '-2',
    '0',
    '-0',
    '1234567890123456',
    '-1234567890123456',
    '1.2300456e-14',
    '-1.234567890123456e34',
    '0.0012',
  ]) {
    for (const [x, y] of [
      [compat.bignumber(input), mathjs.bignumber(input)],
      [a.bignumber(input), b.bignumber(input)],
      [new A(input), new B(input)],
    ]) {
      const xd = x.d!;
      const yd = y.d!;
      const original = xd[0];
      delete xd[0];
      delete yd[0];
      const display = (v: typeof x) => [v.toString(), v.valueOf(), v.toJSON(), JSON.stringify(v)];
      expect(display(x)).toEqual(display(y));
      xd[0] = yd[0] = original;
      expect(display(x)).toEqual(display(y));
    }
  }
});
