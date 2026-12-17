import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../../../dist/index.js';

const coeffs = [-4, 0, 1];
const points = [-2, 2];
const column = coeffs.map((value) => [value]);

for (const [label, input, expected] of [
  ['rank one', math.matrix(coeffs), points],
  ['boxed row', math.matrix([coeffs]), [points]],
  ['boxed sparse column', math.sparse(column), [[-2], [2]]],
  ['native row', DenseMatrix.fromArray([coeffs]), [points]],
  ['native sparse column', SparseMatrix.fromDense(DenseMatrix.fromArray(column)), [[-2], [2]]],
] as const) {
  it(label + ' preserves root orientation and storage, and interval table storage', () => {
    const rootValues = math.realRoots(input);
    expect(rootValues.constructor).toBe(input.constructor);
    expect(rootValues.toArray()).toEqual(expected);
    const intervals = math.isolateRealRoots(input, { bound: 4 });
    expect(intervals.constructor).toBe(input.constructor);
    expect(intervals.toArray()).toEqual([
      [-4, 0],
      [0, 4],
    ]);
    for (const [expr, direct] of [
      ['realRoots(x, 1e-10)', rootValues],
      ['isolateRealRoots(x, opt)', intervals],
    ] as const) {
      const result: unknown = math.evaluate(expr, { x: input, opt: { bound: 4 } });
      expect.assert(
        typeof result === 'object' &&
          result !== null &&
          'toArray' in result &&
          typeof result.toArray === 'function'
      );
      expect(result.constructor).toBe(input.constructor);
      expect(result.toArray()).toEqual(direct.toArray());
    }
    expect(math.sturmSequence(input)).toEqual(math.sturmSequence(coeffs));
    expect(math.evaluate('sturmSequence(x)', { x: input })).toEqual(math.sturmSequence(coeffs));
    expect(math.sturmRootCount(input, -3, 3)).toBe(2);
    expect(math.evaluate('sturmRootCount(x,-3,3)', { x: input })).toBe(2);
    expect(math.descartesSignChanges(input)).toBe(1);
    expect(math.evaluate('descartesSignChanges(x)', { x: input })).toBe(1);
  });
}

it('preserves empty result dimensions and rejects non-vector coefficient tables', () => {
  const p = DenseMatrix.fromArray([[1, 0, 1]]);
  const intervals = math.isolateRealRoots(p);
  expect([intervals.rows, intervals.cols]).toEqual([0, 2]);
  expect(math.realRoots(p).toArray()).toEqual([[]]);
  const table = math.matrix([
    [1, 2],
    [3, 4],
  ]);
  for (const fn of [
    math.sturmSequence,
    math.descartesSignChanges,
    math.isolateRealRoots,
    math.realRoots,
  ]) {
    expect(() => Reflect.apply(fn, undefined, [table])).toThrow(/expected a vector/);
  }
  expect(() => math.sturmRootCount(table, -1, 1)).toThrow(/expected a vector/);
  expect(() => math.realRoots(math.matrix([1, Infinity]))).toThrow(/finite number/);
});

it('evaluates coefficients with Horner’s rule and preserves scalar polynomial invariants', () => {
  const p = math.sparse([[1], [2], [3]]);
  const q = DenseMatrix.fromArray([[-1, 1]]);
  expect(math.polyval(p, 2)).toBe(17);
  expect(math.evaluate('polyval(p,2)', { p })).toBe(17);
  expect(math.degree(p)).toBe(2);
  expect(math.evaluate('degree(p)', { p })).toBe(2);
  expect(math.discriminant(p)).toBe(-8);
  expect(math.evaluate('discriminant(p)', { p })).toBe(-8);
  expect(math.resultant(p, q)).toBe(6);
  expect(math.evaluate('resultant(p,q)', { p, q })).toBe(6);
});

it('preserves the orientation and storage of coefficient arithmetic results', () => {
  const a = [-1, 0, 1],
    b = [-1, 1];
  const row = math.matrix([a]);
  const column = SparseMatrix.fromDense(DenseMatrix.fromArray(b.map((x) => [x])));
  for (const name of [
    'polyadd',
    'polynomialGCD',
    'polynomialLCM',
    'polynomialQuotient',
    'polynomialRemainder',
  ] as const) {
    const expected = math[name](a, b);
    const left = math[name](row, column);
    expect(left.constructor).toBe(row.constructor);
    expect(left.toArray()).toEqual([expected]);
    const right = math[name](a, column);
    expect(right.constructor).toBe(column.constructor);
    expect(right.toArray()).toEqual(expected.map((x) => [x]));
    const result = Reflect.apply(math.evaluate, undefined, [name + '(a,b)', { a, b: column }]);
    expect(result.constructor).toBe(column.constructor);
    expect(result.toArray()).toEqual(right.toArray());
  }
  const p = math.sparse([[1], [2], [3], [0]]);
  expect(math.coefficientList(p).toArray()).toEqual([[1], [2], [3]]);
  expect(math.polyder(p).toArray()).toEqual([[2], [6], [0]]);
  expect(math.polyder(p, 2).toArray()).toEqual([[6], [0]]);
  expect(math.polyder(p, 0).toArray()).toEqual(p.toArray());
  expect(() => math.polyder(p, -1)).toThrow(/non-negative integer/);
});

it('preserves the record and its coefficient arrays for rational approximations', () => {
  const c = DenseMatrix.fromArray([[1, 1, 0.5]]);
  const rational = { num: [1, 0.5], den: [1, -0.5] };
  expect(math.padeApproximant(c, 1, 1)).toEqual(rational);
  expect(math.evaluate('padeApproximant(x,1,1)', { x: c })).toEqual(rational);
  const p = math.sparse([[2]]),
    q = math.matrix([[-1], [1]]);
  const partial = { residues: [2], poles: [1] };
  expect(math.residue(p, q)).toEqual(partial);
  expect(math.evaluate('residue(p,q)', { p, q })).toEqual(partial);
});
