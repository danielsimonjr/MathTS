import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import {
  all,
  compile,
  config,
  create,
  equal,
  evaluate,
  evaluateWithOptions,
  larger,
  parser,
} from '../../../src/index.js';

const updates = [
  'config({relTol: 10, absTol: 10})',
  'config({number: "BigNumber", precision: 100000})',
  'config({matrix: "Array"})',
  'config({randomSeed: "fixed"})',
];

function errorMessage(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    return (error as Error).message;
  }
  throw new Error('Expected the update to be refused');
}

describe('named default instance config inside expressions', () => {
  it.each(updates)('refuses %s with the MathJS message', (expr) => {
    const expected = errorMessage(() => oracle.evaluate(expr));
    expect(errorMessage(() => evaluate(expr))).toBe(expected);
    expect(errorMessage(() => compile(expr).evaluate())).toBe(expected);
    expect(errorMessage(() => parser().evaluate(expr))).toBe(expected);
    expect(errorMessage(() => evaluateWithOptions(expr, {}, { unsafe: true }))).toBe(expected);
  });

  it('leaves the settings of later callers unchanged', () => {
    for (const expr of updates) {
      expect(() => evaluate(expr)).toThrow();
    }
    expect(config()).toEqual(Reflect.get(oracle, 'config')());
    expect(equal(1, 5)).toBe(false);
    expect(larger(5, 1)).toBe(true);
    expect(evaluate('equal(1, 5)')).toBe(false);
    expect(evaluate('0.1 + 0.2')).toBe(0.30000000000000004);
    expect(Array.isArray(evaluate('[1, 2]'))).toBe(false);
  });

  it('reads the frozen defaults, as MathJS does', () => {
    expect(evaluate('config()')).toEqual(oracle.evaluate('config()'));
    expect(evaluate('config().relTol')).toBe(oracle.evaluate('config().relTol'));
    expect(Object.isFrozen(evaluate('config()'))).toBe(true);
    const expected = errorMessage(() => oracle.evaluate('c = config(); c.relTol = 10', {}));
    expect(errorMessage(() => evaluate('c = config(); c.relTol = 10', {}))).toBe(expected);
    expect(config().relTol).toBe(Reflect.get(oracle, 'config')().relTol);
  });

  it('keeps the config of a created instance writable from an expression', () => {
    const math = create(all);
    const reference = oracle.create(oracle.all);
    expect(math.evaluate('config({relTol: 0.1, absTol: 0.1}).relTol')).toBe(
      reference.evaluate('config({relTol: 0.1, absTol: 0.1}).relTol')
    );
    expect(math.equal(1, 1.05)).toBe(reference.equal(1, 1.05));
    expect(equal(1, 1.05)).toBe(false);
  });
});
