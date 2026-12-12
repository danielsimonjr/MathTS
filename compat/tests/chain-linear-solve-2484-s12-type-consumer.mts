// Slice 12 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` `lsolve`/`lusolve` chain assertions
// whose declared results both runtimes return: a matrix system gives a
// matrix, an array system an array, and a `lup` decomposition a matrix.
import {
  all,
  create,
  type MathArray,
  type MathJsChain,
  type Matrix,
} from '@danielsimonjr/mathts-compat';

const math = create(all);
const A = [
  [1, 2],
  [3, 4],
];

export const lsolveArray: MathJsChain<MathArray> = math.chain(A).lsolve([1, 2]);
export const lsolveMatrix: MathJsChain<Matrix> = math.chain(math.matrix(A)).lsolve([1, 2]);
export const usolveMatrix: MathJsChain<Matrix> = math.chain(math.matrix(A)).usolve([1, 2]);
export const lusolveMatrix: MathJsChain<Matrix> = math
  .chain(math.matrix(A))
  .lusolve(math.matrix([1, 2]));
export const lusolveArray: MathJsChain<MathArray> = math.chain(A).lusolve(math.matrix([1, 2]));

export const lsolveValue: MathArray = math.lsolve(A, math.matrix([1, 2]));
export const usolveValue: Matrix = math.usolve(math.matrix(A), [1, 2]);
export const lusolveValue: MathArray = math.lusolve(A, [1, 2], 1, 0.5);
export const lusolveLup: Matrix = math.lusolve(math.lup(A), [1, 2]);
