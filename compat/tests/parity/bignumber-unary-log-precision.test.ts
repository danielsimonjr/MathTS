import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('computes unary BigNumber logarithms at the precision of the operand', () => {
  const values = ['1.123456789123456789123456789', '-2', '-0', '0', 'Infinity', '-Infinity', 'NaN'];
  function probe(api: object, predictable: boolean) {
    const create = Reflect.get(api, 'create');
    const instance = (precision: number) =>
      create(Reflect.get(api, 'all'), { precision, predictable });
    const low = instance(20);
    const high = instance(64);
    const results = [];
    for (const [source, target] of [
      [api, low],
      [low, high],
      [high, low],
    ]) {
      for (const text of values) {
        const x = source.bignumber(text);
        const y = target.log(x);
        const direct = target.log.signatures.BigNumber(x);
        results.push([target.typeOf(y), String(y), String(direct)]);
      }
      results.push(String(target.log(target.bignumber(8), target.bignumber(2))));
    }
    return results;
  }
  for (const predictable of [false, true]) {
    expect(probe(compat, predictable)).toEqual(probe(mathjs, predictable));
  }
});
