// Slice 17 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` `index` and `numeric` chain
// assertions, plus the direct calls behind them.
import {
  all,
  create,
  type BigNumber,
  type Fraction,
  type Index,
  type MathJsChain,
} from '@danielsimonjr/mathts-compat';

const math = create(all);

export const index: MathJsChain<Index> = math.chain([12, 13, 14]).index();
export const bigint: MathJsChain<bigint> = math.chain('12').numeric('bigint');
export const big: MathJsChain<BigNumber> = math.chain(12).numeric('BigNumber');
export const frac: Fraction = math.chain('1.5').numeric('Fraction').done();
export const num: number = math.chain('12').numeric().done();
