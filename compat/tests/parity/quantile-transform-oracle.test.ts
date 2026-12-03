import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../src/index.js';

function outcome(
  api: { evaluate: (expression: string) => unknown; format: (value: never) => string },
  expression: string
) {
  try {
    return Reflect.apply(api.format, api, [api.evaluate(expression)]);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { name: error.name, message: error.message };
  }
}

describe('MathJS expression quantile dimensions (#1852)', () => {
  it.each(['number', 'BigNumber', 'Fraction', 'bigint'] as const)(
    'matches the %s configuration',
    (number) => {
      const actual = compat.create(compat.all, { number });
      const expected = oracle.create(oracle.all, { number });
      const matrix = '[[1,2],[3,4]]';
      for (const expression of [
        `quantileSeq(${matrix}, 0.25, 2)`,
        `quantileSeq(${matrix}, 0.25, false, 2)`,
        `quantileSeq(${matrix}, [0.25, 0.5], 1)`,
      ]) {
        expect(outcome(actual, expression)).toEqual(outcome(expected, expression));
      }
      const actualTransform = Reflect.get(actual.expression.transform, 'quantileSeq') as {
        signatures: object;
      };
      const expectedTransform = Reflect.get(expected.expression.transform, 'quantileSeq');
      expect(Object.keys(actualTransform.signatures)).toEqual(
        Object.keys(expectedTransform.signatures)
      );
    }
  );
});
