import { assertOptCallable, assertOptFiniteScalar, assertKnownOptions } from './validation.js';
/** Golden ratio `(1 + sqrt(5)) / 2 ≈ 1.618034`. */
const GOLDEN_RATIO = 1.618034;

/** Options for {@link bracket}. */
export interface BracketOptions {
  /** Maximum magnification limit for parabolic extrapolation (default 110.0). */
  growLimit?: number;
  /** Maximum number of bracketing iterations (default 1000). */
  maxiter?: number;
}

/** Result of {@link bracket}. */
export interface BracketResult {
  /** Left endpoint of the bracket. */
  xa: number;
  /** Interior point with `fb <= fa` and `fb <= fc`. */
  xb: number;
  /** Right endpoint of the bracket. */
  xc: number;
  /** Function value at `xa`. */
  fa: number;
  /** Function value at `xb`. */
  fb: number;
  /** Function value at `xc`. */
  fc: number;
  /** Number of objective evaluations performed. */
  funcCalls: number;
}

const BRACKET_ALLOWED = new Set(['growLimit', 'maxiter']);

/**
 * Bracket a local minimum of a scalar function `f` downhill from `(xa, xb)`,
 * matching `scipy.optimize.bracket`.
 *
 * Returns three points `(xa, xb, xc)` such that `xb` lies strictly between `xa`
 * and `xc` and `fb <= fa`, `fb <= fc`.
 *
 * @param f - Scalar objective function.
 * @param xa - First initial guess (default `0`).
 * @param xb - Second initial guess (default `1`).
 * @param opts - Optional `growLimit` and `maxiter`.
 * @returns Bracket endpoints, function values, and evaluation count.
 */
export function bracket(
  f: (x: number) => number,
  xa = 0.0,
  xb = 1.0,
  opts: BracketOptions = {}
): BracketResult {
  assertOptCallable('bracket', f, 'f');
  assertOptFiniteScalar('bracket', xa, 'xa');
  assertOptFiniteScalar('bracket', xb, 'xb');
  assertKnownOptions('bracket', opts, BRACKET_ALLOWED);

  const growLimit = opts.growLimit ?? 110.0;
  const maxiter = opts.maxiter ?? 1000;
  const verySmall = 1e-21;

  let a = xa;
  let b = xb;
  let fa = f(a);
  let fb = f(b);
  let funcCalls = 2;

  if (fa < fb) {
    [a, b] = [b, a];
    [fa, fb] = [fb, fa];
  }

  let c = b + GOLDEN_RATIO * (b - a);
  let fc = f(c);
  funcCalls++;

  let iter = 0;
  while (fc < fb) {
    const tmp1 = (b - a) * (fb - fc);
    const tmp2 = (b - c) * (fb - fa);
    const val = tmp2 - tmp1;
    const denom = Math.abs(val) < verySmall ? 2.0 * verySmall : 2.0 * val;
    let w = b - ((b - c) * tmp2 - (b - a) * tmp1) / denom;
    const wlim = b + growLimit * (c - b);

    if (iter > maxiter) {
      throw new RangeError('bracket: exceeded maximum iterations without bracketing a minimum');
    }
    iter++;

    let fw: number;
    if ((w - c) * (b - w) > 0.0) {
      fw = f(w);
      funcCalls++;
      if (fw < fc) {
        a = b;
        b = w;
        fa = fb;
        fb = fw;
        return { xa: a, xb: b, xc: c, fa, fb, fc, funcCalls };
      } else if (fw > fb) {
        c = w;
        fc = fw;
        return { xa: a, xb: b, xc: c, fa, fb, fc, funcCalls };
      }
      w = c + GOLDEN_RATIO * (c - b);
      fw = f(w);
      funcCalls++;
    } else if ((w - wlim) * (wlim - c) >= 0.0) {
      w = wlim;
      fw = f(w);
      funcCalls++;
    } else if ((w - wlim) * (c - w) > 0.0) {
      fw = f(w);
      funcCalls++;
      if (fw < fc) {
        b = c;
        c = w;
        w = c + GOLDEN_RATIO * (c - b);
        fb = fc;
        fc = fw;
        fw = f(w);
        funcCalls++;
      }
    } else {
      w = c + GOLDEN_RATIO * (c - b);
      fw = f(w);
      funcCalls++;
    }

    a = b;
    b = c;
    c = w;
    fa = fb;
    fb = fc;
    fc = fw;
  }

  return { xa: a, xb: b, xc: c, fa, fb, fc, funcCalls };
}
