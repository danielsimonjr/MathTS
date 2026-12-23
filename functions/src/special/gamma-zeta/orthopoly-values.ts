/**
 * Values of the rescaled, shifted and generalized orthogonal polynomials of `scipy.special`
 * (`eval_*`), and the table of associated Legendre functions of all degrees and orders.
 *
 * The `eval*` functions accept numbers, `number[]` and `Float64Array` arguments in every position.
 * A real degree `n` that is not an integer uses the hypergeometric form of the function.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { cxAdd, cxMul, cxScale, cxSqrt, type Cx } from '@danielsimonjr/mathts-core/special';
import { realUfunc } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { chebyshevU, laguerreL } from '../../typed/special/orthogonal-polynomials.js';
import { hyp1f1, hyp2f1 } from '../integrals-and-elliptic/hypergeometric.js';
import { binomScalar } from './everyday-scalars.js';
import { jacobiP } from './polygamma-orthopoly.js';

/** Largest degree and order of {@link assocLegendrePAll}; the table has `(n + 1)(2m + 1)` cells. */
const MAX_TABLE_DEGREE = 10_000;

/** `T_n(x)` for a real degree: `cos(n arccos x)`, `cosh(n arccosh x)` for `x > 1`. */
function chebyshevTReal(n: number, x: number): number {
  if (Number.isNaN(n) || Number.isNaN(x) || !Number.isFinite(n)) return NaN;
  const m = Math.abs(n);
  if (Number.isInteger(m) && m <= 1000) {
    if (m === 0) return 1;
    let previous = 1;
    let current = x;
    for (let k = 1; k < m; k++) [previous, current] = [current, 2 * x * current - previous];
    return current;
  }
  if (Math.abs(x) <= 1) return Math.cos(m * Math.acos(x));
  if (x > 1) return Math.cosh(m * Math.acosh(x));
  if (!Number.isInteger(m)) return NaN;
  return (m % 2 === 0 ? 1 : -1) * Math.cosh(m * Math.acosh(-x));
}

function chebyshevUReal(n: number, x: number): number {
  return Number(chebyshevU(n, x));
}

function legendreReal(n: number, x: number): number {
  if (!Number.isFinite(n) || Number.isNaN(x)) return NaN;
  const degree = n < -0.5 ? -n - 1 : n; // P_{-n-1} = P_n
  if (Number.isInteger(degree)) return jacobiP(degree, 0, 0, x);
  if (x <= -1) return x === -1 ? Infinity * Math.sign(Math.sin(degree * Math.PI)) * -1 : NaN;
  return realPart(hyp2f1(-degree, degree + 1, 1, (1 - x) / 2));
}

/** The real value of a hypergeometric function that is real on the used argument range. */
function realPart(value: number | Complex): number {
  return typeof value === 'number' ? value : value.re;
}

/**
 * Rescaled Chebyshev polynomial of the first kind `C_n(x) = 2 T_n(x / 2)`
 * (`scipy.special.eval_chebyc(n, x)`).
 *
 * @example
 * evalChebyc(3, 5) // 5^3 - 3 * 5 = 110
 */
export const evalChebyc = /* @__PURE__ */ realUfunc(
  'evalChebyc',
  (n: number, x: number): number => 2 * chebyshevTReal(n, x / 2)
);

/**
 * Rescaled Chebyshev polynomial of the second kind `S_n(x) = U_n(x / 2)`
 * (`scipy.special.eval_chebys(n, x)`).
 *
 * @example
 * evalChebys(3, 5) // 5^3 - 2 * 5 = 115
 */
export const evalChebys = /* @__PURE__ */ realUfunc('evalChebys', (n: number, x: number): number =>
  chebyshevUReal(n, x / 2)
);

/**
 * Shifted Chebyshev polynomial of the first kind `T*_n(x) = T_n(2x - 1)`
 * (`scipy.special.eval_sh_chebyt(n, x)`).
 *
 * @example
 * evalShChebyt(2, 0.25) // T_2(-0.5) = -0.5
 */
export const evalShChebyt = /* @__PURE__ */ realUfunc(
  'evalShChebyt',
  (n: number, x: number): number => chebyshevTReal(n, 2 * x - 1)
);

/**
 * Shifted Chebyshev polynomial of the second kind `U*_n(x) = U_n(2x - 1)`
 * (`scipy.special.eval_sh_chebyu(n, x)`).
 *
 * @example
 * evalShChebyu(2, 0.25) // U_2(-0.5) = 0
 */
export const evalShChebyu = /* @__PURE__ */ realUfunc(
  'evalShChebyu',
  (n: number, x: number): number => chebyshevUReal(n, 2 * x - 1)
);

/**
 * Shifted Legendre polynomial `P*_n(x) = P_n(2x - 1)` (`scipy.special.eval_sh_legendre(n, x)`).
 *
 * @example
 * evalShLegendre(2, 0.25) // P_2(-0.5) = -0.125
 */
export const evalShLegendre = /* @__PURE__ */ realUfunc(
  'evalShLegendre',
  (n: number, x: number): number => legendreReal(n, 2 * x - 1)
);

/**
 * Shifted Jacobi polynomial
 * `G_n^(p,q)(x) = P_n^(p-q, q-1)(2x - 1) / binom(2n + p - 1, n)`
 * (`scipy.special.eval_sh_jacobi(n, p, q, x)`), which is monic for an integer `n`.
 *
 * @example
 * evalShJacobi(1, 3, 2, 0.5) // 0.5 - q / (p + 1) = 0
 */
export const evalShJacobi = /* @__PURE__ */ realUfunc(
  'evalShJacobi',
  (n: number, p: number, q: number, x: number): number => {
    if (![n, p, q, x].every((v) => Number.isFinite(v)) || n < 0) return NaN;
    const scale = binomScalar(2 * n + p - 1, n);
    if (Number.isInteger(n)) return jacobiP(n, p - q, q - 1, 2 * x - 1) / scale;
    if (x < 0) return NaN;
    const lead = binomScalar(n + p - q, n);
    return (lead / scale) * realPart(hyp2f1(-n, n + p, p - q + 1, 1 - x));
  }
);

/**
 * Generalized Laguerre polynomial `L_n^(alpha)(x)`
 * (`scipy.special.eval_genlaguerre(n, alpha, x)`). A non-integer `n` gives the Laguerre function
 * `binom(n + alpha, n) 1F1(-n; alpha + 1; x)`.
 *
 * @example
 * evalGenlaguerre(2, 1, 0.5) // 1.625
 */
export const evalGenlaguerre = /* @__PURE__ */ realUfunc(
  'evalGenlaguerre',
  (n: number, alpha: number, x: number): number => {
    if (![n, alpha, x].every((v) => Number.isFinite(v))) return NaN;
    if (Number.isInteger(n)) return n < 0 ? 0 : Number(laguerreL(n, alpha, x));
    return binomScalar(n + alpha, n) * hyp1f1(-n, alpha + 1, x);
  }
);

/**
 * Generalized (associated) Laguerre polynomial `L_n^(k)(x)` with the argument order of
 * `scipy.special.assoc_laguerre(x, n, k = 0)`.
 *
 * @example
 * assocLaguerre(0.5, 2, 1) // 1.625
 */
export const assocLaguerre = /* @__PURE__ */ realUfunc(
  'assocLaguerre',
  (x: number, n: number, k: number = 0): number => evalGenlaguerre(n, k, x),
  3
);

/**
 * Probabilists' Hermite polynomial `He_n(x)`, with `He_{n+1} = x He_n - n He_{n-1}`
 * (`scipy.special.eval_hermitenorm(n, x)`). `n` must be a non-negative integer.
 *
 * @example
 * evalHermitenorm(3, 2) // 2^3 - 3 * 2 = 2
 */
export const evalHermitenorm = /* @__PURE__ */ realUfunc(
  'evalHermitenorm',
  (n: number, x: number): number => {
    if (Number.isNaN(n) || Number.isNaN(x)) return NaN;
    if (!Number.isInteger(n) || n < 0 || n > 1e9) {
      throw new RangeError(`evalHermitenorm: n must be an integer from 0 to 1e9, got ${n}`);
    }
    if (n === 0) return 1;
    if (!Number.isFinite(x)) return x > 0 || n % 2 === 0 ? Infinity : -Infinity;
    let previous = 1;
    let current = x;
    for (let k = 1; k < n && Number.isFinite(current); k++) {
      [previous, current] = [current, x * current - k * previous];
    }
    return current;
  }
);

// =============================================================================
// Associated Legendre functions of all degrees and orders
// =============================================================================

/** Options of {@link assocLegendrePAll}. */
export interface AssocLegendrePAllOptions {
  /**
   * `2` (default): type 2, `(-1)^m (1 - z^2)^(m/2) d^m P_n / dz^m`, real for `-1 <= z <= 1`.
   * `3`: type 3, `(z^2 - 1)^(m/2) d^m P_n / dz^m`, real for `z >= 1`.
   */
  branchCut?: 2 | 3;
  /** Multiply by `sqrt((2n + 1)/2 (n - m)! / (n + m)!)`. Default `false`. */
  norm?: boolean;
  /** Number of derivatives with respect to `z` to add to the result. Default 0. */
  diffN?: 0 | 1 | 2;
}

const ONE: Cx = { re: 1, im: 0 };
const NOTHING: Cx = { re: 0, im: 0 };

/** Product that treats an exact zero factor as zero, also against an infinite factor. */
function mulZeroSafe(a: Cx, b: Cx): Cx {
  if ((a.re === 0 && a.im === 0) || (b.re === 0 && b.im === 0)) return NOTHING;
  // A real factor is applied directly: a complex product with Infinity gives NaN parts.
  if (a.im === 0) return { re: a.re * b.re, im: b.im === 0 ? 0 : a.re * b.im };
  if (b.im === 0) return { re: a.re * b.re, im: a.im * b.re };
  return cxMul(a, b);
}

/** `w^p` for an integer `p`, also negative. */
function intPower(w: Cx, p: number): Cx {
  let result = ONE;
  for (let i = 0; i < Math.abs(p); i++) result = cxMul(result, w);
  if (p >= 0) return result;
  if (w.im === 0) return { re: 1 / result.re, im: 0 };
  const d = result.re * result.re + result.im * result.im;
  return { re: result.re / d, im: -result.im / d };
}

/**
 * Values and derivatives of `P_n^m` for one order `m >= 0` and all degrees `m..nMax`.
 *
 * `P_n^m = w^m q_n(z)` with `w^2 = -s (1 - z^2)`, `s = -1` for type 2 and `s = 1` for type 3. The
 * polynomial `q_n` and its derivatives stay finite at `z = +-1`; only the power of `w` is singular.
 */
function legendreColumn(
  z: Cx,
  w: Cx,
  s: 1 | -1,
  m: number,
  nMax: number,
  norm: boolean,
  diffN: number
): Cx[][] {
  let start = norm ? Math.SQRT1_2 : 1;
  for (let k = 1; k <= m; k++) start *= norm ? Math.sqrt((2 * k + 1) / (2 * k)) : 2 * k - 1;
  if (s === -1 && m % 2 === 1) start = -start;
  // d w^m / dz = m s z w^(m-2); d^2 w^m / dz^2 = m s w^(m-4) ((m - 2) s z^2 + w^2)
  const w0 = intPower(w, m);
  const w1 = m === 0 ? NOTHING : cxScale(mulZeroSafe(z, intPower(w, m - 2)), m * s);
  const inner = cxAdd(cxScale(cxMul(z, z), (m - 2) * s), cxMul(w, w));
  const w2 =
    m === 0
      ? NOTHING
      : m === 2
        ? { re: 2 * s, im: 0 }
        : cxScale(mulZeroSafe(inner, intPower(w, m - 4)), m * s);
  const rows: Cx[][] = [];
  let previous = [NOTHING, NOTHING, NOTHING];
  let current: Cx[] = [{ re: start, im: 0 }, NOTHING, NOTHING];
  for (let n = m; n <= nMax; n++) {
    const [q0, q1, q2] = current;
    const row = [mulZeroSafe(w0, q0)];
    if (diffN >= 1) row.push(cxAdd(mulZeroSafe(w1, q0), mulZeroSafe(w0, q1)));
    if (diffN >= 2) {
      row.push(
        cxAdd(cxAdd(mulZeroSafe(w2, q0), cxScale(mulZeroSafe(w1, q1), 2)), mulZeroSafe(w0, q2))
      );
    }
    rows.push(row);
    const denominator = norm ? Math.sqrt((n + 1 - m) * (n + 1 + m)) : n + 1 - m;
    const a = norm ? Math.sqrt((2 * n + 1) * (2 * n + 3)) / denominator : (2 * n + 1) / denominator;
    const b = norm
      ? Math.sqrt(((2 * n + 3) * (n - m) * (n + m)) / Math.max(1, 2 * n - 1)) / denominator
      : (n + m) / denominator;
    const next = [
      cxAdd(cxScale(cxMul(z, q0), a), cxScale(previous[0], -b)),
      cxAdd(cxScale(cxAdd(q0, cxMul(z, q1)), a), cxScale(previous[1], -b)),
      cxAdd(cxScale(cxAdd(cxScale(q1, 2), cxMul(z, q2)), a), cxScale(previous[2], -b)),
    ];
    previous = current;
    current = next;
  }
  return rows;
}

/**
 * All associated Legendre functions `P_j^i(z)` with degree `0 <= j <= n` and order
 * `-m <= i <= m` (`scipy.special.assoc_legendre_p_all(n, m, z)`).
 *
 * `result[d][j][i + m]` is the `d`-th derivative of `P_j^i` at `z`; `d` runs from 0 to `diffN`.
 * (SciPy stores the order `i < 0` at the end of the last axis instead.) An order above the degree
 * gives 0.
 *
 * A real `z` gives numbers, and NaN where the function is complex: `|z| > 1` for type 2 and
 * `z < 1` for type 3 with an odd order. A `Complex` `z` gives `Complex` values.
 *
 * @param n - Largest degree
 * @param m - Largest order
 * @param z - Argument
 * @param options - See {@link AssocLegendrePAllOptions}
 *
 * @example
 * const p = assocLegendrePAll(2, 1, 0.3);
 * p[0][2][1 + 1] // P_2^1(0.3) = -0.8585452812752512
 */
export function assocLegendrePAll(
  n: number,
  m: number,
  z: number,
  options?: AssocLegendrePAllOptions
): number[][][];
export function assocLegendrePAll(
  n: number,
  m: number,
  z: Complex,
  options?: AssocLegendrePAllOptions
): Complex[][][];
export function assocLegendrePAll(
  n: number,
  m: number,
  z: number | Complex,
  options: AssocLegendrePAllOptions = {}
): number[][][] | Complex[][][] {
  const { branchCut = 2, norm = false, diffN = 0 } = options;
  for (const [label, value] of [
    ['n', n],
    ['m', m],
  ] as const) {
    if (!Number.isInteger(value) || value < 0 || value > MAX_TABLE_DEGREE) {
      throw new RangeError(
        `assocLegendrePAll: ${label} must be an integer from 0 to ${MAX_TABLE_DEGREE}, got ${value}`
      );
    }
  }
  if (branchCut !== 2 && branchCut !== 3) {
    throw new RangeError(`assocLegendrePAll: branchCut must be 2 or 3, got ${String(branchCut)}`);
  }
  if (typeof norm !== 'boolean') {
    throw new TypeError('assocLegendrePAll: norm must be a boolean');
  }
  if (diffN !== 0 && diffN !== 1 && diffN !== 2) {
    throw new RangeError(`assocLegendrePAll: diffN must be 0, 1 or 2, got ${String(diffN)}`);
  }
  const real = typeof z === 'number';
  if (!real && !isComplex(z)) {
    throw new TypeError(`assocLegendrePAll: z must be a number or Complex, got ${typeof z}`);
  }
  const zc: Cx = real ? { re: z, im: 0 } : { re: z.re, im: z.im };
  const s = branchCut === 2 ? -1 : 1;
  const minusOne = { re: zc.re - 1, im: zc.im };
  const plusOne = { re: zc.re + 1, im: zc.im };
  const oneMinus = { re: 1 - zc.re, im: 0 - zc.im };
  const w =
    branchCut === 2
      ? cxMul(cxSqrt(oneMinus), cxSqrt(plusOne))
      : cxMul(cxSqrt(minusOne), cxSqrt(plusOne));
  const complexRoot = real && (branchCut === 2 ? Math.abs(z) > 1 : z < 1);
  const table = Array.from({ length: diffN + 1 }, () =>
    Array.from({ length: n + 1 }, () => new Array<Cx>(2 * m + 1).fill(NOTHING))
  );
  for (let order = 0; order <= Math.min(m, n); order++) {
    const rows = legendreColumn(zc, w, s, order, n, norm, diffN);
    let ratio = 1;
    for (let k = 1 - order; k <= order; k++) ratio /= norm ? 1 : k + order;
    for (const [offset, row] of rows.entries()) {
      const degree = order + offset;
      for (const [d, value] of row.entries()) {
        const cell = complexRoot && order > 0 ? { re: NaN, im: NaN } : value;
        table[d][degree][m + order] = cell;
        if (order === 0) continue;
        const sign = s === -1 && order % 2 === 1 ? -1 : 1;
        table[d][degree][m - order] = cxScale(cell, sign * ratio);
      }
      // (n - m)! / (n + m)! from degree n to n + 1
      if (!norm) ratio *= (degree + 1 - order) / (degree + 1 + order);
    }
  }
  return real
    ? table.map((degrees) => degrees.map((orders) => orders.map((c) => c.re + 0)))
    : table.map((degrees) => degrees.map((orders) => orders.map((c) => new Complex(c.re, c.im))));
}
