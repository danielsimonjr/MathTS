/**
 * Canonical elementary-function derivative rules for forward-mode automatic
 * differentiation. This is the single source of truth for the chain rules,
 * shared by the scalar {@link Dual} (core) and the tensor `DualTensor`
 * (autograd) so neither reinvents them.
 *
 * Each rule is a pair of pure `number → number` functions:
 *   - `primal(x)` — f(x)
 *   - `deriv(x, y)` — f′(x), given both x and the already-computed y = f(x),
 *     so output-reusing derivatives (exp, tanh, sqrt, cbrt, expm1) stay cheap.
 *
 * Keeping these as plain scalar functions (no `Dual`/`Tensor` allocation) is
 * what lets autograd's `Float64Array` element-wise loop stay allocation-free.
 * It is also the propagation path: a future accelerated `primal` in the
 * standard layer (WASM/SIMD batch kernels) can be swapped in here and every
 * consumer inherits the speedup without touching this contract.
 */

import { gammaNumber } from '../../kernels/number/probability.js';
import { sinPiScalar } from '../../kernels/number/trigonometry.js';

const TWO_OVER_SQRT_PI = 2 / Math.sqrt(Math.PI);
const ONE_OVER_SQRT_PI = 1 / Math.sqrt(Math.PI);
const DIGAMMA_BERNOULLI_COEFFS: readonly number[] = [
  1 / 12,
  -1 / 120,
  1 / 252,
  -1 / 240,
  1 / 132,
  -691 / 32760,
  1 / 12,
];

function cosPiReal(x: number): number {
  const a = Math.abs(x - 2 * Math.round(x / 2));
  if (a < 0.25) return Math.cos(Math.PI * a);
  if (a <= 0.75) return Math.sin(Math.PI * (0.5 - a));
  return -Math.cos(Math.PI * (1 - a));
}

function erfSeries(x: number): number {
  let sum = x;
  let term = x;
  const negX2 = -x * x;
  for (let n = 1; n < 80; n++) {
    term *= negX2 / n;
    const inc = term / (2 * n + 1);
    sum += inc;
    if (Math.abs(inc) <= Math.abs(sum) * 1e-17) break;
  }
  return TWO_OVER_SQRT_PI * sum;
}

function erfcContinuedFraction(x: number): number {
  const tiny = 1e-300;
  let f = x;
  let c = f;
  let d = 0;
  for (let i = 1; i <= 300; i++) {
    const ai = i / 2;
    d = x + ai * d;
    if (d === 0) d = tiny;
    d = 1 / d;
    c = x + ai / c;
    if (c === 0) c = tiny;
    const delta = c * d;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return (Math.exp(-x * x) * ONE_OVER_SQRT_PI) / f;
}

function erfReal(x: number): number {
  if (Number.isNaN(x)) return Number.NaN;
  if (!Number.isFinite(x)) return x > 0 ? 1 : -1;
  if (x === 0) return x;
  const a = Math.abs(x);
  const val = a < 1.0 ? erfSeries(a) : 1 - erfcContinuedFraction(a);
  return x < 0 ? -val : val;
}

function erfcReal(x: number): number {
  if (Number.isNaN(x)) return Number.NaN;
  if (!Number.isFinite(x)) return x > 0 ? 0 : 2;
  if (x < 0) return 2 - erfcReal(-x);
  if (x < 1.0) return 1 - erfSeries(x);
  return erfcContinuedFraction(x);
}

function digammaReal(x: number): number {
  if (Number.isNaN(x)) return Number.NaN;
  if (!Number.isFinite(x)) return x > 0 ? Number.POSITIVE_INFINITY : Number.NaN;
  if (x <= 0 && x === Math.floor(x)) return Number.NaN;
  if (x < 0) {
    return digammaReal(1 - x) + (Math.PI * cosPiReal(-x)) / sinPiScalar(-x);
  }
  let result = 0;
  let z = x;
  while (z < 8) {
    result -= 1 / z;
    z += 1;
  }
  result += Math.log(z) - 0.5 / z;
  const invZ2 = 1 / (z * z);
  let zPow = invZ2;
  for (const coeff of DIGAMMA_BERNOULLI_COEFFS) {
    result -= coeff * zPow;
    zPow *= invZ2;
  }
  return result;
}

/** A forward-mode derivative rule for a unary elementary function. */
export interface DualUnaryRule {
  /** f(x). */
  readonly primal: (x: number) => number;
  /** f′(x), given x and y = f(x) (y lets exp/tanh/sqrt/… avoid recomputation). */
  readonly deriv: (x: number, y: number) => number;
}

/**
 * The canonical table. Derivatives are stated in the cheapest exact form
 * (reusing y where that avoids a redundant transcendental call).
 */
export const DUAL_UNARY_RULES = {
  exp: { primal: Math.exp, deriv: (_x, y) => y },
  expm1: { primal: Math.expm1, deriv: (_x, y) => y + 1 },
  log: { primal: Math.log, deriv: (x) => 1 / x },
  log2: { primal: Math.log2, deriv: (x) => 1 / (x * Math.LN2) },
  log10: { primal: Math.log10, deriv: (x) => 1 / (x * Math.LN10) },
  log1p: { primal: Math.log1p, deriv: (x) => 1 / (1 + x) },
  sin: { primal: Math.sin, deriv: (x) => Math.cos(x) },
  cos: { primal: Math.cos, deriv: (x) => -Math.sin(x) },
  tan: { primal: Math.tan, deriv: (x) => 1 / (Math.cos(x) * Math.cos(x)) },
  asin: { primal: Math.asin, deriv: (x) => 1 / Math.sqrt(1 - x * x) },
  acos: { primal: Math.acos, deriv: (x) => -1 / Math.sqrt(1 - x * x) },
  atan: { primal: Math.atan, deriv: (x) => 1 / (1 + x * x) },
  sinh: { primal: Math.sinh, deriv: (x) => Math.cosh(x) },
  cosh: { primal: Math.cosh, deriv: (x) => Math.sinh(x) },
  tanh: { primal: Math.tanh, deriv: (_x, y) => 1 - y * y },
  asinh: { primal: Math.asinh, deriv: (x) => 1 / Math.sqrt(x * x + 1) },
  acosh: { primal: Math.acosh, deriv: (x) => 1 / Math.sqrt(x * x - 1) },
  atanh: { primal: Math.atanh, deriv: (x) => 1 / (1 - x * x) },
  sqrt: { primal: Math.sqrt, deriv: (_x, y) => 1 / (2 * y) },
  cbrt: { primal: Math.cbrt, deriv: (_x, y) => 1 / (3 * y * y) },
  square: { primal: (x) => x * x, deriv: (x) => 2 * x },
  cube: { primal: (x) => x * x * x, deriv: (x) => 3 * x * x },
  reciprocal: { primal: (x) => 1 / x, deriv: (x) => -1 / (x * x) },
  abs: { primal: Math.abs, deriv: (x) => Math.sign(x) },
  sign: { primal: Math.sign, deriv: () => 0 },
  erf: { primal: erfReal, deriv: (x) => TWO_OVER_SQRT_PI * Math.exp(-x * x) },
  erfc: { primal: erfcReal, deriv: (x) => -TWO_OVER_SQRT_PI * Math.exp(-x * x) },
  gamma: { primal: gammaNumber, deriv: (x, y) => y * digammaReal(x) },
} satisfies Record<string, DualUnaryRule>;

/** Name of a rule in {@link DUAL_UNARY_RULES}. */
export type DualUnaryRuleName = keyof typeof DUAL_UNARY_RULES;
