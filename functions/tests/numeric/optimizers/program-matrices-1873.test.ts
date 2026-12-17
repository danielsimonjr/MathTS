import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { describe, expect, it } from 'vitest';
import { evaluate, linprog, matrix, quadprog, sparse } from '../../../dist/index.js';

const identity = [
  [1, 0],
  [0, 1],
];
const constraints = [...identity, [1, 1]];
const upper = [3, 2, 10];
const column = (v: number[]) => v.map((x) => [x]);

describe('native linear and quadratic programs', () => {
  for (const [label, box] of [
    ['boxed dense', (v: number[][]) => matrix(v)],
    ['boxed sparse', (v: number[][]) => sparse(v)],
    ['native dense', DenseMatrix.fromArray],
    ['native sparse', (v: number[][]) => SparseMatrix.fromDense(DenseMatrix.fromArray(v))],
  ] as const) {
    it(`returns coordinate vectors in ${label} storage through both entry points`, () => {
      // LP maximizes 2x + y over the rectangle. QP projects [4,3] onto it.
      const c = box(column([-2, -1]));
      const f = box([[-4, -3]]);
      const A = box(constraints);
      const H = box(identity);
      const b = box(column(upper));
      for (const [solution, values] of [
        [linprog(c, A, b), column([3, 2])],
        [evaluate('linprog(c,A,b)', { c, A, b }), column([3, 2])],
        [quadprog(H, f, A, b), [[3, 2]]],
        [evaluate('quadprog(H,f,A,b)', { H, f, A, b }), [[3, 2]]],
      ] as const) {
        expect.assert(
          solution &&
            typeof solution === 'object' &&
            'toArray' in solution &&
            typeof solution.toArray === 'function'
        );
        expect(solution.constructor.name).toBe(c.constructor.name);
        expect(solution.toArray()).toEqual(values);
      }
      expect(linprog([-2, -1], A, b)).toEqual([3, 2]);
      expect(quadprog(H, [-4, -3], A, b)).toEqual([3, 2]);
      const result = { x: [3, 2], fun: -8, success: true, status: 'optimal' };
      const opts = { A_ub: A, b_ub: b };
      expect(linprog(c, opts)).toEqual(result);
      expect(evaluate('linprog(c,opts)', { c, opts })).toEqual(result);
      expect(c.toArray()).toEqual(column([-2, -1]));
      expect(b.toArray()).toEqual(column(upper));
    });
  }

  it('keeps a flat boxed vector flat', () => {
    const c = matrix([-2, -1]);
    expect(linprog(c, identity, [3, 2])).toEqual(matrix([3, 2]));
    expect(quadprog(identity, matrix([-4, -3]), identity, [3, 2])).toEqual(matrix([3, 2]));
  });

  it('supports equality constraints and unbounded endpoints in the options record', () => {
    const c = matrix([1, 0]);
    const opts = {
      A_eq: matrix([[1, 1]]),
      b_eq: matrix([1]),
      bounds: matrix([
        [-2, null],
        [null, null],
      ]),
    };
    const expected = { x: [-2, 3], fun: -2, success: true, status: 'optimal' };
    expect(linprog(c, opts)).toEqual(expected);
    expect(evaluate('linprog(c,opts)', { c, opts })).toEqual(expected);
  });

  it('retains the legacy null result for an unbounded positional problem', () => {
    expect(
      linprog(
        matrix([-1, -1]),
        matrix([
          [-1, 0],
          [0, -1],
        ]),
        matrix([0, 0])
      )
    ).toBeNull();
  });
});
