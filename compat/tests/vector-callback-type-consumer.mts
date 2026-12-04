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
const vectorChain = chainMath.chain(vectorSamples).filter(/3/);
const matrixChain = chainMath.chain(chainMath.matrix([[1, 2]]));
// @ts-expect-error Cube roots require a scalar receiver.
vectorChain.cbrt();
// @ts-expect-error Cubes require a scalar receiver.
matrixChain.cube();
// @ts-expect-error Exponentials require a scalar receiver.
matrixChain.exp();
// @ts-expect-error Subtracting one from an exponential requires a scalar receiver.
vectorChain.expm1();

export const scalarSizedOnes: MathCollection<number> = chainMath.chain(3).ones().done();
export const decimalSizedZeros: MathCollection<BigNumber> = chainMath
  .chain(chainMath.bignumber(2))
  .zeros()
  .done();
// @ts-expect-error The scalar chain already supplies the dimension.
chainMath.chain(3).ones(2, 'dense');
// @ts-expect-error The scalar chain already supplies the dimension.
chainMath.chain(3).zeros(2, 'sparse');

export const chainedSum: number = chain(2).add(3).add(4).done();
export const variadicSum: number = chainMath.chain(2).add(3, 4).done();
export const mixedSum: unknown = chain(2).add(chainMath.bignumber(3)).done();
// @ts-expect-error A chain supplies only the first operand.
chain(2).add();
// @ts-expect-error A numeric sum still needs an operand for the next addition.
chainMath.chain(2).add(3).add();
// @ts-expect-error The sum of numbers is numeric.
export const stringSum: string = chain(2).add(3).done();
