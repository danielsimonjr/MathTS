// Slice 10 fixture (Refs #2484, Refs #1855): the upstream mathjs 15.3.0
// `test/typescript-tests/testTypes.ts` conversion chain assertions on arrays
// whose declared results both runtimes return: `bignumber`, `bigint` and
// `complex` of an array convert element by element and keep the nesting.
import {
  all,
  create,
  type BigNumber,
  type Complex,
  type MathArray,
  type MathCollection,
  type MathJsChain,
} from '@danielsimonjr/mathts-compat';

const math = create(all);

export const bignumberChain: MathJsChain<MathCollection> = math.chain([12, 13, 14]).bignumber();
export const bigintChain: MathJsChain<MathCollection> = math.chain([12, 13, 14]).bigint();
export const complexChain: MathJsChain<MathCollection> = math.chain([12, 13, 14]).complex();

export const bignumbers: MathArray<BigNumber> = math.bignumber([1, [2, 3]]);
export const bigints: MathArray<bigint> = math.bigint([1, [2, 3]]);
export const complexes: MathArray<Complex> = math.complex([1, [2, 3]]);
export const bignumberScalar: BigNumber = math.bignumber(12);
export const complexScalar: Complex = math.complex('3+4i');
export const bigintScalar: bigint = math.bigint(12);
