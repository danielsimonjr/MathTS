// Slice 12 challenge fixture (Refs #2484, Refs #1855): mathjs 15.3.0 declares
// lsolveAll/usolveAll as Matrix[] for a matrix system and MathArray[] for an
// array system; both runtimes return exactly those containers.
import { all, create, type MathArray, type Matrix } from '@danielsimonjr/mathts-compat';

const math = create(all);
const A = [
  [4, 0],
  [1, 2],
];

export const lAllMatrix: Matrix[] = math.lsolveAll(math.matrix(A), [1, 2]);
export const lAllArray: MathArray[] = math.lsolveAll(A, [1, 2]);
export const uAllMatrix: Matrix[] = math.usolveAll(math.matrix(A), [1, 2]);
export const uAllArray: MathArray[] = math.usolveAll(A, [1, 2]);
