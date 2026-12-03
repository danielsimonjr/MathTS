import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches BigNumber instance multiplication and division signs and aliases', () => {
  const a = compat.create(compat.all);
  const b = oracle.create(oracle.all);
  const values = ['-0', '0', '-2', '2', 'NaN', '-Infinity', 'Infinity'];
  for (const left of values) {
    const x = a.bignumber(left);
    const y = b.bignumber(left);
    for (const right of values) {
      for (const method of ['mul', 'times', 'div', 'dividedBy'] as const) {
        const actual = Reflect.apply(Reflect.get(x, method), x, [right]) as typeof x;
        const expected = Reflect.apply(Reflect.get(y, method), y, [right]) as typeof y;
        expect(actual.valueOf(), `${left}.${method}(${right})`).toBe(expected.valueOf());
        expect(actual.constructor).toBe(x.constructor);
      }
    }
  }
});
