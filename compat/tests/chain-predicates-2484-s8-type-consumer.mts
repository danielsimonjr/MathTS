// Slice 8 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` count/isBounded/isFinite chain
// assertions (same statements with `mathjs` compile clean). Both runtimes
// return a number for `count`, one boolean for `isBounded` (also of a
// collection) and a boolean for a scalar `isFinite`; `isFinite` of a
// collection maps element-wise to booleans and keeps the storage.
import {
  all,
  chain,
  create,
  matrix,
  type MathArray,
  type MathJsChain,
} from '@danielsimonjr/mathts-compat';

const math = create(all);

export const countList: MathJsChain<number> = chain([1, 2]).count();
export const countText: MathJsChain<number> = chain('mathjs').count();
export const boundedScalar: MathJsChain<boolean> = chain(7).isBounded();
export const boundedList: MathJsChain<boolean> = chain([1, Infinity]).isBounded();
export const finiteScalar: MathJsChain<boolean> = chain(8).isFinite();
export const finiteList: MathJsChain<MathArray<boolean>> = chain([1, Infinity]).isFinite();

export const count: number = math.count(matrix([[1, 2]]));
export const bounded: boolean = math.isBounded(NaN);
export const finite: boolean = math.isFinite(math.bignumber(1));
export const finiteMapped: MathArray<boolean> = math.isFinite([2, math.fraction(-3, 4), Infinity]);
export const finiteMatrix: boolean[] | MathArray<boolean> = math
  .isFinite(math.matrix([1, Infinity]))
  .toArray();
