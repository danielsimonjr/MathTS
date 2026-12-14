import { all as oracleAll, create as createOracle, add as oracleAdd, to as oracleTo } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { add, all, create, to } from '../../../src/index.js';

function errorDetails(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      constructor: error.constructor,
      name: error.name,
      message: error.message,
      fields: Object.keys(error),
      data: Reflect.get(error, 'data'),
    };
  }
  throw new Error('Expected unit conversion to throw');
}

describe('matrix error classes (#1848)', () => {
  it('matches the matrix addition error through both public entry points', () => {
    const math = create(all);
    const oracle = createOracle(oracleAll);
    const input = math.matrix([[1, 2]]);
    const expected = oracle.matrix([[1, 2]]);
    expect(errorDetails(() => add(input, 'a'))).toEqual(
      errorDetails(() => Reflect.apply(oracleAdd, undefined, [expected, 'a']))
    );
    expect(errorDetails(() => math.add(input, 'a'))).toEqual(
      errorDetails(() => Reflect.apply(oracle.add, oracle, [expected, 'a']))
    );
  });

  it('matches MathJS through the named and instance matrix entry points', () => {
    const math = create(all);
    const oracle = createOracle(oracleAll);
    const input = math.matrix([math.unit('2 m')]);
    const expected = oracle.evaluate('[2 m]');

    expect(errorDetails(() => to(input, 's'))).toEqual(errorDetails(() => oracleTo(expected, 's')));
    expect(errorDetails(() => math.to(input, 's'))).toEqual(
      errorDetails(() => oracle.to(expected, 's'))
    );
    expect(math.format(to(input, 'cm'))).toBe(oracle.format(oracleTo(expected, 'cm')));
    expect(math.format(math.to(input, 'cm'))).toBe(oracle.format(oracle.to(expected, 'cm')));
  });

  it('matches typed errors and boolean target conversion', () => {
    const math = create(all);
    const oracle = createOracle(oracleAll);
    for (const target of [null, undefined, Symbol('x')]) {
      const expected = errorDetails(() => Reflect.apply(oracle.to, undefined, [null, target]));
      for (const convert of [to, math.to]) {
        expect(errorDetails(() => Reflect.apply(convert, undefined, [null, target]))).toEqual(
          expected
        );
      }
    }
    for (const target of [null, undefined, true, false]) {
      const expected = errorDetails(() =>
        Reflect.apply(oracle.to, undefined, [oracle.unit('1 m'), target])
      );
      for (const convert of [to, math.to]) {
        expect(
          errorDetails(() => Reflect.apply(convert, undefined, [math.unit('1 m'), target]))
        ).toEqual(expected);
      }
    }
  });
});
