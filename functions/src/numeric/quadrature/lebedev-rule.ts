/**
 * Lebedev spherical quadrature on the unit sphere (`lebedevRule`), matching
 * `scipy.integrate.lebedev_rule(n)`.
 *
 * Supports all 32 standard Lebedev algebraic orders (`3, 5, ..., 131`; 6 to 5810 points),
 * exact for all spherical harmonics of degree `l <= n`. Weights are normalized so that
 * `Σ w_i = 4π` (surface area of the unit sphere).
 *
 * @packageDocumentation
 */

import {
  LEBEDEV_DEGREES,
  LEBEDEV_FLOAT_OFFSETS,
  LEBEDEV_FLOATS_B64,
  LEBEDEV_ORBIT_OFFSETS,
  LEBEDEV_ORBIT_TYPES,
  LEBEDEV_ORDERS,
} from './lebedev-data.js';

/** Result of {@link lebedevRule}: Cartesian unit-sphere coordinates and weights summing to `4π`. */
export interface LebedevRuleResult {
  /** Sample points on the unit sphere as `[xs, ys, zs]`, matching SciPy's `(3, m)` layout. */
  points: [number[], number[], number[]];
  /** Quadrature weights of length `m`, normalized so `Σ w_i = 4π`. */
  weights: number[];
}

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
let cachedFloats: Float64Array | null = null;

/** Decode a base64 string of little-endian IEEE-754 doubles (pure JS, Node & browser safe). */
function decodeBase64Float64(b64: string): Float64Array {
  const lut = new Int8Array(128).fill(-1);
  for (let i = 0; i < B64_ALPHABET.length; i++) {
    lut[B64_ALPHABET.charCodeAt(i)] = i;
  }
  const len = b64.length;
  let pad = 0;
  if (len >= 1 && b64.charCodeAt(len - 1) === 61) pad++;
  if (len >= 2 && b64.charCodeAt(len - 2) === 61) pad++;
  const byteLen = (len >> 2) * 3 - pad;
  const bytes = new Uint8Array(byteLen);
  let outIdx = 0;
  for (let i = 0; i < len; i += 4) {
    const a = lut[b64.charCodeAt(i)];
    const b = lut[b64.charCodeAt(i + 1)];
    const c = b64.charCodeAt(i + 2) === 61 ? 0 : lut[b64.charCodeAt(i + 2)];
    const d = b64.charCodeAt(i + 3) === 61 ? 0 : lut[b64.charCodeAt(i + 3)];
    const triple = (a << 18) | (b << 12) | (c << 6) | d;
    bytes[outIdx++] = (triple >> 16) & 0xff;
    if (outIdx < byteLen) bytes[outIdx++] = (triple >> 8) & 0xff;
    if (outIdx < byteLen) bytes[outIdx++] = triple & 0xff;
  }
  const count = byteLen / 8;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const floats = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    floats[i] = view.getFloat64(i * 8, true);
  }
  return floats;
}

function getLebedevFloats(): Float64Array {
  if (cachedFloats === null) {
    cachedFloats = decodeBase64Float64(LEBEDEV_FLOATS_B64);
  }
  return cachedFloats;
}

const FOUR_PI = 4 * Math.PI;
const SQRT_HALF = Math.sqrt(0.5);
const SQRT_THIRD = Math.sqrt(1 / 3);

function pushPoint(
  xs: number[],
  ys: number[],
  zs: number[],
  ws: number[],
  idx: number,
  x: number,
  y: number,
  z: number,
  w: number
): number {
  xs[idx] = x;
  ys[idx] = y;
  zs[idx] = z;
  ws[idx] = w;
  return idx + 1;
}

/** Expand all 8 sign combinations `(±p, ±q, ±r)` in SciPy's exact `gen_oh` order (orbits 3 and 6). */
function expandSigns8(
  xs: number[],
  ys: number[],
  zs: number[],
  ws: number[],
  idx: number,
  p: number,
  q: number,
  r: number,
  w: number
): number {
  let k = idx;
  k = pushPoint(xs, ys, zs, ws, k, p, q, r, w);
  k = pushPoint(xs, ys, zs, ws, k, -p, q, r, w);
  k = pushPoint(xs, ys, zs, ws, k, p, -q, r, w);
  k = pushPoint(xs, ys, zs, ws, k, p, q, -r, w);
  k = pushPoint(xs, ys, zs, ws, k, -p, -q, r, w);
  k = pushPoint(xs, ys, zs, ws, k, p, -q, -r, w);
  k = pushPoint(xs, ys, zs, ws, k, -p, q, -r, w);
  k = pushPoint(xs, ys, zs, ws, k, -p, -q, -r, w);
  return k;
}

/** Expand orbit 4 (`(±a, ±a, ±b)` permutations) in SciPy's exact `gen_oh` order. */
function expandOrbit4(
  xs: number[],
  ys: number[],
  zs: number[],
  ws: number[],
  idx: number,
  a: number,
  bv: number,
  w: number
): number {
  let k = idx;
  // (a, a, b)
  k = pushPoint(xs, ys, zs, ws, k, a, a, bv, w);
  k = pushPoint(xs, ys, zs, ws, k, -a, a, bv, w);
  k = pushPoint(xs, ys, zs, ws, k, a, -a, bv, w);
  k = pushPoint(xs, ys, zs, ws, k, a, a, -bv, w);
  k = pushPoint(xs, ys, zs, ws, k, -a, -a, bv, w);
  k = pushPoint(xs, ys, zs, ws, k, -a, a, -bv, w);
  k = pushPoint(xs, ys, zs, ws, k, a, -a, -bv, w);
  k = pushPoint(xs, ys, zs, ws, k, -a, -a, -bv, w);
  // (a, b, a) — matches Burkardt/SciPy gen_oh code=4 order
  k = pushPoint(xs, ys, zs, ws, k, -a, bv, a, w);
  k = pushPoint(xs, ys, zs, ws, k, a, -bv, a, w);
  k = pushPoint(xs, ys, zs, ws, k, a, bv, -a, w);
  k = pushPoint(xs, ys, zs, ws, k, -a, -bv, a, w);
  k = pushPoint(xs, ys, zs, ws, k, -a, bv, -a, w);
  k = pushPoint(xs, ys, zs, ws, k, a, -bv, -a, w);
  k = pushPoint(xs, ys, zs, ws, k, -a, -bv, -a, w);
  k = pushPoint(xs, ys, zs, ws, k, a, bv, a, w);
  // (b, a, a)
  k = pushPoint(xs, ys, zs, ws, k, bv, a, a, w);
  k = pushPoint(xs, ys, zs, ws, k, -bv, a, a, w);
  k = pushPoint(xs, ys, zs, ws, k, bv, -a, a, w);
  k = pushPoint(xs, ys, zs, ws, k, bv, a, -a, w);
  k = pushPoint(xs, ys, zs, ws, k, -bv, -a, a, w);
  k = pushPoint(xs, ys, zs, ws, k, -bv, a, -a, w);
  k = pushPoint(xs, ys, zs, ws, k, bv, -a, -a, w);
  k = pushPoint(xs, ys, zs, ws, k, -bv, -a, -a, w);
  return k;
}

/** Expand one octahedral orbit into `(xs, ys, zs, ws)` starting at `idx`. */
function expandOrbit(
  orbitType: number,
  a: number,
  b: number,
  v: number,
  xs: number[],
  ys: number[],
  zs: number[],
  ws: number[],
  idx: number
): number {
  const w = FOUR_PI * v;
  let k = idx;

  if (orbitType === 1) {
    // 6 axial points: (±1, 0, 0), (0, ±1, 0), (0, 0, ±1)
    k = pushPoint(xs, ys, zs, ws, k, 1, 0, 0, w);
    k = pushPoint(xs, ys, zs, ws, k, -1, 0, 0, w);
    k = pushPoint(xs, ys, zs, ws, k, 0, 1, 0, w);
    k = pushPoint(xs, ys, zs, ws, k, 0, -1, 0, w);
    k = pushPoint(xs, ys, zs, ws, k, 0, 0, 1, w);
    k = pushPoint(xs, ys, zs, ws, k, 0, 0, -1, w);
    return k;
  }

  if (orbitType === 2) {
    // 12 face-edge points: permutations of (0, ±sqrt(1/2), ±sqrt(1/2))
    const s = SQRT_HALF;
    k = pushPoint(xs, ys, zs, ws, k, 0, s, s, w);
    k = pushPoint(xs, ys, zs, ws, k, 0, -s, s, w);
    k = pushPoint(xs, ys, zs, ws, k, 0, s, -s, w);
    k = pushPoint(xs, ys, zs, ws, k, 0, -s, -s, w);
    k = pushPoint(xs, ys, zs, ws, k, s, 0, s, w);
    k = pushPoint(xs, ys, zs, ws, k, s, 0, -s, w);
    k = pushPoint(xs, ys, zs, ws, k, -s, 0, s, w);
    k = pushPoint(xs, ys, zs, ws, k, -s, 0, -s, w);
    k = pushPoint(xs, ys, zs, ws, k, s, s, 0, w);
    k = pushPoint(xs, ys, zs, ws, k, -s, s, 0, w);
    k = pushPoint(xs, ys, zs, ws, k, s, -s, 0, w);
    k = pushPoint(xs, ys, zs, ws, k, -s, -s, 0, w);
    return k;
  }

  if (orbitType === 3) {
    // 8 cube-corner points: (±sqrt(1/3), ±sqrt(1/3), ±sqrt(1/3))
    return expandSigns8(xs, ys, zs, ws, k, SQRT_THIRD, SQRT_THIRD, SQRT_THIRD, w);
  }

  if (orbitType === 4) {
    // 24 points: permutations of (±a, ±a, ±b) with b = sqrt(1 - 2a^2)
    const bv = Math.sqrt(Math.max(0, 1 - 2 * a * a));
    return expandOrbit4(xs, ys, zs, ws, k, a, bv, w);
  }

  if (orbitType === 5) {
    // 24 points: all 6 permutations of (±a, ±b, 0) with b = sqrt(1 - a^2)
    const bv = Math.sqrt(Math.max(0, 1 - a * a));
    const perms: readonly [number, number, number][] = [
      [a, bv, 0],
      [bv, a, 0],
      [a, 0, bv],
      [bv, 0, a],
      [0, a, bv],
      [0, bv, a],
    ];
    for (const [p, q, r] of perms) {
      if (r === 0) {
        k = pushPoint(xs, ys, zs, ws, k, p, q, 0, w);
        k = pushPoint(xs, ys, zs, ws, k, -p, q, 0, w);
        k = pushPoint(xs, ys, zs, ws, k, p, -q, 0, w);
        k = pushPoint(xs, ys, zs, ws, k, -p, -q, 0, w);
      } else if (q === 0) {
        k = pushPoint(xs, ys, zs, ws, k, p, 0, r, w);
        k = pushPoint(xs, ys, zs, ws, k, -p, 0, r, w);
        k = pushPoint(xs, ys, zs, ws, k, p, 0, -r, w);
        k = pushPoint(xs, ys, zs, ws, k, -p, 0, -r, w);
      } else {
        k = pushPoint(xs, ys, zs, ws, k, 0, q, r, w);
        k = pushPoint(xs, ys, zs, ws, k, 0, -q, r, w);
        k = pushPoint(xs, ys, zs, ws, k, 0, q, -r, w);
        k = pushPoint(xs, ys, zs, ws, k, 0, -q, -r, w);
      }
    }
    return k;
  }

  // orbitType === 6: 48 points, all 6 permutations of (±a, ±b, ±c) with c = sqrt(1 - a^2 - b^2)
  const cv = Math.sqrt(Math.max(0, 1 - a * a - b * b));
  k = expandSigns8(xs, ys, zs, ws, k, a, b, cv, w);
  k = expandSigns8(xs, ys, zs, ws, k, b, a, cv, w);
  k = expandSigns8(xs, ys, zs, ws, k, cv, a, b, w);
  k = expandSigns8(xs, ys, zs, ws, k, cv, b, a, w);
  k = expandSigns8(xs, ys, zs, ws, k, a, cv, b, w);
  k = expandSigns8(xs, ys, zs, ws, k, b, cv, a, w);
  return k;
}

/**
 * Compute sample points and weights for Lebedev quadrature of algebraic order `n` on the
 * surface of the unit sphere, matching `scipy.integrate.lebedev_rule(n)`.
 *
 * Available orders `n`: `3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 35, 41,
 * 47, 53, 59, 65, 71, 77, 83, 89, 95, 101, 107, 113, 119, 125, 131` (corresponding to
 * 6 through 5810 sphere points).
 *
 * @param n - Quadrature algebraic order (one of the 32 supported Lebedev orders)
 * @returns `{ points: [xs, ys, zs], weights }` with weights summing to `4π`
 * @throws TypeError when `n` is not an integer number
 * @throws RangeError when `n` is not one of the 32 supported Lebedev orders
 *
 * @example
 * const { points: [xs], weights } = lebedevRule(11);
 * // ∫_S exp(x) dΩ ≈ 14.7680137457653
 * weights.reduce((acc, w, i) => acc + w * Math.exp(xs[i]), 0)
 */
export function lebedevRule(n: number): LebedevRuleResult {
  if (typeof n !== 'number' || !Number.isInteger(n)) {
    throw new TypeError('lebedevRule: order n must be an integer');
  }
  const orderIdx = LEBEDEV_ORDERS.indexOf(n);
  if (orderIdx < 0) {
    throw new RangeError(
      `lebedevRule: order ${n} is not available (available orders: ${LEBEDEV_ORDERS.join(', ')})`
    );
  }

  const degree = LEBEDEV_DEGREES[orderIdx];
  const xs = new Array<number>(degree);
  const ys = new Array<number>(degree);
  const zs = new Array<number>(degree);
  const weights = new Array<number>(degree);

  const floats = getLebedevFloats();
  const oStart = LEBEDEV_ORBIT_OFFSETS[orderIdx];
  const oEnd = LEBEDEV_ORBIT_OFFSETS[orderIdx + 1];
  let fIdx = LEBEDEV_FLOAT_OFFSETS[orderIdx];
  let outIdx = 0;

  for (let o = oStart; o < oEnd; o++) {
    const orbitType = LEBEDEV_ORBIT_TYPES.charCodeAt(o) - 48;
    let a = 0;
    let b = 0;
    let v = 0;
    if (orbitType <= 3) {
      v = floats[fIdx++];
    } else if (orbitType <= 5) {
      a = floats[fIdx++];
      v = floats[fIdx++];
    } else {
      a = floats[fIdx++];
      b = floats[fIdx++];
      v = floats[fIdx++];
    }
    outIdx = expandOrbit(orbitType, a, b, v, xs, ys, zs, weights, outIdx);
  }

  return { points: [xs, ys, zs], weights };
}
