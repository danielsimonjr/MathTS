// Load dependencies in their original order before the typed registrations.
import '@danielsimonjr/mathts-core';
import '@danielsimonjr/mathts-arithmetic/internal';
import '@danielsimonjr/mathts-matrix/internal';
import '../../shared/vector-transform.js';
import '../../wasm/poly/wasm-bridge.js';
import '../polynomial/ideal.js';
import '../factorization/index.js';
import '../factorization/integer-poly.js';
import '@danielsimonjr/mathts-core/factory-substrate';
import '../polynomial/render.js';
import '../polynomial/size-limits.js';
import '../expression-adapters/string-derivative.js';
import '../expression-adapters/call-rewrite.js';

export { variables, expand, collect } from './expressions.js';
export {
  polyval,
  polyadd,
  polymul,
  polyder,
  polynomialGCD,
  polynomialLCM,
  polynomialQuotient,
  polynomialRemainder,
  degree,
  coefficientList,
  discriminant,
  resultant,
  factor,
  cancel,
  together,
  apart,
} from './polynomial-cas.js';
export type {
  PolyValOptions,
  PolyDerOptions,
  PolyDerBinaryOptions,
  PolyDerQuotientResult,
} from './polynomial-cas.js';
export { differences } from './finite-differences.js';
