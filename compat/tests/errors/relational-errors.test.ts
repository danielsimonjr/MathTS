import { requireMembers } from '../helpers/runtime-surface.js';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import * as compat from '../../src/index.js';

type RelationalApi = {
  compare(...args: unknown[]): unknown;
  equal(...args: unknown[]): unknown;
  equalScalar(...args: unknown[]): unknown;
  bignumber(value: number): unknown;
  fraction(numerator: number, denominator: number): unknown;
  matrix(data: number[][]): unknown;
};

function diagnostic(fn: (...args: unknown[]) => unknown, args: unknown[]) {
  try {
    return fn(...args);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      constructor: error.constructor,
      message: error.message,
      data: (error as Error & { data?: unknown }).data,
    };
  }
}

const surfaces = [
  [compat, mathjs],
  [compat.create(compat.all), mathjs.create(mathjs.all)],
].map(([left, right]): [RelationalApi, RelationalApi] => [
  requireMembers<RelationalApi>(left, 'compare', 'equal', 'equalScalar'),
  requireMembers<RelationalApi>(right, 'compare', 'equal', 'equalScalar'),
]);

const firstArguments: ((api: RelationalApi) => unknown)[] = [
  () => 1,
  () => 1n,
  () => 'x',
  (api) => api.bignumber(1),
  (api) => api.fraction(1, 2),
];
const calls: [
  name: 'compare' | 'equal' | 'equalScalar',
  args: (api: RelationalApi) => unknown[],
][] = [
  ...firstArguments.flatMap((value) =>
    (['compare', 'equalScalar'] as const).flatMap(
      (name): [typeof name, (api: RelationalApi) => unknown[]][] => [
        [name, (api) => [value(api)]],
        [name, (api) => [value(api), {}]],
      ]
    )
  ),
  ['compare', () => [[1, 2], {}]],
  ['equal', () => [[1, 2], {}]],
  ['equal', (api) => [api.matrix([[1, 2]]), {}]],
];

it('matches MathJS relational errors for scalar and collection operands', () => {
  for (const [actual, oracle] of surfaces) {
    for (const [name, args] of calls) {
      const expected = diagnostic(oracle[name], args(oracle));
      expect(expected).toHaveProperty('message');
      expect(diagnostic(actual[name], args(actual))).toEqual(expected);
    }
  }
});
