import { type f64 } from './arithmetic-helpers.js';
import { type PublicSinh, type PublicCosh, type PublicTanh } from '../overloads.generated.js';
import {
  f64Unary,
  f64UnaryDispatched,
  unaryCollection,
  fractionAsNumberRow,
} from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped, Complex, BigNumber } from '@danielsimonjr/mathts-core';

// =============================================================================
// Hyperbolic Functions
// =============================================================================

/**
 * Hyperbolic sine
 */
export const sinh = mathTyped('sinh', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.sinh(a),
  Complex: (a: Complex): Complex => a.sinh(),
  BigNumber: (a: BigNumber): BigNumber => a.sinh(),

  // Float64Array sinh (synchronous)
  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'sinh', (x) => Math.sinh(x)),
  'Array | Matrix': unaryCollection({ real: Math.sinh, wasmKernel: 'sinh' }),
}) as PublicSinh;

/**
 * Hyperbolic cosine
 */
export const cosh = mathTyped('cosh', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.cosh(a),
  Complex: (a: Complex): Complex => a.cosh(),
  BigNumber: (a: BigNumber): BigNumber => a.cosh(),

  // Float64Array cosh (synchronous)
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, (x) => Math.cosh(x)),
  'Array | Matrix': unaryCollection({ real: Math.cosh }),
}) as PublicCosh;

/**
 * Hyperbolic tangent
 */
export const tanh = mathTyped('tanh', {
  // A Fraction takes the number row (#1872; before, the Complex row).
  ...fractionAsNumberRow(),
  number: (a: f64): f64 => Math.tanh(a),
  Complex: (a: Complex): Complex => a.tanh(),
  BigNumber: (a: BigNumber): BigNumber => a.tanh(),

  // Float64Array tanh (synchronous)
  Float64Array: (a: Float64Array): Float64Array =>
    f64UnaryDispatched(a, 'tanh', (x) => Math.tanh(x)),
  'Array | Matrix': unaryCollection({ real: Math.tanh, wasmKernel: 'tanh' }),
}) as PublicTanh;
