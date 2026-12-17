import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { expect, it } from 'vitest';
import {
  ecdf,
  energyDistance,
  evaluate,
  gstd,
  gzscore,
  matrix,
  partialCorrelation,
  pmean,
  siegelSlopes,
  sparse,
  theilSen,
  wassersteinDistance,
} from '../../../dist/index.js';

const x = [1, 2, 4, 8] as const;
const y = [2, 4, 5, 8];
const z = [0, 1, 1, 0];
const column = (a: readonly number[]) => a.map((v) => [v]);
for (const [label, a, b, c, asColumn] of [
  ['dense vector', matrix([...x]), matrix(y), matrix(z), false],
  ['boxed row', matrix([[...x]]), matrix([y]), matrix([z]), false],
  ['sparse column', sparse(column(x)), sparse(column(y)), sparse(column(z)), true],
  [
    'native row',
    DenseMatrix.fromArray([[...x]]),
    DenseMatrix.fromArray([y]),
    DenseMatrix.fromArray([z]),
    false,
  ],
  [
    'native sparse column',
    SparseMatrix.fromDense(DenseMatrix.fromArray(column(x))),
    SparseMatrix.fromDense(DenseMatrix.fromArray(column(y))),
    SparseMatrix.fromDense(DenseMatrix.fromArray(column(z))),
    true,
  ],
] as const) {
  it(label + ' preserves scalar and regression results in expressions', () => {
    const scope = { a, b, c, options: { ddof: 0 }, weights: { uWeights: b, vWeights: a } };
    for (const [expr, direct, expected] of [
      ['gstd(a, options)', gstd(a, scope.options), gstd(x, scope.options)],
      ['pmean(a, 2)', pmean(a, 2), pmean(x, 2)],
      ['theilSen(a,b)', theilSen(a, b), theilSen(x, y)],
      ['siegelSlopes(a,b)', siegelSlopes(a, b), siegelSlopes(x, y)],
      ['partialCorrelation(a,b,c)', partialCorrelation(a, b, c), partialCorrelation(x, y, z)],
      ['energyDistance(a,b)', energyDistance(a, b), energyDistance(x, y)],
      ['wassersteinDistance(a,b)', wassersteinDistance(a, b), wassersteinDistance(x, y)],
      [
        'wassersteinDistance(a,b,weights)',
        wassersteinDistance(a, b, scope.weights),
        wassersteinDistance(x, y, { uWeights: y, vWeights: x }),
      ],
    ] as const) {
      expect(direct, expr).toEqual(expected);
      expect(evaluate(expr, scope), expr).toEqual(expected);
    }
  });
  it(label + ' preserves z-score orientation and storage', () => {
    const options = { ddof: 0 };
    const scores: number[] = gzscore(Float64Array.from(x), options);
    const expected = asColumn ? column(scores) : label === 'dense vector' ? scores : [scores];
    const direct = gzscore(a, options);
    expect(direct.constructor).toBe(a.constructor);
    expect(direct.toArray()).toEqual(expected);
    const expression: unknown = evaluate('gzscore(a, options)', { a, options });
    expect.assert(
      typeof expression === 'object' &&
        expression !== null &&
        'toArray' in expression &&
        typeof expression.toArray === 'function'
    );
    expect(expression.constructor).toBe(a.constructor);
    expect(expression.toArray()).toEqual(expected);
  });
}

it('returns ECDF knot arrays and a right-continuous evaluator for unsorted, repeated observations', () => {
  const a = sparse([[5], [2], [2], [1]]);
  const direct = ecdf(a);
  const expression: unknown = evaluate('ecdf(a)', { a });
  expect.assert(
    typeof expression === 'object' &&
      expression !== null &&
      'x' in expression &&
      'y' in expression &&
      'evaluate' in expression
  );
  for (const distribution of [direct, expression]) {
    expect(distribution.x).toEqual([1, 2, 5]);
    expect(distribution.y).toEqual([0.25, 0.75, 1]);
    const evaluateAt = distribution.evaluate;
    expect.assert(typeof evaluateAt === 'function');
    expect([0, 1, 1.9, 2, 4, 5, 9].map((t) => evaluateAt(t))).toEqual([
      0, 0.25, 0.25, 0.75, 0.75, 1, 1,
    ]);
  }
});
