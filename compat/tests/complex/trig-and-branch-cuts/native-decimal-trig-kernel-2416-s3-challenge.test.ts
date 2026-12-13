import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, create } from '../../../src/index.js';

describe('WP4 slice 3 challenge: BigNumber inverse trig parity (#2416)', () => {
  it('F1: asinh(tiny negative x) matches pinned mathjs 15.3.0 under directed rounding modes', () => {
    const cases: ReadonlyArray<readonly [string, number, number]> = [
      ['-1e-10', 1, 0],
      ['-1e-10', 1, 1],
      ['-1e-10', 1, 2],
      ['-1e-10', 1, 3],
      ['-1e-10', 5, 0],
      ['-1e-10', 5, 1],
      ['-1e-10', 5, 2],
      ['-1e-10', 5, 3],
      ['-1e-20', 1, 0],
      ['-1e-20', 1, 1],
      ['-1e-50', 5, 0],
      ['-1e-50', 5, 1],
    ];

    for (const [x, precision, rounding] of cases) {
      const c = create(all, { precision });
      const m = mathjs.create(mathjs.all, { precision });
      c.BigNumber.config({ rounding });
      const mBigNumber: unknown = Reflect.get(m, 'BigNumber');
      if (
        typeof mBigNumber === 'function' &&
        'config' in mBigNumber &&
        typeof mBigNumber.config === 'function'
      ) {
        mBigNumber.config({ rounding });
      } else {
        throw new Error('Expected mathjs instance to expose BigNumber.config');
      }
      expect(
        String(c.asinh(c.bignumber(x))),
        `asinh(${x}) @ precision=${precision}, rounding=${rounding}`
      ).toBe(String(m.asinh(m.bignumber(x))));
    }
  });
});
