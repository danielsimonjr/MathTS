import { describe, expect, it } from 'vitest';
import { create as createMathJs, all as mathJsAll } from 'mathjs';
import { create, all } from '../../../src/index.js';

describe('WP4 Slice 1 challenger findings (Refs #2416, Refs #1855)', () => {
  it('F1: high-precision cos/sec near pi and sin/csc near pi/2 match mathjs 15.3.0 Precision limit exceeded', () => {
    const cases: Array<{ pr: number; val: string; fn: 'cos' | 'sec' | 'sin' | 'csc' }> = [
      { pr: 970, val: '3.1415926535897932384626433832795028841971693993751', fn: 'cos' },
      { pr: 975, val: '3.1415926535897932384626433832795028841971693993751', fn: 'sec' },
      { pr: 975, val: '1.57079632679489661923132169163975144209858469968755', fn: 'sin' },
      { pr: 975, val: '1.57079632679489661923132169163975144209858469968755', fn: 'csc' },
    ];

    for (const { pr, val, fn } of cases) {
      const m = createMathJs(mathJsAll, { number: 'BigNumber', precision: pr });
      const c = create(all, { number: 'BigNumber', precision: pr });
      expect(() => m[fn](m.bignumber(val))).toThrow(/Precision limit exceeded/);
      expect(() => c[fn](c.bignumber(val))).toThrow(/Precision limit exceeded/);
    }
  });

  it('F2: tan and cot of 1.57079 at precision 20 match mathjs 15.3.0 across rounding modes 4-8', () => {
    for (const rm of [4, 5, 6, 7, 8]) {
      const m = createMathJs(mathJsAll, { number: 'BigNumber', precision: 20 });
      const c = create(all, { number: 'BigNumber', precision: 20 });
      const mBN: unknown = Reflect.get(m, 'BigNumber');
      if (typeof mBN !== 'function' || !('clone' in mBN) || typeof mBN.clone !== 'function') {
        throw new Error('Expected mathjs BigNumber.clone');
      }
      const BM: unknown = mBN.clone({ precision: 20, rounding: rm });
      if (typeof BM !== 'function') {
        throw new Error('Expected cloned mathjs BigNumber constructor');
      }
      const BC = c.BigNumber.clone({ precision: 20, rounding: rm });
      const val = '1.57079';
      const mArg: unknown = Reflect.construct(BM, [val]);
      const cArg = new BC(val);

      expect(String(Reflect.apply(c.tan, c, [cArg]))).toBe(String(Reflect.apply(m.tan, m, [mArg])));
      expect(String(Reflect.apply(c.cot, c, [cArg]))).toBe(String(Reflect.apply(m.cot, m, [mArg])));
    }
  });
});
