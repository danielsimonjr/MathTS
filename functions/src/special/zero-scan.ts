/**
 * Ordered positive zeros of an oscillating function by a sign scan and bracketed refinement.
 *
 * @packageDocumentation
 */

/** Refine a sign change on `[lo, hi]` to a zero with Brent's method (bracketed, superlinear). */
export function refineBracket(
  f: (x: number) => number,
  lo: number,
  hi: number,
  fLo: number,
  fHi: number
): number {
  let a = lo;
  let b = hi;
  let fa = fLo;
  let fb = fHi;
  let c = a;
  let fc = fa;
  let d = b - a;
  let e = d;
  for (let i = 0; i < 200; i++) {
    if (Math.abs(fc) < Math.abs(fb)) {
      a = b;
      b = c;
      c = a;
      fa = fb;
      fb = fc;
      fc = fa;
    }
    const tol = 2.2e-16 * Math.abs(b);
    const m = 0.5 * (c - b);
    if (Math.abs(m) <= tol || fb === 0) return b;
    if (Math.abs(e) >= tol && Math.abs(fa) > Math.abs(fb)) {
      const s = fb / fa;
      let p: number;
      let q: number;
      if (a === c) {
        p = 2 * m * s;
        q = 1 - s;
      } else {
        const r = fb / fc;
        const t = fa / fc;
        p = s * (2 * m * t * (t - r) - (b - a) * (r - 1));
        q = (t - 1) * (r - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      p = Math.abs(p);
      if (2 * p < Math.min(3 * m * q - Math.abs(tol * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = m;
        e = m;
      }
    } else {
      d = m;
      e = m;
    }
    a = b;
    fa = fb;
    b += Math.abs(d) > tol ? d : m > 0 ? tol : -tol;
    fb = f(b);
    if (fb > 0 === fc > 0) {
      c = a;
      fc = fa;
      d = b - a;
      e = d;
    }
  }
  return b;
}

/**
 * The zeros of `f` above `start`, in increasing order, until `done` says stop.
 *
 * `step` must be smaller than the least distance between two zeros of `f`, and `f(start)` must be
 * nonzero, so that each step holds at most one sign change.
 *
 * @param f - Continuous function
 * @param start - Where the scan starts (excluded)
 * @param step - Scan step
 * @param done - Called with the zeros so far and the left edge of the next step
 */
export function scanZeros(
  f: (x: number) => number,
  start: number,
  step: number,
  done: (zeros: readonly number[], x: number) => boolean
): number[] {
  const zeros: number[] = [];
  let x = start;
  let fx = f(x);
  while (!done(zeros, x)) {
    const next = x + step;
    let fNext = f(next);
    if (Number.isNaN(fNext) || Number.isNaN(fx)) {
      throw new RangeError(`the zero scan reached x = ${next}, where the function has no value`);
    }
    if (fNext === 0) {
      // Step past an exact zero, so that the next bracket starts with a sign.
      zeros.push(next);
      fNext = -fx;
    } else if (fNext > 0 !== fx > 0) {
      zeros.push(refineBracket(f, x, next, fx, fNext));
    }
    x = next;
    fx = fNext;
  }
  return zeros;
}
