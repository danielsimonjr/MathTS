import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, create } from '../../../src/index.js';

function configureBigNumberRounding(instance: object, rounding: number): void {
  const ctor: unknown = Reflect.get(instance, 'BigNumber');
  if (typeof ctor === 'function') {
    const config: unknown = Reflect.get(ctor, 'config');
    if (typeof config === 'function') {
      Reflect.apply(config, ctor, [{ rounding }]);
    }
  }
}

describe('WP4 slice 2 challenge: BigNumber hyperbolic trig parity (#2416)', () => {
  it('F1: tanh(tiny x) matches pinned mathjs 15.3.0 under toward-zero rounding modes', () => {
    const cases: ReadonlyArray<readonly [string, number, number]> = [
      ['1e-50', 20, 1],
      ['-1e-50', 20, 1],
      ['1e-50', 20, 3],
      ['-1e-50', 20, 2],
      ['1e-50', 1, 1],
      ['1e-5', 1, 1],
      ['1e-100', 64, 1],
      ['1e-500', 64, 3],
      ['-1e-500', 64, 2],
    ];

    for (const [x, precision, rounding] of cases) {
      const compat = create(all, { precision });
      const ref = mathjs.create(mathjs.all, { precision });
      compat.BigNumber.config({ rounding });
      configureBigNumberRounding(ref, rounding);

      expect(
        String(compat.tanh(compat.bignumber(x))),
        `tanh(${x}) @ precision=${precision}, rounding=${rounding}`
      ).toBe(String(ref.tanh(ref.bignumber(x))));
    }
  });
});
