// Slice 9 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` gcd/hypot/lcm chain assertions whose
// declared results both runtimes return (same statements with `mathjs`
// compile clean). `gcd`/`hypot` of one list reduce to a scalar; `lcm` of two
// collections maps element-wise and keeps the storage.
import {
  all,
  create,
  type BigNumber,
  type MathArray,
  type MathJsChain,
  type Matrix,
} from '@danielsimonjr/mathts-compat';

const math = create(all);
const big = math.bignumber(4);

export const gcdList: MathJsChain<number> = math.chain([4, 6]).gcd();
export const gcdBigList: MathJsChain<BigNumber> = math.chain([big, math.bignumber(6)]).gcd();
export const hypotList: MathJsChain<number> = math.chain([3, 4]).hypot();
export const hypotBigList: MathJsChain<BigNumber> = math.chain([big, math.bignumber(3)]).hypot();
export const lcmScalar: MathJsChain<number> = math.chain(4).lcm(6);
export const lcmBig: MathJsChain<BigNumber> = math.chain(big).lcm(math.bignumber(6));
export const lcmList: MathJsChain<MathArray> = math.chain([1, 2]).lcm([3, 4]);
export const lcmMatrix: MathJsChain<Matrix> = math
  .chain(math.matrix([[1, 2]]))
  .lcm(math.matrix([[3, 4]]));

// Calls both runtimes accept (probed against pinned mathjs 15.3.0); mathjs's
// declarations reject `gcd([4, 6], 3)`, `lcm(4, 6, 8)` and `lcm(4, [6])`.
export const gcdVariadic: number = math.gcd(4, 6, 8);
export const gcdMapped: MathArray<number> = math.gcd([4, 6], 3);
export const gcdFractions = math.gcd(math.fraction(1, 2), math.fraction(1, 3)).valueOf();
export const hypotScalars: number = math.hypot(3, 4);
export const hypotBig: BigNumber = math.hypot(big, math.bignumber(3));
export const lcmVariadic: number = math.lcm(4, 6, 8);
export const lcmMapped: MathArray<number> = math.lcm(4, [6]);
