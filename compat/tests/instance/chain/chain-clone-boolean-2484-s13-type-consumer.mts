// Slice 13 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` `clone` chain assertion and the array
// `boolean` overload. Both runtimes agree: `chain(12).bignumber().clone()`
// holds a BigNumber, `chain(unit('5 m')).clone()` a Unit, and
// `boolean([1, 0])` is `[true, false]`.
import {
  all,
  create,
  type BigNumber,
  type MathJsChain,
  type Unit,
} from '@danielsimonjr/mathts-compat';

const math = create(all);

export const cloneBig: MathJsChain<BigNumber> = math.chain(12).bignumber().clone();
export const cloneUnit: MathJsChain<Unit> = math.chain(math.unit('5 m')).clone();
export const cloneNumber: MathJsChain<number> = math.chain(3).clone();

export const booleans: boolean[] = math.boolean([1, 0]);
export const booleanScalar: boolean = math.boolean(1);
