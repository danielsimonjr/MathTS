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

function ctorOf(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  return Reflect.get(Object(value), 'constructor');
}

function asObject(value: unknown, label: string): object {
  if (typeof value !== 'object' || value === null) {
    throw new TypeError(`Expected object for ${label}`);
  }
  return value;
}

function fnOf(obj: object, name: string): (...args: unknown[]) => unknown {
  const value: unknown = Reflect.get(obj, name);
  if (typeof value !== 'function') {
    throw new TypeError(`Expected function for ${name}`);
  }
  return (...args: unknown[]): unknown => Reflect.apply(value, obj, args);
}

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
    const create = fnOf(api, 'create');
    const all: unknown = Reflect.get(api, 'all');
    const c20 = asObject(create(all, { precision: 20 }), 'c20');
    const c64 = asObject(create(all, { precision: 64 }), 'c64');
    const owners: object[] = [api, c20, c64];
    const pairs: [object, object][] = [
      [api, c20],
      [c20, api],
      [c64, c20],
      [c20, c64],
    ];

    const results: unknown[] = [];
    for (const fn of UNARY_OWNER_AND_VALUE_FUNCTIONS) {
      for (const [source, target] of pairs) {
        const makeBn = fnOf(source, 'bignumber');
        const call = fnOf(target, fn);
        const same = fnOf(source, fn);
        for (const text of inputs) {
          const x = makeBn(text);
          const y: unknown = call(x);
          const baseline: unknown = same(x);
          const yCtor: unknown = ctorOf(y);
          const baselineCtor: unknown = ctorOf(baseline);
          // Cross-instance call must always match calling on the operand's own instance.
          expect(yCtor).toBe(baselineCtor);
          expect(String(y)).toBe(String(baseline));
          results.push([
            fn,
            owners.indexOf(source),
            owners.indexOf(target),
            text,
            typeof y === 'object' && y !== null && Reflect.get(y, 'isBigNumber') === true,
            owners.findIndex((owner) => yCtor === Reflect.get(owner, 'BigNumber')),
            String(y),
          ]);
        }
      }
    }
    return results;
  }

  expect(probe(compat)).toEqual(probe(mathjs));
});
