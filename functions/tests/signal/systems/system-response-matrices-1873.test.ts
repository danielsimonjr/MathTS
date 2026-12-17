import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  cont2discrete,
  evaluate,
  impulseResponse,
  matrix,
  sos2tf,
  sparse,
  ss2tf,
  stepResponse,
  tf2ss,
  tf2zpk,
} from '../../../dist/index.js';

const representations = {
  boxed: (rows: number[][]) => matrix(rows),
  sparse: (rows: number[][]) => sparse(rows),
  nativeDense: (rows: number[][]) => DenseMatrix.fromArray(rows),
  nativeSparse: (rows: number[][]) => SparseMatrix.fromDense(DenseMatrix.fromArray(rows)),
};

for (const [storage, make] of Object.entries(representations)) {
  it(`preserves ${storage} row and column responses through both entry points`, () => {
    const b = make([[1]]);
    const a = make([[1], [-0.5]]);
    const row = make([[1, 0.5, 0.25, 0.125]]);
    const column = make([[1], [1.5], [1.75], [1.875]]);
    const check = (value: unknown, expected: typeof row) => {
      const result = value as typeof expected;
      expect(result.constructor).toBe(expected.constructor);
      if ('type' in expected) expect(result).toHaveProperty('type', expected.type);
      expect(result.toArray()).toEqual(expected.toArray());
    };
    check(impulseResponse(b, a, 4), row);
    check(evaluate('impulseResponse(b, a, 4)', { b, a }), row);
    const numerator = new Float64Array([1]);
    check(stepResponse(numerator, a, 4), column);
    check(evaluate('stepResponse(b, a, 4)', { b: [1], a }), column);
  });

  it(`converts ${storage} coefficients, sections and state matrices`, () => {
    const b = make([[1]]);
    const a = make([[1], [-0.5]]);
    const sys = { A: make([[-1]]), B: make([[1]]), C: make([[1]]), D: make([[0]]) };
    const ss = { A: [[0.5]], B: [[1]], C: [[1]], D: [[0]] };
    const zpk = { z: [], p: [{ re: 0.5, im: 0 }], k: 1 };
    expect(tf2ss(b, a)).toEqual(ss);
    expect(evaluate('tf2ss(b, a)', { b, a })).toEqual(ss);
    expect(tf2zpk(b, a)).toEqual(zpk);
    expect(evaluate('tf2zpk(b, a)', { b, a })).toEqual(zpk);
    const section = make([[1, 2, 1, 1, 0, 0]]);
    const coefficients = { b: [1, 2, 1], a: [1, 0, 0] };
    expect(sos2tf(section)).toEqual(coefficients);
    expect(evaluate('sos2tf(section)', { section })).toEqual(coefficients);
    const tf = { num: [1], den: [1, 1] };
    expect(ss2tf(sys.A, sys.B, sys.C, sys.D)).toEqual(tf);
    expect(evaluate('ss2tf(A,B,C,D)', sys)).toEqual(tf);
    const discrete = { A: [[0.5]], B: [[0.5]], C: [[1]], D: [[0]] };
    expect(cont2discrete(sys, 0.5, 'euler')).toEqual(discrete);
    expect(evaluate('cont2discrete(sys, 0.5, "euler")', { sys })).toEqual(discrete);
  });
}

it('keeps boxed rank-one responses and rejects a coefficient table', () => {
  expect(impulseResponse(matrix([1]), [1, -0.5], 3)).toEqual(matrix([1, 0.5, 0.25]));
  expect(() =>
    stepResponse(
      matrix([
        [1, 2],
        [3, 4],
      ]),
      [1],
      3
    )
  ).toThrow(/expected a vector/);
});
