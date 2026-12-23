/**
 * Number theory, integer sequences and integer matrix algorithms.
 *
 * @packageDocumentation
 */

export {
  continuedFraction,
  eulerNumbers,
  stirlingS1,
  discreteLog,
  primitiveRoot,
  multiplicativeOrder,
  kroneckerSymbol,
  permutationsGen,
  combinationsGen,
} from './extra.js';

export { modPow, prevPrime, legendreSymbol, sqrtMod, isCarmichael } from './modular.js';

export {
  isSquarefree,
  radical,
  bigOmega,
  smallOmega,
  liouvilleLambda,
  vonMangoldt,
  mertens,
  isPerfect,
  isPerfectPower,
  isPrimePower,
  integerSqrt,
  integerNthRoot,
  digitSum,
  digitalRoot,
  collatzSteps,
  primorial,
} from './arithmetic-functions.js';

export {
  motzkin,
  narayana,
  schroder,
  delannoy,
  pell,
  tribonacci,
  eulerianNumber,
  lahNumber,
  integerPartitionsGen,
  compositionsGen,
  grayCode,
  binomialMod,
} from './sequences.js';

export {
  linearDiophantine,
  pellSolve,
  frobeniusNumber,
  zeckendorf,
  sumOfTwoSquares,
  egyptianFraction,
  fareySequence,
} from './diophantine.js';

export { hermiteNormalForm, smithNormalForm, lll } from './integer-matrices.js';

export * from './parity-1662/index.js';

// Integer programs (#1621)
export { FrobeniusSolve, KnapsackSolve, type KnapsackItem } from './integer-programs.js';

// Harmonic numbers, alternating factorials and Fibonorials (#1620)
export {
  AlternatingFactorial,
  AlternatingHarmonicNumber,
  HyperHarmonicNumber,
  MultipleHarmonicNumber,
  Fibonorial,
} from './harmonic-numbers.js';
// Wolfram argument order and pair form (#1712)
export { factorInteger, DivisorSigma } from './factor-integer.js';
