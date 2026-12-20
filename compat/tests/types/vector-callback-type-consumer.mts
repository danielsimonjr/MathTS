type MustBeFalse<T extends false> = T;
import {
  all,
  chain,
  type MathCollection,
  type BigNumber,
  create,
  map as mapVector,
  forEach as visitVector,
} from '@danielsimonjr/mathts-compat';

const vectorSamples = [6, -2, 3];
export const squaredSamples: number[] = mapVector(
  vectorSamples,
  (value, index, source) => value * source[index[0]]
);
export const positiveSamples = create(all).filter(
  vectorSamples,
  (value, index, source) => value > 0 && source === vectorSamples && index[0] >= 0
);
visitVector(vectorSamples, (value, index, source) => {
  const coordinate: number = index[0];
  const element: number = source[coordinate];
  return value + element;
});

const chainMath = create(all);
export const filteredValues = chainMath
  .chain(vectorSamples)
  .filter(chainMath.isPositive)
  .filter(chainMath.isInteger)
  .filter((value, index, source) => value !== 1000 && index[0] >= 0 && Array.isArray(source))
  .done();
export const regexValues = chainMath.chain(vectorSamples).filter(/3/).done();

// These scalar operations accept numbers.
chainMath.chain(8).cbrt();
chainMath.chain(2).cube();
chainMath.chain(1).exp();
chainMath.chain(1).expm1();

export const scalarSizedOnes: MathCollection<number> = chainMath.chain(3).ones().done();
export const decimalSizedZeros: MathCollection<BigNumber> = chainMath
  .chain(chainMath.bignumber(2))
  .zeros()
  .done();

export const chainedSum: number = chain(2).add(3).add(4).done();
export const variadicSum: number = chainMath.chain(2).add(3, 4).done();
export const mixedSum: unknown = chain(2).add(chainMath.bignumber(3)).done();
export const stringSum = chain(2).add(3).done();
export type StringSumRejected = MustBeFalse<[typeof stringSum] extends [string] ? true : false>;
