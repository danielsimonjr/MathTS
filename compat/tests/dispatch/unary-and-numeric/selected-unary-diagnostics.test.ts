import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as shim from '@danielsimonjr/mathts-compat';

function errorShape(fn: unknown, args: unknown[]): unknown {
  try {
    Reflect.apply(fn as (...operands: unknown[]) => unknown, undefined, args);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.name, error.message, { ...error }];
  }
  throw new Error('Expected a typed error');
}

it('matches MathJS diagnostics in selected size, sqrt, and unaryMinus factories', () => {
  const candidate = shim.create({
    sizeDependencies: shim.sizeDependencies,
    sqrtDependencies: shim.sqrtDependencies,
    unaryMinusDependencies: shim.unaryMinusDependencies,
  });
  const reference = oracle.create({
    sizeDependencies: oracle.sizeDependencies,
    sqrtDependencies: oracle.sqrtDependencies,
    unaryMinusDependencies: oracle.unaryMinusDependencies,
  });

  for (const args of [[], [null, null], [1, 2]]) {
    expect(errorShape(candidate.size, args)).toEqual(errorShape(reference.size, args));
  }
  expect(candidate.size([[1, 2]])).toEqual(reference.size([[1, 2]]));
  for (const name of ['sqrt', 'unaryMinus'] as const) {
    for (const args of [[], [null], [undefined], [{}], [null, null]]) {
      expect(errorShape(candidate[name], args)).toEqual(errorShape(reference[name], args));
    }
  }
});

it('exposes the native-backed size signature table on named and full-instance calls', () => {
  for (const [actual, expected] of [
    [shim, oracle],
    [shim.create(shim.all), oracle.create(oracle.all)],
  ] as const) {
    const signatures = Reflect.get(actual.size, 'signatures');
    const reference = Reflect.get(expected.size, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(reference));
    for (const [key, input] of [
      ['Matrix', (api: typeof actual | typeof expected) => api.matrix([[1, 2]])],
      ['Array', () => [[1, 2]]],
      ['string', () => 'MathTS'],
      ['number', () => 1],
      ['Complex', (api: typeof actual | typeof expected) => api.complex(2, 3)],
      [
        'BigNumber',
        (api: typeof actual | typeof expected) => Reflect.apply(api.bignumber, undefined, [2]),
      ],
      ['Unit', (api: typeof actual | typeof expected) => api.unit('2 m')],
      ['boolean', () => true],
      ['null', () => null],
    ] as const) {
      expect(signatures[key](input(actual))).toEqual(reference[key](input(expected)));
    }
    expect(errorShape(actual.size, [1, 2])).toEqual(errorShape(expected.size, [1, 2]));
  }
});
