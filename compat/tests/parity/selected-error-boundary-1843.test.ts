import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

function errorShape(operation: () => unknown): unknown {
  try {
    operation();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.name, error.message, { ...error }];
  }
  throw new Error('Expected a syntax error');
}

it('projects errors from selected unit factories and keeps their function identity stable', () => {
  const actual = shim.create({
    unit: shim.unitDependencies,
    createUnit: shim.createUnitDependencies,
  });
  const reference = oracle.create({
    unit: oracle.unitDependencies,
    createUnit: oracle.createUnitDependencies,
  });
  expect(Object.getOwnPropertyDescriptor(actual, 'unit')?.get).toBeTypeOf('function');
  expect(actual.unit).toBe(actual.unit);
  expect(actual.createUnit).toBe(actual.createUnit);
  expect(errorShape(() => actual.unit('5 cm +'))).toEqual(
    errorShape(() => reference.unit('5 cm +'))
  );
  expect(errorShape(() => actual.createUnit('invalidExampleUnit', '2 cm +'))).toEqual(
    errorShape(() => reference.createUnit('invalidExampleUnit', '2 cm +'))
  );
  expect(actual.unit('5 cm')).toBeInstanceOf(actual.Unit);
});
