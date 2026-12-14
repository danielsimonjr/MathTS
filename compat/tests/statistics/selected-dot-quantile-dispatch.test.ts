import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

function outcome(fn: unknown, args: unknown[]): unknown {
  try {
    return Reflect.apply(fn as (...args: unknown[]) => unknown, undefined, args);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return [error.constructor, error.message, { ...error }];
  }
}

it('matches selected dot signatures and mixed sparse conversions', () => {
  const actual = compat.create({
    dotDependencies: compat.dotDependencies,
    sparseDependencies: compat.sparseDependencies,
  });
  const expected = oracle.create({
    dotDependencies: oracle.dotDependencies,
    sparseDependencies: oracle.sparseDependencies,
  });
  expect(Object.keys(Reflect.get(actual.dot, 'signatures'))).toEqual(
    Object.keys(Reflect.get(expected.dot, 'signatures'))
  );
  expect(outcome(actual.dot, [[]])).toEqual(outcome(expected.dot, [[]]));
  expect(outcome(actual.dot, [actual.sparse([1, 2]), [3, 4]])).toEqual(
    outcome(expected.dot, [expected.sparse([1, 2]), [3, 4]])
  );
  expect(outcome(actual.dot, [[1, 2], actual.sparse([3, 4])])).toEqual(
    outcome(expected.dot, [[1, 2], expected.sparse([3, 4])])
  );
});

it('matches MathJS ordered dense and zero-seeded sparse dot accumulation', () => {
  const cancellation = [1e16, 1, -1e16, ...Array<number>(13).fill(1)];
  const ones = Array<number>(cancellation.length).fill(1);
  expect(compat.dot(cancellation, ones)).toBe(oracle.dot(cancellation, ones));

  const tolerance = { absTol: 0, relTol: 1e-15 };
  const actual = compat.create(compat.all, tolerance);
  const expected = oracle.create(oracle.all, tolerance);
  const left = actual.sparse([[-1e-200]]);
  const right = actual.sparse([[1e-200]]);
  expect(left.toArray()).toEqual([[-1e-200]]);
  expect(right.toArray()).toEqual([[1e-200]]);
  const oracleProduct = expected.dot(expected.sparse([[-1e-200]]), expected.sparse([[1e-200]]));
  expect(oracleProduct).toBe(0);
  expect(actual.dot(left, right)).toBe(oracleProduct);
});

it('matches selected quantileSeq signatures and equivalent bigint conversion', () => {
  const actual = compat.create({ quantileSeqDependencies: compat.quantileSeqDependencies });
  const expected = oracle.create({ quantileSeqDependencies: oracle.quantileSeqDependencies });
  expect(Object.keys(Reflect.get(actual.quantileSeq, 'signatures'))).toEqual(
    Object.keys(Reflect.get(expected.quantileSeq, 'signatures'))
  );
  for (const args of [
    [[]],
    [[1, 2, 3], 1n],
    [
      [1, 2, 3],
      [0.25, 0.75],
    ],
  ]) {
    expect(outcome(actual.quantileSeq, args)).toEqual(outcome(expected.quantileSeq, args));
  }
});
