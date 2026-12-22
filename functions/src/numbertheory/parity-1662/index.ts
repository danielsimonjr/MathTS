/**
 * Barrel exports for the Issue #1662 (`FN-NT-1`) number theory parity suite.
 *
 * @packageDocumentation
 */

export { bitSet, bitClear, bitFlip, bitGet, bitLength } from './bits.js';

export { fromContinuedFraction, rationalApproximation, rat, rats } from './rationals.js';
export type { ContinuedFractionTerm, PeriodicContinuedFraction, RatResult } from './rationals.js';

export {
  evenQ,
  oddQ,
  coprimeQ,
  compositeQ,
  divisible,
  rem,
  gcdExtended,
  quotientRemainder,
  primes,
  factorIntegerPower,
  isPrimitiveRoot,
  divisorSum,
  randomPrime,
  Rationals,
  isElementOf,
  rootOfUnityQ,
} from './predicates.js';
export type {
  NumberDomainName,
  NumberDomainDescriptor,
  GcdExtendedResult,
  IntegerPowerFactor,
  RandomPrimeOptions,
} from './predicates.js';

export {
  mixedRadix,
  fromDigits,
  realDigits,
  digitCount,
  integerExponent,
  integerLength,
  integerReverse,
  mantissaExponent,
  numberDecompose,
  numberCompose,
  numberExpand,
  numberDigit,
  integerName,
  romanNumeral,
  fromRomanNumeral,
  toCharacterCode,
  fromCharacterCode,
  characterCounts,
  byteArray,
  baseEncode,
  baseDecode,
} from './digits.js';
export type {
  RealDigitsResult,
  MantissaExponentResult,
  MixedRadixBase,
  CharacterEncoding,
  IntegerNameFormat,
  BaseEncoding,
} from './digits.js';

export {
  partitionsQ,
  squaresR,
  mersennePrimeExponent,
  mersennePrimeExponentQ,
  perfectNumber,
  polygonalNumber,
  thueMorse,
  rudinShapiro,
  cellularAutomaton,
  shiftRegisterSequence,
  riemannR,
} from './sequences.js';
export type {
  CellularAutomatonRuleSpec,
  CellularAutomatonBackgroundInit,
  CellularAutomatonRule,
  ShiftRegisterSpec,
} from './sequences.js';

export { ramanujanTau, ramanujanTauL, ramanujanTauTheta, ramanujanTauZ } from './ramanujan.js';

export { dirichletCharacter, dirichletL } from './dirichlet.js';

export {
  algebraicNumber,
  isAlgebraicNumber,
  algebraicIntegerQ,
  algebraicNumberDenominator,
  algebraicNumberNorm,
  algebraicNumberPolynomial,
  algebraicNumberTrace,
  algebraicUnitQ,
} from './algebraic-number.js';
export type { RationalCoeff, AlgebraicNumber, AlgebraicInput } from './algebraic-number.js';

export {
  numberFieldSignature,
  numberFieldIntegralBasis,
  numberFieldDiscriminant,
  numberFieldRootsOfUnity,
  numberFieldFundamentalUnits,
  numberFieldRegulator,
  numberFieldClassNumber,
  numberFieldNormRepresentatives,
} from './number-field.js';
export type { NumberFieldSpec } from './number-field.js';

export {
  cryptographicEllipticCurveNames,
  publicKey,
  privateKey,
  generateAsymmetricKeyPair,
  encrypt,
  decrypt,
  digitalSignature,
  verifyDigitalSignature,
} from './crypto.js';
export type {
  AsymmetricAlgorithm,
  CryptoHashAlgorithm,
  JsonWebKeyData,
  PublicKeyObject,
  PrivateKeyObject,
  AsymmetricKeyPair,
  GenerateAsymmetricKeyPairOptions,
  EncryptedObject,
  EncryptOptions,
  DigitalSignatureObject,
  DigitalSignatureOptions,
} from './crypto.js';
