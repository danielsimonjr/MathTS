import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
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
          };
          return { storage: matrix.storage(), size: matrix.size(), data: matrix.toArray() };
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
  }
);
