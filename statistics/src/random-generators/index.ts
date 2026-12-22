/**
 * Public barrel for NumPy `Generator` / `BitGenerator` / `SeedSequence`, MATLAB
 * `RandStream` / `rng` / `rand` / `randn` / `randi` / `randperm`, and Wolfram
 * `randomVariate` / `randomComplex` / `randomPermutation` / `randomGeneratorState` /
 * `randomSeeding` / `randomInstance` / `randomWord` (issue #1682 / STAT-3).
 */

export { SeedSequence, ensureSeedSequence, type SeedInput } from './seed-sequence.js';
export { BitGenerator, BitGenerator64 } from './bit-generator.js';
export { PCG64, PCG64DXSM } from './pcg64.js';
export { MT19937, Philox, SFC64, MRG32k3a, type PhiloxOptions } from './bit-generators-extra.js';
export {
  Generator,
  defaultRng,
  type DefaultRngInput,
  type MutableTypedArray,
} from './generator.js';
export {
  RandStream,
  rng,
  rand,
  randn,
  randi,
  randperm,
  type MatlabRandOptions,
} from './matlab-rng.js';
export {
  randomVariate,
  randomComplex,
  randomGeneratorState,
  randomPermutation,
  randomSeeding,
  randomInstance,
  randomWord,
  type RandomVariateOptions,
  type RandomComplexOptions,
  type RandomPermutationOptions,
  type RandomInstanceOptions,
  type RandomWordOptions,
} from './wolfram-random.js';
export type {
  EntropyInput,
  SeedSequenceOptions,
  SeedSequenceState,
  PCG64State,
  PCG64DXSMState,
  MT19937State,
  PhiloxState,
  SFC64State,
  MRG32k3aState,
  BitGeneratorState,
  RandomSize,
  FloatDtype,
  IntegerDtype,
  FloatArrayOutput,
  IntegerTypedArray,
  NestedArray,
  RandomOptions,
  StandardExponentialOptions,
  IntegersOptions,
  ChoiceOptions,
  PermutedOptions,
  MultivariateNormalGenOptions,
  MultivariateHypergeometricMethod,
  RandStreamType,
  RandStreamOptions,
  RandStreamCreateOptions,
  RandStreamState,
  RngSettings,
  ComplexBound,
  RandomGeneratorStateSnapshot,
  RandomPermutationResult,
  RandomInstanceVariableSpec,
  RandomInstanceSpec,
  RandomInstanceResult,
  VariateDistribution,
} from './types.js';
