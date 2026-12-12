// Slice 12 negative fixture (Refs #2484, Refs #1855): each INVALID line names a
// container that neither runtime returns.
import { all, create, type MathArray, type Matrix } from '@danielsimonjr/mathts-compat';

const math = create(all);
const A = [
  [1, 2],
  [3, 4],
];

export const a: Matrix = math.lsolve(A, [1, 2]); // INVALID
export const b: MathArray = math.usolve(math.matrix(A), [1, 2]); // INVALID
export const c: MathArray = math.lusolve(math.lup(A), [1, 2]); // INVALID
