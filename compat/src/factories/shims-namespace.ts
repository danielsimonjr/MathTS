/**
 * The `shims` namespace of the compat root: the mathjs-compatible functions as one
 * object (`import { shims } from '@danielsimonjr/mathts-compat'`).
 *
 * Its arithmetic members are the named exports, which are the functions of the default
 * compat instance, built from the mathjs 15.3.0 factories (#1787, #1853); they used to
 * be the earlier hand-written shims, which dispatched differently. The other members are
 * those of `shims.ts`.
 *
 * @packageDocumentation
 */
import type { PublicSin } from '@danielsimonjr/mathts-functions';
import * as base from './shims.js';
import type { CompatDotMultiply, CompatNamespaceAdd } from '../types/compat-arithmetic-types.js';
import {
  abs,
  add,
  ceil,
  divide,
  dotMultiply,
  exp,
  fix,
  floor,
  gcd,
  invmod,
  lcm,
  log,
  multiply,
  pow,
  round,
  sqrt,
  subtract,
} from './named-dispatch-exports.js';

const namespace = {
  // Type creation
  complex: base.complex,
  fraction: base.fraction,
  bignumber: base.bignumber,
  matrix: base.matrix,
  sparse: base.sparse,

  // Arithmetic
  add,
  subtract,
  multiply,
  divide,
  pow,
  isPositive: base.isPositive,
  isNegative: base.isNegative,
  isInteger: base.isInteger,
  isPrime: base.isPrime,
  isZero: base.isZero,
  fix,
  sqrt,
  abs,
  exp,
  log,

  // Trigonometry
  sin: base.sin,
  cos: base.cos,
  tan: base.tan,
  asin: base.asin,
  acos: base.acos,
  atan: base.atan,
  atan2: base.atan2,

  // Statistics
  sum: base.sum,
  mean: base.mean,
  std: base.std,
  variance: base.variance,
  min: base.min,
  max: base.max,

  // Number theory
  gcd,
  lcm,
  invmod,

  // Rounding
  round,
  floor,
  ceil,

  // Complex-specific
  conj: base.conj,
  re: base.re,
  im: base.im,
  arg: base.arg,

  // Matrix-specific
  transpose: base.transpose,
  det: base.det,
  identity: base.identity,
  zeros: base.zeros,
  ones: base.ones,
  size: base.size,

  // Type checking
  isComplex: base.isComplex_,
  isFraction: base.isFraction_,
  isBigNumber: base.isBigNumber_,
  isNumber: base.isNumber_,
  isMatrix: base.isMatrix,

  // Constants
  i: base.i,
  pi: base.pi,
  e: base.e,
  phi: base.phi,
  tau: base.tau,
  LN2: base.LN2,
  LN10: base.LN10,
  LOG2E: base.LOG2E,
  LOG10E: base.LOG10E,
  SQRT2: base.SQRT2,
  SQRT1_2: base.SQRT1_2,
  Infinity: base.Infinity_,
  NaN: base.NaN_,
};

export const shims: Omit<typeof namespace, 'add' | 'sin'> & {
  add: CompatNamespaceAdd;
  sin: PublicSin;
  dotMultiply: CompatDotMultiply;
} = { ...namespace, dotMultiply };
