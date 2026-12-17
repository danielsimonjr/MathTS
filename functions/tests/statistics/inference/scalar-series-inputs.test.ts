import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';
for (const [name, args] of [
  ['noncentralFCDF', [1, 3, 10, 4]],
  ['polylog', [2, 0.5]],
] as const) {
  it(name + ' rejects collections in every scalar position before coercion', () => {
    for (const input of [
      [3],
      [1, 2],
      new Float64Array([3]),
      m.matrix([3]),
      {
        valueOf() {
          throw new Error('unexpected numeric coercion');
        },
      },
    ]) {
      for (let i = 0; i < args.length; i++) {
        const values: unknown[] = [...args];
        values[i] = input;
        expect(() => Reflect.apply(m[name], undefined, values)).toThrow(
          new TypeError(name + ': expected numeric scalars')
        );
      }
    }
  });
}
it('preserves the ordinary scalar distribution and dilogarithm values', () => {
  expect(m.noncentralFCDF(1, 3, 10, 4)).toBeCloseTo(0.2070405321714428, 13);
  expect(m.polylog(2, 0.5)).toBeCloseTo(Math.PI ** 2 / 12 - Math.log(2) ** 2 / 2, 14);
});
