import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

function errorDetails(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    return {
      message: error.message,
      data: Reflect.get(error, 'data'),
    };
  }
  throw new Error('Expected bigint to throw');
}

describe('bigint dispatch against MathJS 15.3.0', () => {
  it.each(['named', 'instance', 'selected'] as const)('matches the %s API', (surface) => {
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all);
    const math = compat.create(compat.all);
    const actual =
      surface === 'named'
        ? compat.bigint
        : surface === 'instance'
          ? math.bigint
          : compat.create({ createTyped: compat.createTyped, createBigint: compat.createBigint })
              .bigint;
    const call = (args: unknown[]) => Reflect.apply(actual, undefined, args);
    const reference = (args: unknown[]) => Reflect.apply(expected.bigint, undefined, args);

    expect(call([])).toBe(reference([]));
    expect(call([[1.5, -1.5, '7', null]])).toEqual(reference([[1.5, -1.5, '7', null]]));
    expect(call([math.fraction(5, 2)])).toBe(reference([expected.fraction(5, 2)]));
    expect(errorDetails(() => call([1, 2]))).toEqual(errorDetails(() => reference([1, 2])));
    expect(errorDetails(() => call([math.unit('3 m'), 2]))).toEqual(
      errorDetails(() => reference([expected.unit('3 m'), 2]))
    );
    expect(errorDetails(() => call([math.complex(1, 2), 2]))).toEqual(
      errorDetails(() => reference([expected.complex(1, 2), 2]))
    );
    expect(errorDetails(() => call([[math.complex(1, 2)]]))).toEqual(
      errorDetails(() => reference([[expected.complex(1, 2)]]))
    );
  });
});
