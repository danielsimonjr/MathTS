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

it('rounds both binary BigNumber logarithms at their operand precision before division', () => {
  function probe(api: object, predictable: boolean) {
    const create = Reflect.get(api, 'create');
    const owners = [20, 64].map((precision) =>
      create(Reflect.get(api, 'all'), { precision, predictable })
    );
    const values = [
      ['1.123456789123456789123456789', '2.987654321987654321987654321'],
      ...['-2', '-0', '0', '1', 'Infinity', '-Infinity', 'NaN'].flatMap((text) => [
        [text, '2'],
        ['2', text],
      ]),
    ];
    const results = [];
    for (const numerator of owners) {
      for (const denominator of owners) {
        for (const receiver of owners) {
          for (const [value, base] of values) {
            const result = receiver.log(numerator.bignumber(value), denominator.bignumber(base));
            results.push([
              receiver.typeOf(result),
              String(result),
              result.isBigNumber ? result.valueOf() : null,
              owners.findIndex((owner) => result.constructor === owner.BigNumber),
            ]);
          }
        }
      }
    }
    return results;
  }
  for (const predictable of [false, true]) {
    expect(probe(compat, predictable)).toEqual(probe(mathjs, predictable));
  }
});
