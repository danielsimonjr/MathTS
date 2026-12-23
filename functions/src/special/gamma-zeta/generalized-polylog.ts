/**
 * Goncharov's generalized polylogarithm by power-series continuation.
 *
 * The functions `F_j(t) = G(a_j, ..., a_n; t)` form a chain: `F_j' = F_{j+1} / (t - a_j)` with
 * `F_{n+1} = 1`. Around any point `p`, every `F_j` is a polynomial in `log(t - p)` whose
 * coefficients are power series in `t - p`; the logarithms appear only when `p` is one of the
 * `a_j`. The code starts from the expansion at `t = 0`, walks along the segment to `z` in steps of
 * half the local radius of convergence, and ends with an expansion at `z` itself when `z` is one
 * of the `a_j`.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxLog,
  cxMul,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';

/** Number of power-series coefficients; the steps use at most half the radius of convergence. */
const ORDER = 60;
const ZERO: Cx = { re: 0, im: 0 };

/** `sum_k log(t - p)^k sum_m coeffs[k][m] ((t - p) / radius)^m`. */
type LogSeries = Cx[][];

interface LocalChain {
  readonly center: Cx;
  readonly radius: number;
  /** `chain[j]` expands `F_{j+1}` (zero-based), and the last entry is the constant 1. */
  readonly chain: LogSeries[];
}

function constantSeries(value: Cx): LogSeries {
  const c = new Array<Cx>(ORDER).fill(ZERO);
  c[0] = value;
  return [c];
}

/** Integrate `f(t) / (t - a)` termwise, with `b = (a - p) / radius` and integration constant 0. */
function integrateOverLinear(f: LogSeries, b: Cx | null): LogSeries {
  const powers = f.length + (b === null ? 1 : 0);
  const out: LogSeries = Array.from({ length: powers }, () => new Array<Cx>(ORDER).fill(ZERO));
  // integrand[k][m] multiplies s^m log^k; for b === null it multiplies s^(m-1) log^k.
  const shift = b === null ? 0 : 1;
  const integrand: LogSeries = f.map((row) => {
    if (b === null) return row;
    const d: Cx[] = [];
    let previous = ZERO;
    for (const c of row) {
      previous = cxDiv(cxSub(previous, c), b);
      d.push(previous);
    }
    return d;
  });
  if (b === null) {
    // integral of log^k ds / s = log^(k+1) / (k + 1)
    for (let k = 0; k < f.length; k++) {
      out[k + 1][0] = cxAdd(out[k + 1][0], cxScale(integrand[k][0], 1 / (k + 1)));
    }
  }
  for (let m = 1; m < ORDER; m++) {
    // integral of s^(m-1) log^k = s^m / m log^k - (k / m) integral of s^(m-1) log^(k-1)
    let carry = ZERO;
    for (let k = f.length - 1; k >= 0; k--) {
      const value = cxScale(cxAdd(integrand[k][m - shift], cxScale(carry, -(k + 1))), 1 / m);
      out[k][m] = cxAdd(out[k][m], value);
      carry = value;
    }
  }
  return out;
}

function evaluateSeries(f: LogSeries, s: Cx, log: Cx): Cx {
  let sum = ZERO;
  for (let k = f.length - 1; k >= 0; k--) {
    const row = f[k];
    let inner = row[ORDER - 1];
    for (let m = ORDER - 2; m >= 0; m--) inner = cxAdd(cxMul(inner, s), row[m]);
    sum = cxAdd(cxMul(sum, log), inner);
  }
  return sum;
}

function isSame(a: Cx, b: Cx): boolean {
  return a.re === b.re && a.im === b.im;
}

/** Expand the chain at `center`, with the constants fixed by the values at the point `at`. */
function expandAt(letters: readonly Cx[], center: Cx, at: Cx | null, values: Cx[]): LocalChain {
  let radius = Infinity;
  for (const a of letters) {
    if (!isSame(a, center)) radius = Math.min(radius, cxAbs(cxSub(a, center)));
  }
  if (radius === Infinity) radius = Math.max(1, at === null ? 1 : 2 * cxAbs(cxSub(at, center)));
  const chain = new Array<LogSeries>(letters.length + 1);
  chain[letters.length] = constantSeries({ re: 1, im: 0 });
  const offset = at === null ? ZERO : cxSub(at, center);
  const s = cxScale(offset, 1 / radius);
  const log = offset.re === 0 && offset.im === 0 ? ZERO : cxLog(offset);
  for (let j = letters.length - 1; j >= 0; j--) {
    const singular = isSame(letters[j], center);
    const b = singular ? null : cxScale(cxSub(letters[j], center), 1 / radius);
    const f = integrateOverLinear(chain[j + 1], b);
    if (at !== null) f[0][0] = cxSub(values[j], evaluateSeries(f, s, log));
    chain[j] = f;
  }
  return { center, radius, chain };
}

function valuesAt(local: LocalChain, t: Cx): Cx[] {
  const offset = cxSub(t, local.center);
  const s = cxScale(offset, 1 / local.radius);
  const log = offset.re === 0 && offset.im === 0 ? ZERO : cxLog(offset);
  return local.chain.slice(0, -1).map((f) => evaluateSeries(f, s, log));
}

/**
 * Corner points of the path from 0 to `z`. The path is the segment, with a detour around every
 * letter that lies on it. The detour keeps `t / a` below the real axis, which is the side that the
 * principal branch of `log(1 - z/a)` and of the polylogarithms is continuous from.
 */
function pathCorners(letters: readonly Cx[], z: Cx): Cx[] {
  const ratios = letters.map((a) => cxDiv(a, z));
  const onPath = ratios
    .filter((u) => Math.abs(u.im) < 1e-15 && u.re > 0 && u.re < 1)
    .map((u) => u.re)
    .sort((a, b) => a - b);
  const corners: Cx[] = [];
  let last = 0;
  for (const u0 of onPath) {
    if (u0 === last) continue;
    last = u0;
    let gap = Math.min(u0, 1 - u0);
    for (const u of ratios) {
      const distance = Math.hypot(u.re - u0, u.im);
      if (distance > 1e-15) gap = Math.min(gap, distance);
    }
    const h = gap / 2;
    corners.push(
      cxScale(z, u0 - h),
      cxMul(z, { re: u0 - h, im: -h }),
      cxMul(z, { re: u0 + h, im: -h }),
      cxScale(z, u0 + h)
    );
  }
  corners.push(z);
  return corners;
}

function goncharov(letters: readonly Cx[], z: Cx): Cx {
  const n = letters.length;
  if (n === 0) return { re: 1, im: 0 };
  if (z.re === 0 && z.im === 0) {
    return letters.every((a) => a.re === 0 && a.im === 0) ? { re: NaN, im: NaN } : ZERO;
  }
  const endsOnLetter = letters.some((a) => isSame(a, z));
  if (isSame(letters[0], z)) return { re: Infinity, im: 0 };
  let nearZ = Infinity;
  for (const a of letters) if (!isSame(a, z)) nearZ = Math.min(nearZ, cxAbs(cxSub(a, z)));

  let local = expandAt(letters, ZERO, null, []);
  let t = ZERO;
  let values: Cx[] = [];
  for (const corner of pathCorners(letters, z)) {
    for (;;) {
      const rest = cxSub(corner, t);
      const distance = cxAbs(rest);
      if (distance === 0) break;
      if (endsOnLetter && isSame(corner, z) && t !== ZERO && distance <= nearZ / 2) {
        return expandAt(letters, z, t, values).chain[0][0][0];
      }
      const reach = local.radius / 2;
      const next = distance <= reach ? corner : cxAdd(t, cxScale(rest, reach / distance));
      values = valuesAt(local, next);
      if (isSame(next, z)) return values[0];
      t = next;
      local = expandAt(letters, t, t, values);
    }
  }
  return values[0];
}

function toCx(value: unknown): Cx {
  if (typeof value === 'number') return { re: value, im: 0 };
  if (isComplex(value)) return { re: value.re, im: value.im };
  throw new TypeError('GeneralizedPolyLog: letters and z must be numbers or Complex');
}

/**
 * Generalized (Goncharov) polylogarithm `G(a1, ..., an; z)` (Mathematica
 * `GeneralizedPolyLog[{a1, ..., an}, z]`):
 *
 * `G(a1, ..., an; z) = integral_0^z G(a2, ..., an; t) / (t - a1) dt`, with `G(; z) = 1` and
 * `G(0, ..., 0; z) = ln(z)^n / n!`.
 *
 * `G(a; z) = ln(1 - z/a)` and `G(0, ..., 0, 1; z) = -Li_n(z)`. When a letter lies on the segment
 * from 0 to `z`, the integration path passes it with `t/a` below the real axis. This gives the
 * principal branches: `ln(1 - z/a)` with imaginary part `+pi`, and `Li_n(z)` for `z > 1` as in
 * {@link polylog}.
 *
 * @param letters - The letters `[a1, ..., an]`
 * @param z - The argument
 * @returns A `number` when all inputs and the value are real, otherwise a `Complex`. Infinity
 *   when `a1 = z`; NaN for `z = 0` when all letters are 0
 *
 * @example
 * GeneralizedPolyLog([0, 1], 0.5) // -Li_2(1/2) = -0.5822405264650125
 */
export function GeneralizedPolyLog(
  letters: readonly (number | Complex)[],
  z: number | Complex
): number | Complex {
  if (!Array.isArray(letters)) {
    throw new TypeError('GeneralizedPolyLog: the first argument must be an array of letters');
  }
  const a = letters.map(toCx);
  const w = toCx(z);
  const finite = [...a, w].every((v) => Number.isFinite(v.re) && Number.isFinite(v.im));
  const value = finite ? goncharov(a, w) : { re: NaN, im: NaN };
  const real = typeof z === 'number' && letters.every((v) => typeof v === 'number');
  return real && value.im === 0 ? value.re : new Complex(value.re, value.im);
}
