/**
 * Real zeros of the Airy functions `Ai`, `Bi` and of their derivatives (DLMF section 9.9).
 *
 * @packageDocumentation
 */
import {
  airyAiPrimeScalar,
  airyAiScalar,
  airyBiPrimeScalar,
  airyBiScalar,
} from '@danielsimonjr/mathts-core/special';

/** Largest number of zeros of one call. */
const MAX_COUNT = 1_000_000;

/** Which of the four functions a zero belongs to. */
type AiryKind = 'ai' | 'aip' | 'bi' | 'bip';

/**
 * Asymptotic expansion of the k-th zero (DLMF 9.9.6-9.9.21): `-T(t)` for the functions and
 * `-U(t)` for the derivatives. The relative truncation error is below `100 / t^10`.
 */
function asymptoticZero(kind: AiryKind, k: number): number {
  const shift = { ai: 1, aip: 3, bi: 3, bip: 1 }[kind];
  const t = (3 * Math.PI * (4 * k - shift)) / 8;
  const v = 1 / (t * t);
  const series =
    kind === 'ai' || kind === 'bi'
      ? 1 + v * (5 / 48 + v * (-5 / 36 + v * (77125 / 82944 + v * (-108056875 / 6967296))))
      : 1 + v * (-7 / 48 + v * (35 / 288 + v * (-181223 / 207360 + v * (18683371 / 1244160))));
  return -Math.pow(t, 2 / 3) * series;
}

/** The k-th negative zero, refined by Newton steps with `f'' = x f` for the derivatives. */
function airyZero(kind: AiryKind, k: number): number {
  // The expansion is too rough for the first zero of Ai', which Newton's method would skip.
  let x = kind === 'aip' && k === 1 ? -1.0188 : asymptoticZero(kind, k);
  // From k = 40 on, the truncation error of the expansion is below one ulp.
  if (k >= 40) return x;
  for (let i = 0; i < 20; i++) {
    let step: number;
    if (kind === 'ai') step = airyAiScalar(x) / airyAiPrimeScalar(x);
    else if (kind === 'bi') step = airyBiScalar(x) / airyBiPrimeScalar(x);
    else if (kind === 'aip') step = airyAiPrimeScalar(x) / (x * airyAiScalar(x));
    else step = airyBiPrimeScalar(x) / (x * airyBiScalar(x));
    x -= step;
    if (Math.abs(step) <= 4e-16 * Math.abs(x)) break;
  }
  return x;
}

function checkCount(name: string, label: string, n: unknown): asserts n is number {
  if (typeof n !== 'number') {
    throw new TypeError(`${name}: ${label} must be a number, got ${typeof n}`);
  }
  if (!Number.isInteger(n) || n < 1 || n > MAX_COUNT) {
    throw new RangeError(`${name}: ${label} must be an integer from 1 to ${MAX_COUNT}, got ${n}`);
  }
}

/** Result of {@link aiZeros}. */
export interface AiZeros {
  /** The first zeros of `Ai`, from the one nearest to 0 on. */
  a: number[];
  /** The first zeros of `Ai'`. */
  ap: number[];
  /** `Ai` at the zeros `ap` of its derivative. */
  ai: number[];
  /** `Ai'` at the zeros `a`. */
  aip: number[];
}

/** Result of {@link biZeros}. */
export interface BiZeros {
  /** The first real zeros of `Bi`, from the one nearest to 0 on. */
  b: number[];
  /** The first real zeros of `Bi'`. */
  bp: number[];
  /** `Bi` at the zeros `bp` of its derivative. */
  bi: number[];
  /** `Bi'` at the zeros `b`. */
  bip: number[];
}

/** The integers `1..n`. */
function indices(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i + 1);
}

/**
 * First `nt` zeros of the Airy function `Ai` and of `Ai'`, with the values of the other one of the
 * pair there (`scipy.special.ai_zeros(nt)`, which returns the tuple `(a, ap, ai, aip)`).
 *
 * @param nt - Number of zeros
 *
 * @example
 * aiZeros(1).a // [-2.338107410459767]
 */
export function aiZeros(nt: number): AiZeros {
  checkCount('aiZeros', 'nt', nt);
  const a = indices(nt).map((k) => airyZero('ai', k));
  const ap = indices(nt).map((k) => airyZero('aip', k));
  return { a, ap, ai: ap.map(airyAiScalar), aip: a.map(airyAiPrimeScalar) };
}

/**
 * First `nt` real zeros of the Airy function `Bi` and of `Bi'`, with the values of the other one of
 * the pair there (`scipy.special.bi_zeros(nt)`, which returns the tuple `(b, bp, bi, bip)`).
 * (`Bi` also has complex zeros, which are not in the result.)
 *
 * @param nt - Number of zeros
 *
 * @example
 * biZeros(1).b // [-1.173713222709128]
 */
export function biZeros(nt: number): BiZeros {
  checkCount('biZeros', 'nt', nt);
  const b = indices(nt).map((k) => airyZero('bi', k));
  const bp = indices(nt).map((k) => airyZero('bip', k));
  return { b, bp, bi: bp.map(airyBiScalar), bip: b.map(airyBiPrimeScalar) };
}

/** The `k`-th zero below `below`: count the zeros at or above the bound, then add `k`. */
function zeroBelow(kind: AiryKind, name: string, k: number, below: number | undefined): number {
  if (below !== undefined && typeof below !== 'number') {
    throw new TypeError(`${name}: x0 must be a number, got ${typeof below}`);
  }
  if (Number.isNaN(k) || Number.isNaN(below)) return NaN;
  checkCount(name, 'k', k);
  if (below === undefined || below >= 0) return airyZero(kind, k);
  if (!Number.isFinite(below)) throw new RangeError(`${name}: x0 must be finite, got ${below}`);
  // The k-th zero is near -(3 pi (4k - shift) / 8)^(2/3); correct the guess by whole zeros.
  const shift = kind === 'ai' ? 1 : 3;
  let skip = Math.max(0, Math.floor(((8 * Math.pow(-below, 1.5)) / (3 * Math.PI) + shift) / 4) - 1);
  while (airyZero(kind, skip + 1) >= below) skip++;
  while (skip > 0 && airyZero(kind, skip) < below) skip--;
  return airyZero(kind, skip + k);
}

/**
 * The `k`-th zero of the Airy function `Ai` (Mathematica `AiryAiZero[k]`), or the `k`-th zero
 * below `x0` (`AiryAiZero[k, x0]`).
 *
 * @param k - Index of the zero, from 1
 * @param x0 - Optional upper bound of the zeros to count
 *
 * @example
 * AiryAiZero(1) // -2.338107410459767
 * AiryAiZero(1, -3) // -4.087949444130971
 */
export function AiryAiZero(k: number, x0?: number): number {
  return zeroBelow('ai', 'AiryAiZero', k, x0);
}

/**
 * The `k`-th real zero of the Airy function `Bi` (Mathematica `AiryBiZero[k]`), or the `k`-th real
 * zero below `x0` (`AiryBiZero[k, x0]`).
 *
 * @param k - Index of the zero, from 1
 * @param x0 - Optional upper bound of the zeros to count
 *
 * @example
 * AiryBiZero(1) // -1.173713222709128
 */
export function AiryBiZero(k: number, x0?: number): number {
  return zeroBelow('bi', 'AiryBiZero', k, x0);
}
