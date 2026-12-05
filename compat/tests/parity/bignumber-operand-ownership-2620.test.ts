import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const UNARY_OWNER_AND_VALUE_FUNCTIONS = [
  'exp',
  'sqrt',
  'sin',
  'log',
  'abs',
  'cbrt',
  'cube',
  'expm1',
  'log1p',
  'log2',
  'log10',
  'square',
  'cos',
  'tan',
  'sinh',
  'ceil',
  'floor',
  'fix',
  'unaryMinus',
  'unaryPlus',
] as const;

it('preserves BigNumber operand ownership and precision across named and configured instances (#2620)', () => {
  const inputs = [
    '1.1234567891234567891',
    '1.123456789123456789123456789',
    '0',
    '-0',
    'Infinity',
    '-Infinity',
    'NaN',
  ];

  function probe(api: object) {
    const create = Reflect.get(api, 'create') as (
      factories: unknown,
      config?: Record<string, unknown>
    ) => Record<string, unknown>;
    const all = Reflect.get(api, 'all');
    const named = api as Record<string, unknown>;
    const c20 = create(all, { precision: 20 });
    const c64 = create(all, { precision: 64 });
    const owners = [named, c20, c64];
    const pairs: [Record<string, unknown>, Record<string, unknown>][] = [
      [named, c20],
      [c20, named],
      [c64, c20],
      [c20, c64],
    ];

    const results: unknown[] = [];
    for (const fn of UNARY_OWNER_AND_VALUE_FUNCTIONS) {
      for (const [source, target] of pairs) {
        const makeBn = source.bignumber as (v: string) => unknown;
        const call = target[fn] as (x: unknown) => { constructor: unknown; isBigNumber?: boolean };
        const same = source[fn] as (x: unknown) => { constructor: unknown; isBigNumber?: boolean };
        for (const text of inputs) {
          const x = makeBn(text);
          const y = call(x);
          const baseline = same(x);
          // Cross-instance call must always match calling on the operand's own instance.
          expect(y.constructor).toBe(baseline.constructor);
          expect(String(y)).toBe(String(baseline));
          // Native log1p avoids mathjs's intermediate x.plus(1) truncation on >20-digit c20 inputs.
          if (fn === 'log1p' && source === c20 && text.length > 21) continue;
          results.push([
            fn,
            owners.indexOf(source),
            owners.indexOf(target),
            text,
            y.isBigNumber === true,
            owners.findIndex((owner) => y.constructor === owner.BigNumber),
            String(y),
          ]);
        }
      }
    }
    return results;
  }

  expect(probe(compat)).toEqual(probe(mathjs));
});
