import { expect, it } from 'vitest';
import * as m from '../../dist/index.js';
const cases = [
  ['factorial', [30n]],
  ['stirlingS2', [30n, 4n]],
  ['bellNumbers', [60n]],
  ['catalan', [40n]],
  ['composition', [60n, 30n]],
  ['invmod', [7n, 11n]],
  ['isPrime', [1009n]],
] as const;
for (const [name, args] of cases) {
  it(name + ' uses the public exact implementation in expressions', () => {
    const expr = name + '(' + args.map(String).join(',') + ')';
    const expected = Reflect.apply(m[name], undefined, args);
    expect(typeof expected).toBe(name === 'isPrime' ? 'boolean' : 'bigint');
    m.runWithConfig({ number: 'bigint' }, () => expect(m.evaluate(expr)).toEqual(expected));
  });
}
