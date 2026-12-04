import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as native from '@danielsimonjr/mathts-functions';
import * as mathjs from 'mathjs';

it.each(['identity', 'ones', 'zeros'] as const)(
  'matches the named and instance %s constructor against MathJS',
  (name) => {
    const instance = compat.create(compat.all);
    const oracle = mathjs[name] as (...args: unknown[]) => unknown;
    const local = instance[name] as (...args: unknown[]) => unknown;
    const named = compat[name] as (...args: unknown[]) => unknown;
    const cases = [[], [0], [false], [[0, 0]], [2, 3], [[2, 3]], [2, 3, 'sparse']];
    function result(invoke: () => unknown) {
      try {
        const value = invoke();
        if (typeof value === 'object' && value !== null && 'isMatrix' in value) {
          const matrix = value as unknown as {
            storage(): string;
            size(): number[];
            toArray(): unknown[];
            toJSON(): unknown;
          };
          return {
            storage: matrix.storage(),
            size: matrix.size(),
            data: matrix.toArray(),
            json: matrix.toJSON(),
          };
        }
        return value;
      } catch (error) {
        if (error instanceof Error) return { name: error.name, message: error.message };
        throw error;
      }
    }
    for (const args of cases) {
      const expected = result(() => oracle(...args));
      expect(result(() => named(...args))).toEqual(expected);
      expect(result(() => local(...args))).toEqual(expected);
    }
    const expected = result(() => oracle(mathjs.fraction(1, 3), 2));
    expect(result(() => named(compat.fraction(1, 3), 2))).toEqual(expected);
    expect(result(() => local(instance.fraction(1, 3), 2))).toEqual(expected);
    for (const format of ['dense', 'sparse']) {
      const value = Reflect.apply(native[name], undefined, [2, 3, format]);
      expect(JSON.parse(JSON.stringify(value))).toHaveProperty('mathts');
    }
  }
);

it.each(['identity', 'ones', 'zeros'] as const)(
  'exposes MathJS signatures for native-backed %s construction',
  (name) => {
    for (const [actual, expected] of [
      [compat, mathjs],
      [compat.create(compat.all), mathjs.create(mathjs.all)],
      [
        compat.create(compat.all, { matrix: 'Array', number: 'BigNumber' }),
        mathjs.create(mathjs.all, { matrix: 'Array', number: 'BigNumber' }),
      ],
    ] as const) {
      const signatures = Reflect.get(actual[name], 'signatures');
      const reference = Reflect.get(expected[name], 'signatures');
      expect(Object.keys(signatures)).toEqual(Object.keys(reference));
      function run(api: typeof actual | typeof expected, key: string) {
        const signature = Reflect.get(api[name], 'signatures')[key];
        const operands: Record<string, () => unknown> = {
          number: () => 2,
          BigNumber: () => Reflect.apply(api.bignumber, undefined, [2]),
          string: () => 'dense',
          Array: () => [2, 3],
          Matrix: () => Reflect.apply(api.matrix, undefined, [[2, 3]]),
          '...number|BigNumber|string': () => [2, 3, 'sparse'],
        };
        const args = key === '' ? [] : key.split(',').map((type) => operands[type]());
        const value = signature(...args);
        return [api.typeOf(value), api.format(value), JSON.parse(JSON.stringify(value))];
      }
      for (const key of Object.keys(reference)) {
        expect(signatures[key].length).toBe(reference[key].length);
        expect(run(actual, key)).toEqual(run(expected, key));
      }
    }
  }
);
