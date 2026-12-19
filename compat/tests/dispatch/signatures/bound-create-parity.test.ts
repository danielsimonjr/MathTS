import { callable } from '../../parity/runtime.js';
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import { all, create, factory } from '../../../src/index.js';

describe('compat create factory inputs and instance options', () => {
  it('creates sibling instances with fresh defaults and an independent configuration', () => {
    const actual = create(all, { number: 'BigNumber', precision: 21 });
    const original = oracle.create(oracle.all, { number: 'BigNumber', precision: 21 });
    const createOriginal = callable(original.create) as (options?: { matrix: 'Array' }) => {
      config(): { precision?: number; number?: string };
      evaluate(expression: string): unknown;
    };
    expect(actual.create().config().precision).toBe(createOriginal().config().precision);
    expect(actual.create().config().number).toBe(createOriginal().config().number);
    const child = actual.create({ matrix: 'Array' });
    expect(child.evaluate('[1, 2]')).toEqual(
      createOriginal({ matrix: 'Array' }).evaluate('[1, 2]')
    );
    expect(actual.config().number).toBe('BigNumber');
  });

  it('takes its first argument as the config and ignores a second one, as mathjs (#1853)', () => {
    const actual = create(all);
    const expected = oracle.create(oracle.all);
    const answer = () => 42;
    const sibling = actual.create({ answer }, { number: 'Fraction' });
    const original = (
      callable(expected.create) as (...args: unknown[]) => Record<string, unknown> & {
        config(): { number?: string };
      }
    )({ answer }, { number: 'Fraction' });
    expect(Reflect.get(sibling, 'answer')).toBe(Reflect.get(original, 'answer'));
    expect(sibling.config().number).toBe(original.config().number);
    expect(() => oracle.create({ answer } as never)).toThrow(
      new TypeError('Factory, Object, or Array expected')
    );
    expect(() => create({ answer })).toThrow(new TypeError('Factory, Object, or Array expected'));
  });

  it('accepts arrays of MathJS-style factories', () => {
    const answer = factory('answer', [], () => 42);
    const selected = create([answer]);
    expect(Reflect.get(selected, 'answer')).toBe(42);
    expect(Reflect.get(selected, 'sin')).toBeUndefined();
  });
});
