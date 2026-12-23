/**
 * The analytic continuation of `pFq(a; b; z)`, `p = q + 1`, for a large `|z|`, where neither the
 * series nor its acceleration is of use.
 *
 * @packageDocumentation
 */

import {
  type Cx,
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxLgamma,
  cxLog,
  cxMul,
  cxNeg,
  cxScale,
  cxSub,
  isNonPosInt,
} from '@danielsimonjr/mathts-core/special';

/** Parts this much larger than the total cost more than about two digits. */
const MAX_CANCELLATION = 100;

/** `sum log Gamma(p + s) - sum log Gamma(q + s)`. */
function logGammaRatio(up: readonly Cx[], down: readonly Cx[], s: Cx): Cx {
  let out: Cx = { re: 0, im: 0 };
  for (const p of up) out = cxAdd(out, cxLgamma(cxAdd(p, s)));
  for (const q of down) out = cxSub(out, cxLgamma(cxAdd(q, s)));
  return out;
}

/**
 * The Barnes integral (DLMF 16.5.1) on the line left of 0 and close to the pole of the smallest
 * `a`, where its size is that of the result. It needs `Re a > 0` and `z` away from `(0, inf)`.
 */
function barnesIntegral(a: readonly Cx[], b: readonly Cx[], logZ: Cx): Cx | undefined {
  const smallest = Math.min(...a.map((p) => p.re));
  const decay = Math.PI - Math.abs(logZ.im);
  if (!(smallest > 0.02) || decay < 0.3) return undefined;
  const gap = Math.min(smallest / 2, 0.5, 2 / logZ.re);
  const step = gap / 6;
  const zero: Cx = { re: 0, im: 0 };
  const front = logGammaRatio(b, a, zero);
  let total = zero;
  let size = 0;
  for (const side of [1, -1]) {
    let quiet = 0;
    for (let k = side > 0 ? 0 : 1; quiet < 10; k++) {
      if (k > 20_000) return undefined;
      const s: Cx = { re: gap - smallest, im: side * k * step };
      const log = cxAdd(cxAdd(logGammaRatio(a, b, s), cxLgamma(cxNeg(s))), cxMul(s, logZ));
      const part = cxExp(cxAdd(front, log));
      total = cxAdd(total, part);
      const now = cxAbs(part);
      size += now;
      quiet = k * step > 2 && now <= 1e-18 * size ? quiet + 1 : 0;
    }
  }
  if (!(size <= MAX_CANCELLATION * cxAbs(total))) return undefined;
  return cxScale(total, step / (2 * Math.PI));
}

/** A sum with the size of its parts. */
interface Sum {
  total: Cx;
  size: number;
}

/** The sum of the `p` solutions `(-z)^(-a_k) (1 + O(1/z))` (DLMF 16.8.8), for distinct `a`. */
function connection(a: readonly Cx[], b: readonly Cx[], z: Cx, logZ: Cx): Sum {
  const inverse = cxDiv({ re: 1, im: 0 }, z);
  let total: Cx = { re: 0, im: 0 };
  let size = 0;
  for (let k = 0; k < a.length; k++) {
    const own = a[k];
    const others = a.filter((_, j) => j !== k);
    if (b.some((q) => isNonPosInt(cxSub(q, own), 1e-13))) continue;
    const front = cxAdd(
      logGammaRatio(b, others, { re: 0, im: 0 }),
      logGammaRatio(others, b, cxNeg(own))
    );
    const up = [own, ...b.map((q) => cxAdd(cxSub(own, q), { re: 1, im: 0 }))];
    const down = others.map((p) => cxAdd(cxSub(own, p), { re: 1, im: 0 }));
    let term = cxExp(cxSub(front, cxMul(own, logZ)));
    let sum = term;
    for (let n = 0; n < 400 && cxAbs(term) > 1e-17 * cxAbs(sum); n++) {
      const at: Cx = { re: n, im: 0 };
      for (const p of up) term = cxMul(term, cxAdd(p, at));
      for (const q of down) term = cxDiv(term, cxAdd(q, at));
      term = cxScale(cxMul(term, inverse), 1 / (n + 1));
      sum = cxAdd(sum, term);
    }
    total = cxAdd(total, sum);
    size += cxAbs(sum);
  }
  return { total, size };
}

/** Whether two members of `a` differ by nearly an integer, which gives logarithmic solutions. */
function isLogarithmic(a: readonly Cx[]): boolean {
  return a.some((p, i) =>
    a.slice(i + 1).some((q) => {
      const { re, im } = cxSub(p, q);
      return Math.hypot(re - Math.round(re), im) < 0.05;
    })
  );
}

/**
 * The radius of the circle for {@link meanOfConnections} on which all differences of two `a` stay
 * farthest from the integers.
 */
function circleSpacing(a: readonly Cx[], limit: number): number {
  let best = limit;
  let clearance = -1;
  for (let part = 1; part > 0.3; part -= 0.1) {
    const spacing = part * limit;
    let nearest = Infinity;
    for (let i = 0; i < a.length; i++) {
      for (let k = i + 1; k < a.length; k++) {
        const { re, im } = cxSub(a[k], a[i]);
        const radius = spacing * (k - i);
        for (const n of [Math.floor(re), Math.ceil(re)]) {
          nearest = Math.min(nearest, Math.abs(Math.hypot(re - n, im) - radius));
        }
      }
    }
    if (nearest > clearance) [best, clearance] = [spacing, nearest];
  }
  return best;
}

/**
 * The value at logarithmic parameters as the mean over a circle in the space of the `a`: `pFq` is
 * an entire function of them, and off the center the solutions are distinct.
 */
function meanOfConnections(a: readonly Cx[], b: readonly Cx[], z: Cx, logZ: Cx): Sum {
  const points = 64;
  const spacing = circleSpacing(a, Math.min(0.2, 2 / logZ.re));
  let total: Cx = { re: 0, im: 0 };
  let size = 0;
  for (let j = 0; j < points; j++) {
    const angle = (2 * Math.PI * j) / points;
    const shift: Cx = { re: spacing * Math.cos(angle), im: spacing * Math.sin(angle) };
    const moved = a.map((p, k) => cxAdd(p, cxScale(shift, k - (a.length - 1) / 2)));
    const at = connection(moved, b, z, logZ);
    total = cxAdd(total, cxScale(at.total, 1 / points));
    size += at.size / points;
  }
  return { total, size };
}

/**
 * `pFq(a; b; z)` with one upper parameter more than lower parameters, for `|z| >= 5` off the cut
 * `(1, inf)`.
 *
 * @param a - Upper parameters, no non-positive integer
 * @param b - Lower parameters, no non-positive integer
 * @param z - Argument
 * @returns The value, or undefined where all methods lose digits
 */
export function largeArgumentPFq(a: readonly Cx[], b: readonly Cx[], z: Cx): Cx | undefined {
  const logZ = cxLog(cxNeg(z));
  const isReliable = (sum: Sum): boolean => sum.size <= MAX_CANCELLATION * cxAbs(sum.total);
  if (!isLogarithmic(a)) {
    const sum = connection(a, b, z, logZ);
    if (isReliable(sum)) return sum.total;
  }
  const integral = barnesIntegral(a, b, logZ);
  if (integral !== undefined) return integral;
  const mean = meanOfConnections(a, b, z, logZ);
  return isReliable(mean) ? mean.total : undefined;
}
