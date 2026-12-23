/**
 * Carlson's symmetric elliptic integrals: `RG` and the complete cases `RE`, `RK`, `RM`, for real
 * and complex arguments (DLMF chapter 19; B. C. Carlson, Numer. Algorithms 10 (1995) 13-26).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxLog,
  cxMul,
  cxScale,
  cxSqrt,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { cxArgument, fromCx, isFiniteCx } from '../scalar-or-complex.js';

const ZERO: Cx = { re: 0, im: 0 };
const ONE: Cx = { re: 1, im: 0 };
const NOT_A_NUMBER: Cx = { re: NaN, im: NaN };
/** Largest number of duplication steps; each one divides the spread of the arguments by 4. */
const MAX_STEPS = 600;

function isZero(z: Cx): boolean {
  return z.re === 0 && z.im === 0;
}

/** Sum of real multiples of complex numbers. */
function combine(...terms: readonly (readonly [number, Cx])[]): Cx {
  let re = 0;
  let im = 0;
  for (const [w, z] of terms) {
    re += w * z.re;
    im += w * z.im;
  }
  return { re, im };
}

function spread(mean: Cx, ...values: Cx[]): number {
  return Math.max(...values.map((v) => cxAbs(cxSub(mean, v)))) / cxAbs(mean);
}

/** `RF(x, y, z)` for arguments in the plane cut along the negative axis; at most one is 0. */
export function carlsonRFCx(x0: Cx, y0: Cx, z0: Cx): Cx {
  let [x, y, z] = [x0, y0, z0];
  if (!isFiniteCx(x) || !isFiniteCx(y) || !isFiniteCx(z)) return NOT_A_NUMBER;
  if ([x, y, z].filter(isZero).length > 1) return { re: Infinity, im: 0 };
  let mean = combine([1 / 3, x], [1 / 3, y], [1 / 3, z]);
  for (let i = 0; i < MAX_STEPS && !(spread(mean, x, y, z) < 2e-3); i++) {
    const [sx, sy, sz] = [cxSqrt(x), cxSqrt(y), cxSqrt(z)];
    const lambda = cxAdd(cxMul(sx, cxAdd(sy, sz)), cxMul(sy, sz));
    x = combine([0.25, x], [0.25, lambda]);
    y = combine([0.25, y], [0.25, lambda]);
    z = combine([0.25, z], [0.25, lambda]);
    mean = combine([1 / 3, x], [1 / 3, y], [1 / 3, z]);
  }
  const u = cxDiv(cxSub(mean, x), mean);
  const v = cxDiv(cxSub(mean, y), mean);
  const w = combine([-1, u], [-1, v]);
  const e2 = cxSub(cxMul(u, v), cxMul(w, w));
  const e3 = cxMul(cxMul(u, v), w);
  const series = combine(
    [1, ONE],
    [-1 / 10, e2],
    [1 / 14, e3],
    [1 / 24, cxMul(e2, e2)],
    [-3 / 44, cxMul(e2, e3)],
    [-5 / 208, cxMul(e2, cxMul(e2, e2))],
    [3 / 104, cxMul(e3, e3)],
    [1 / 16, cxMul(cxMul(e2, e2), e3)]
  );
  return cxDiv(series, cxSqrt(mean));
}

/** The common tail of `RD` and `RJ` (DLMF 19.36.2). */
function thirdKindSeries(e2: Cx, e3: Cx, e4: Cx, e5: Cx): Cx {
  const e22 = cxMul(e2, e2);
  return combine(
    [1, ONE],
    [-3 / 14, e2],
    [1 / 6, e3],
    [9 / 88, e22],
    [-3 / 22, e4],
    [-9 / 52, cxMul(e2, e3)],
    [3 / 26, e5],
    [-1 / 16, cxMul(e2, e22)],
    [3 / 40, cxMul(e3, e3)],
    [3 / 20, cxMul(e2, e4)],
    [45 / 272, cxMul(e22, e3)],
    [-9 / 68, cxAdd(cxMul(e3, e4), cxMul(e2, e5))]
  );
}

/** `RD(x, y, z)`: symmetric in `x` and `y`, of which at most one is 0; `z` is not 0. */
function carlsonRDCx(x0: Cx, y0: Cx, z0: Cx): Cx {
  let [x, y, z] = [x0, y0, z0];
  let mean = combine([1 / 5, x], [1 / 5, y], [3 / 5, z]);
  let sum = ZERO;
  let scale = 1;
  for (let i = 0; i < MAX_STEPS && !(spread(mean, x, y, z) < 1.5e-3); i++) {
    const [sx, sy, sz] = [cxSqrt(x), cxSqrt(y), cxSqrt(z)];
    const lambda = cxAdd(cxMul(sx, cxAdd(sy, sz)), cxMul(sy, sz));
    sum = cxAdd(sum, cxDiv({ re: scale, im: 0 }, cxMul(sz, cxAdd(z, lambda))));
    scale /= 4;
    x = combine([0.25, x], [0.25, lambda]);
    y = combine([0.25, y], [0.25, lambda]);
    z = combine([0.25, z], [0.25, lambda]);
    mean = combine([1 / 5, x], [1 / 5, y], [3 / 5, z]);
  }
  const u = cxDiv(cxSub(mean, x), mean);
  const v = cxDiv(cxSub(mean, y), mean);
  const w = combine([-1 / 3, u], [-1 / 3, v]);
  const uv = cxMul(u, v);
  const w2 = cxMul(w, w);
  const series = thirdKindSeries(
    combine([1, uv], [-6, w2]),
    cxMul(combine([3, uv], [-8, w2]), w),
    cxMul(cxScale(cxSub(uv, w2), 3), w2),
    cxMul(uv, cxMul(w2, w))
  );
  return combine([3, sum], [scale, cxDiv(series, cxMul(mean, cxSqrt(mean)))]);
}

/** `RC(1, 1 + e) = atan(sqrt e) / sqrt e`. */
function carlsonRCNearOne(e: Cx): Cx {
  if (cxAbs(e) < 0.05) {
    let sum = ZERO;
    for (let k = 12; k >= 0; k--) {
      sum = cxAdd(cxScale(cxMul(sum, e), -1), { re: 1 / (2 * k + 1), im: 0 });
    }
    return sum;
  }
  const s = cxSqrt(e);
  const i: Cx = { re: 0, im: 1 };
  const quotient = cxDiv(cxAdd(ONE, cxMul(i, s)), cxSub(ONE, cxMul(i, s)));
  return cxDiv(cxLog(quotient), cxMul({ re: 0, im: 2 }, s));
}

/**
 * `RJ(x, y, z, p)` for arguments with a non-negative real part (at most one of `x`, `y`, `z` is 0)
 * and a `p` with a positive one, or for real `x, y, z >= 0` and any `p` off the negative axis.
 */
function carlsonRJCx(x0: Cx, y0: Cx, z0: Cx, p0: Cx): Cx {
  let [x, y, z, p] = [x0, y0, z0, p0];
  let mean = combine([1 / 5, x], [1 / 5, y], [1 / 5, z], [2 / 5, p]);
  const delta = cxMul(cxSub(p, x), cxMul(cxSub(p, y), cxSub(p, z)));
  let sum = ZERO;
  let scale = 1;
  for (let i = 0; i < MAX_STEPS && !(spread(mean, x, y, z, p) < 1.5e-3); i++) {
    const [sx, sy, sz, sp] = [cxSqrt(x), cxSqrt(y), cxSqrt(z), cxSqrt(p)];
    const lambda = cxAdd(cxMul(sx, cxAdd(sy, sz)), cxMul(sy, sz));
    const d = cxMul(cxAdd(sp, sx), cxMul(cxAdd(sp, sy), cxAdd(sp, sz)));
    const e = cxScale(cxDiv(delta, cxMul(d, d)), scale * scale * scale);
    sum = cxAdd(sum, cxScale(cxDiv(carlsonRCNearOne(e), d), scale));
    scale /= 4;
    x = combine([0.25, x], [0.25, lambda]);
    y = combine([0.25, y], [0.25, lambda]);
    z = combine([0.25, z], [0.25, lambda]);
    p = combine([0.25, p], [0.25, lambda]);
    mean = combine([1 / 5, x], [1 / 5, y], [1 / 5, z], [2 / 5, p]);
  }
  const u = cxDiv(cxSub(mean, x), mean);
  const v = cxDiv(cxSub(mean, y), mean);
  const w = cxDiv(cxSub(mean, z), mean);
  const r = combine([-0.5, u], [-0.5, v], [-0.5, w]);
  const uvw = cxMul(u, cxMul(v, w));
  const r2 = cxMul(r, r);
  const e2 = combine([1, cxMul(u, v)], [1, cxMul(u, w)], [1, cxMul(v, w)], [-3, r2]);
  const e3 = combine([1, uvw], [2, cxMul(e2, r)], [4, cxMul(r2, r)]);
  const e4 = cxMul(combine([2, uvw], [1, cxMul(e2, r)], [3, cxMul(r2, r)]), r);
  const series = thirdKindSeries(e2, e3, e4, cxMul(uvw, r2));
  return combine([6, sum], [scale, cxDiv(series, cxMul(mean, cxSqrt(mean)))]);
}

/** `6 RG = x (y + z) RD(y, z, x) + y (z + x) RD(z, x, y) + z (x + y) RD(x, y, z)`. */
function carlsonRGCx(x: Cx, y: Cx, z: Cx): Cx {
  if (![x, y, z].every(isFiniteCx)) return NOT_A_NUMBER;
  const zeros = [x, y, z].filter(isZero).length;
  // RG(0, 0, z) = sqrt(z) / 2
  if (zeros >= 2) return cxScale(cxSqrt([x, y, z].find((v) => !isZero(v)) ?? ZERO), 0.5);
  const part = (a: Cx, b: Cx, c: Cx): Cx =>
    isZero(c) ? ZERO : cxMul(cxMul(c, cxAdd(a, b)), carlsonRDCx(a, b, c));
  return combine([1 / 6, part(y, z, x)], [1 / 6, part(z, x, y)], [1 / 6, part(x, y, z)]);
}

/** `true` for a negative real number, which lies on the branch cut of the integrals. */
function onCut(z: Cx): boolean {
  return z.im === 0 && z.re < 0;
}

/**
 * Completely symmetric elliptic integral of the second kind
 * `RG(x, y, z) = 1/4 integral_0^inf (x/(t+x) + y/(t+y) + z/(t+z)) t dt / sqrt((t+x)(t+y)(t+z))`
 * (Mathematica `CarlsonRG`, `scipy.special.elliprg`, DLMF 19.16.3).
 *
 * @param x - Number or Complex, not a negative real number (which gives NaN, as in SciPy)
 * @param y - The same
 * @param z - The same
 * @returns A number for real arguments, a Complex when an argument is one
 *
 * @example
 * carlsonRG(1, 2, 3) // 1.401847099990895
 */
export function carlsonRG(x: number, y: number, z: number): number;
export function carlsonRG(
  x: number | Complex,
  y: number | Complex,
  z: number | Complex
): number | Complex;
export function carlsonRG(
  x: number | Complex,
  y: number | Complex,
  z: number | Complex
): number | Complex {
  const args = [x, y, z].map((v, i) => cxArgument('carlsonRG', 'xyz'[i], v));
  const real = [x, y, z].every((v) => typeof v === 'number');
  if (args.some(onCut)) return fromCx(NOT_A_NUMBER, real);
  return fromCx(carlsonRGCx(args[0], args[1], args[2]), real);
}

/**
 * The SciPy name of {@link carlsonRG} (`scipy.special.elliprg`).
 *
 * @example
 * elliprg(0, 0, 2) // sqrt(2) / 2
 */
export const elliprg = carlsonRG;

/**
 * Complete elliptic integral of the second kind in Carlson's form,
 * `RE(x, y) = 4 / pi RG(x, y, 0)` (Mathematica `CarlsonRE`), with `RE(x, x) = sqrt(x)`.
 *
 * @param x - Number or Complex, not a negative real number (which gives NaN)
 * @param y - The same
 *
 * @example
 * carlsonRE(1, 1) // 1
 */
export function carlsonRE(x: number, y: number): number;
export function carlsonRE(x: number | Complex, y: number | Complex): number | Complex;
export function carlsonRE(x: number | Complex, y: number | Complex): number | Complex {
  const args = [x, y].map((v, i) => cxArgument('carlsonRE', 'xy'[i], v));
  const real = typeof x === 'number' && typeof y === 'number';
  if (args.some(onCut)) return fromCx(NOT_A_NUMBER, real);
  return fromCx(cxScale(carlsonRGCx(args[0], args[1], ZERO), 4 / Math.PI), real);
}

/**
 * Complete elliptic integral of the first kind in Carlson's form,
 * `RK(x, y) = 2 / pi RF(x, y, 0)` (Mathematica `CarlsonRK`), with `RK(x, x) = 1 / sqrt(x)`.
 *
 * @param x - Number or Complex, not a negative real number (which gives NaN); 0 gives Infinity
 * @param y - The same
 *
 * @example
 * carlsonRK(4, 4) // 0.5
 */
export function carlsonRK(x: number, y: number): number;
export function carlsonRK(x: number | Complex, y: number | Complex): number | Complex;
export function carlsonRK(x: number | Complex, y: number | Complex): number | Complex {
  const args = [x, y].map((v, i) => cxArgument('carlsonRK', 'xy'[i], v));
  const real = typeof x === 'number' && typeof y === 'number';
  if (args.some(onCut)) return fromCx(NOT_A_NUMBER, real);
  return fromCx(cxScale(carlsonRFCx(args[0], args[1], ZERO), 2 / Math.PI), real);
}

/**
 * Complete elliptic integral of the third kind in Carlson's form,
 * `RM(x, y, rho) = 4 / (3 pi) RJ(x, y, 0, rho)` (Mathematica `CarlsonRM`), with
 * `RM(x, x, x) = x^(-3/2)`.
 *
 * For real `x, y > 0` and `rho < 0` the result is the Cauchy principal value (DLMF 19.20.14).
 *
 * @param x - Number or Complex with a non-negative real part; 0 gives Infinity
 * @param y - The same
 * @param rho - Number or Complex, not 0; with a complex `x` or `y`, its real part is positive
 *
 * @example
 * carlsonRM(1, 1, 1) // 1
 */
export function carlsonRM(x: number, y: number, rho: number): number;
export function carlsonRM(
  x: number | Complex,
  y: number | Complex,
  rho: number | Complex
): number | Complex;
export function carlsonRM(
  x: number | Complex,
  y: number | Complex,
  rho: number | Complex
): number | Complex {
  const [a, b, p] = [x, y, rho].map((v, i) => cxArgument('carlsonRM', ['x', 'y', 'rho'][i], v));
  const real = [x, y, rho].every((v) => typeof v === 'number');
  if (![a, b, p].every(isFiniteCx) || onCut(a) || onCut(b)) return fromCx(NOT_A_NUMBER, real);
  const realPair = a.im === 0 && b.im === 0;
  if (!realPair && !(a.re >= 0 && b.re >= 0 && p.re > 0)) {
    throw new RangeError('carlsonRM: complex x and y need non-negative real parts and Re rho > 0');
  }
  if (isZero(a) || isZero(b) || isZero(p)) return fromCx({ re: Infinity, im: 0 }, real);
  if (onCut(p)) {
    // DLMF 19.20.14 with (x, y, z) -> (0, y, x): the middle argument y, z >= y, p = -q.
    const lo = Math.min(a.re, b.re);
    const hi = Math.max(a.re, b.re);
    const q = -p.re;
    const shifted = (lo * (hi + q)) / (lo + q);
    const rj = carlsonRJCx(ZERO, { re: lo, im: 0 }, { re: hi, im: 0 }, { re: shifted, im: 0 }).re;
    const rf = carlsonRFCx(ZERO, { re: lo, im: 0 }, { re: hi, im: 0 }).re;
    // The RC term of the formula has the factor sqrt(x) = 0.
    const value = ((shifted - lo) * rj - 3 * rf) / (lo + q);
    return fromCx({ re: (4 * value) / (3 * Math.PI), im: 0 }, real);
  }
  return fromCx(cxScale(carlsonRJCx(a, b, ZERO, p), 4 / (3 * Math.PI)), real);
}
