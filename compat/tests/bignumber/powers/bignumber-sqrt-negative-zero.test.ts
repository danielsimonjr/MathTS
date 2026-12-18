import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it.each([false, true])('keeps the BigNumber sqrt boundary at predictable=%s', (predictable) => {
  function snapshot(api: object) {
    const create = Reflect.get(api, 'create');
    const full = create(Reflect.get(api, 'all'), { predictable });
    const selected = create(Reflect.get(api, 'sqrtDependencies'), { predictable });
    const direct = Reflect.get(
      api,
      'createSqrt'
    )({
      typed: full.typed,
      Complex: full.Complex,
      config: { predictable },
    });
    const calls = [full.sqrt, selected.sqrt, direct];
    if (!predictable) calls.push(Reflect.get(api, 'sqrt'));
    return calls.map((sqrt) =>
      ['-0', '-1e-400', '-2e-324', '-3e-324', '-4', '-1e400', '0', '4'].map((text) => {
        const x = new full.BigNumber(text);
        const value = sqrt(x);
        if (!predictable && ['-0', '-1e-400', '-2e-324'].includes(text)) {
          expect(Object.is(value, -0)).toBe(true);
        }
        if (typeof value === 'number') return [typeof value, Object.is(value, -0)];
        if (value.isComplex) return ['Complex', value.re, value.im];
        return ['BigNumber', value.constructor === x.constructor, value.valueOf()];
      })
    );
  }
  expect(snapshot(compat)).toEqual(snapshot(mathjs));
});
