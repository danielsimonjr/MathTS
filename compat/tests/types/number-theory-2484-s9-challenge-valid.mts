// Slice 9 challenge (Refs #2484, Refs #1855): calls whose result both runtimes
// agree on (probed: pinned mathjs 15.3.0 and compat return the same typeOf and
// value), but compat types as `unknown` or a wider union.
import {
  all,
  create,
  type BigNumber,
  type Fraction,
  type MathArray,
  type Matrix,
} from '@danielsimonjr/mathts-compat';

const math = create(all);
const F = math.fraction;

export const fracList: Fraction = math.gcd([F(1, 2), F(1, 3)]); // Fraction 1/6
export const scalarFirst: MathArray<number> = math.gcd(3, [4, 6]); // [1, 3]
export const matrixArray: Matrix = math.lcm(math.matrix([4, 6]), [3, 4]); // DenseMatrix [12, 12]
export const mixedList: BigNumber = math.hypot([math.bignumber(3), 4]); // BigNumber 5
