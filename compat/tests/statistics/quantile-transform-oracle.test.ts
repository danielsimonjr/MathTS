import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../src/index.js';
import { runtimeFunction } from '../helpers/runtime-surface.js';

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

it('matches direct quantile transform signatures and supplied dimension mapping', () => {
  type Transform = ((...args: unknown[]) => unknown) & { signatures: Record<string, unknown> };
  type Factory = ((scope: object) => Transform) & { dependencies: string[] };
  const mathjs = oracle;
  const actualScope = compat.create(compat.all);
  const expectedScope = oracle.create(oracle.all);
  const actualDimensions: unknown[] = [];
  const expectedDimensions: unknown[] = [];
  const make = (factory: Factory, instance: object, dimensions: unknown[]) =>
    factory({
      ...Object.fromEntries(factory.dependencies.map((key) => [key, Reflect.get(instance, key)])),
      mapSlices: (...args: unknown[]) => {
        dimensions.push(args[1]);
        return Reflect.apply(Reflect.get(instance, 'mapSlices'), instance, args);
      },
    });
  const actual = make(
    runtimeFunction<Factory>(compat.createQuantileSeqTransform),
    actualScope,
    actualDimensions
  );
  const expected = make(
    runtimeFunction<Factory>(Reflect.get(mathjs, 'createQuantileSeqTransform')),
    expectedScope,
    expectedDimensions
  );
  const values = [
    [1, 2],
    [3, 4],
  ];

  expect(compat.createQuantileSeqTransform).toBe(compat.all.createQuantileSeqTransform);
  expect(Object.keys(actual.signatures)).toEqual(Object.keys(expected.signatures));
  expect(Object.keys(actual.signatures)).toHaveLength(32);
  for (const inputs of [
    [values, 0.25],
    [values, [0.25, 0.5], 2],
    [values, 0.25, false, 1],
  ]) {
    expect(actual(...inputs)).toEqual(expected(...inputs));
  }
  expect(actualDimensions).toEqual(expectedDimensions);
  expect(expectedDimensions).toEqual([1, 0]);
});
