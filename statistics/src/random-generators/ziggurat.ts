/**
 * Core Ziggurat normal & exponential samplers, Marsaglia-Tsang standard gamma,
 * Lemire bounded integers, and masked `randomInterval` matching NumPy 2.5.5.
 *
 * All Ziggurat tables are computed lazily on first use so the module has zero
 * top-level side effects and stays tree-shakeable.
 */

import { type BitGenerator } from './bit-generator.js';

// 256-layer Ziggurat constants (Marsaglia & Tsang / Doornik / NumPy ziggurat_constants.h)
const ZIG_NOR_R = 3.6541528853610088;
const ZIG_NOR_INV_R = 1 / ZIG_NOR_R;
const ZIG_NOR_V = 0.004928673233974655;

const ZIG_EXP_R = 7.69711747013105;
const ZIG_EXP_V = 0.003949659822581557;

const POW2_52 = 4503599627370496; // 2^52
const POW2_53 = 9007199254740992; // 2^53

interface ZigguratTables {
  // Normal tables indexed 0..255 matching NumPy ki_double / wi_double / fi_double
  norK: Float64Array;
  norW: Float64Array;
  norF: Float64Array;
  // Exponential tables indexed 0..255 matching NumPy ke_double / we_double / fe_double
  expK: Float64Array;
  expW: Float64Array;
  expF: Float64Array;
}

let cachedTables: ZigguratTables | null = null;

function getTables(): ZigguratTables {
  if (cachedTables !== null) return cachedTables;

  // Build normal Ziggurat (descending x from base layer xn[0] = v/f(r), xn[1] = r down to xn[255])
  const xn = new Float64Array(257);
  const fn = new Float64Array(257);
  xn[0] = ZIG_NOR_V / Math.exp(-0.5 * ZIG_NOR_R * ZIG_NOR_R);
  xn[1] = ZIG_NOR_R;
  fn[0] = Math.exp(-0.5 * xn[0] * xn[0]);
  fn[1] = Math.exp(-0.5 * ZIG_NOR_R * ZIG_NOR_R);
  for (let i = 2; i < 256; i++) {
    const prev = xn[i - 1];
    const fi = Math.exp(-0.5 * prev * prev) + ZIG_NOR_V / prev;
    xn[i] = Math.sqrt(-2 * Math.log(fi));
    fn[i] = Math.exp(-0.5 * xn[i] * xn[i]);
  }
  xn[256] = 0;
  fn[256] = 1;

  // Reindex to NumPy's table layout:
  // idx = 0 is the tail/base rectangle; idx = 1..255 corresponds to xn[256 - idx]
  const norK = new Float64Array(256);
  const norW = new Float64Array(256);
  const norF = new Float64Array(256);

  norK[0] = Math.floor((ZIG_NOR_R / xn[0]) * POW2_52);
  norW[0] = xn[0] / POW2_52;
  norF[0] = fn[1]; // f(r)

  for (let idx = 1; idx < 256; idx++) {
    const k = 256 - idx; // 255 down to 1
    norW[idx] = xn[k] / POW2_52;
    norF[idx] = fn[k];
    norK[idx] = Math.floor((xn[k + 1] / xn[k]) * POW2_52);
  }
  norK[1] = 0; // top wedge always falls back (xn[256] = 0)

  // Build exponential Ziggurat
  const xe = new Float64Array(257);
  const fe = new Float64Array(257);
  xe[0] = ZIG_EXP_V / Math.exp(-ZIG_EXP_R);
  xe[1] = ZIG_EXP_R;
  fe[0] = Math.exp(-xe[0]);
  fe[1] = Math.exp(-ZIG_EXP_R);
  for (let i = 2; i < 256; i++) {
    const prev = xe[i - 1];
    const fi = Math.exp(-prev) + ZIG_EXP_V / prev;
    xe[i] = -Math.log(fi);
    fe[i] = Math.exp(-xe[i]);
  }
  xe[256] = 0;
  fe[256] = 1;

  const expK = new Float64Array(256);
  const expW = new Float64Array(256);
  const expF = new Float64Array(256);

  expK[0] = Math.floor((ZIG_EXP_R / xe[0]) * POW2_53);
  expW[0] = xe[0] / POW2_53;
  expF[0] = fe[1]; // exp(-r)

  for (let idx = 1; idx < 256; idx++) {
    const k = 256 - idx;
    expW[idx] = xe[k] / POW2_53;
    expF[idx] = fe[k];
    expK[idx] = Math.floor((xe[k + 1] / xe[k]) * POW2_53);
  }
  expK[1] = 0;

  cachedTables = { norK, norW, norF, expK, expW, expF };
  return cachedTables;
}

/**
 * Draw one standard normal `N(0, 1)` variate using NumPy's 256-layer Ziggurat bit layout
 * (`idx = lo & 0xff`, `sign = (lo >>> 8) & 1`, 52-bit `rabs = (raw >> 9) & (2^52 - 1)`),
 * matching `numpy.random.Generator.standard_normal` to ~1e-16 without BigInt allocations.
 */
export function zigguratNormal(bg: BitGenerator): number {
  const { norK, norW, norF } = getTables();
  for (;;) {
    bg.nextRaw64ToParts();
    const lo = bg.rawLo >>> 0;
    const hi = bg.rawHi >>> 0;
    const idx = lo & 0xff;
    const sign = (lo >>> 8) & 1;
    // 52 bits from bits 9..60: 23 bits from lo (lo >>> 9) + 29 bits from hi (hi & 0x1fffffff)
    const rabs = (hi & 0x1fffffff) * 8388608 + (lo >>> 9);
    const x = rabs * norW[idx];
    if (rabs < norK[idx]) {
      return sign !== 0 ? -x : x;
    }
    if (idx === 0) {
      // Marsaglia tail algorithm for |x| > ZIG_NOR_R
      for (;;) {
        const u1 = bg.nextDouble();
        const u2 = bg.nextDouble();
        const xx = -ZIG_NOR_INV_R * Math.log(1 - u1);
        const yy = -Math.log(1 - u2);
        if (yy + yy >= xx * xx) {
          const val = ZIG_NOR_R + xx;
          return sign !== 0 ? -val : val;
        }
      }
    }
    // Wedge check between layer idx and layer idx - 1 (f[idx] <= f(x) <= f[idx - 1])
    const fPrev = idx === 1 ? 1.0 : norF[idx - 1];
    if (norF[idx] + bg.nextDouble() * (fPrev - norF[idx]) < Math.exp(-0.5 * x * x)) {
      return sign !== 0 ? -x : x;
    }
  }
}

/**
 * Draw one standard exponential `Exp(1)` variate using NumPy's 256-layer Ziggurat bit layout
 * (`ri = raw >> 3`, `idx = ri & 0xff`, 53-bit `val = ri >> 8`), matching
 * `numpy.random.Generator.standard_exponential` to ~1e-16 without BigInt allocations.
 */
export function zigguratExponential(bg: BitGenerator): number {
  const { expK, expW, expF } = getTables();
  for (;;) {
    bg.nextRaw64ToParts();
    const lo = bg.rawLo >>> 0;
    const hi = bg.rawHi >>> 0;
    const idx = (lo >>> 3) & 0xff;
    // 53 bits from bits 11..63: (hi >>> 0) * 2^21 + (lo >>> 11)
    const ri = hi * 2097152 + (lo >>> 11);
    const x = ri * expW[idx];
    if (ri < expK[idx]) {
      return x;
    }
    if (idx === 0) {
      return ZIG_EXP_R - Math.log(1 - bg.nextDouble());
    }
    const fPrev = idx === 1 ? 1.0 : expF[idx - 1];
    if (expF[idx] + bg.nextDouble() * (fPrev - expF[idx]) < Math.exp(-x)) {
      return x;
    }
  }
}

/**
 * Draw one standard gamma `Gamma(shape, 1)` variate using Marsaglia & Tsang (2000)
 * backed by {@link zigguratNormal} and {@link zigguratExponential}.
 */
export function standardGammaScalar(bg: BitGenerator, shape: number): number {
  if (shape === 0) return 0;
  if (shape === 1) return zigguratExponential(bg);
  if (shape < 1) {
    for (;;) {
      const u = bg.nextDouble();
      if (u > 0) {
        const g = standardGammaScalar(bg, shape + 1);
        return g * Math.pow(u, 1 / shape);
      }
    }
  }
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x: number;
    let v: number;
    do {
      x = zigguratNormal(bg);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const x2 = x * x;
    const u = bg.nextDouble();
    if (u < 1 - 0.0331 * x2 * x2) {
      return d * v;
    }
    if (u > 0 && Math.log(u) < 0.5 * x2 + d * (1 - v + Math.log(v))) {
      return d * v;
    }
  }
}

/**
 * Draw an integer uniformly in `[0, max]` (inclusive) using NumPy's masked `random_interval`
 * over `nextUint32()` (used by `shuffle`, `permutation`, `permuted` — bit-exact with NumPy 2.5.5).
 */
export function randomInterval32(bg: BitGenerator, max: number): number {
  if (max === 0) return 0;
  let mask = max >>> 0;
  mask |= mask >>> 1;
  mask |= mask >>> 2;
  mask |= mask >>> 4;
  mask |= mask >>> 8;
  mask |= mask >>> 16;
  for (;;) {
    const val = (bg.nextUint32() & mask) >>> 0;
    if (val <= max) return val;
  }
}

/**
 * Draw an integer uniformly in `[0, rng]` (inclusive, `0 <= rng < 2^32 - 1`) using
 * Lemire's nearly divisionless 32-bit algorithm, bit-exact with NumPy `random_bounded_uint32`.
 */
export function lemireBoundedUint32(bg: BitGenerator, rng: number): number {
  if (rng === 0) return 0;
  const range = rng + 1; // in [2, 2^32]
  if (range === 0x100000000) {
    return bg.nextUint32();
  }
  // Exact 32x32 -> 64 product in IEEE-754 float64 (max 2^32 * 2^32 = 2^64? Wait: 2^32*2^32 > 2^53!)
  // Split into 16-bit halves so products stay <= 2^48 << 2^53 (exact, zero BigInt).
  const rLo = range & 0xffff;
  const rHi = range >>> 16;
  const thresh = (0x100000000 - range) % range;

  for (;;) {
    const x = bg.nextUint32();
    const xLo = x & 0xffff;
    const xHi = x >>> 16;
    const p0 = xLo * rLo;
    const p1 = xLo * rHi + xHi * rLo;
    const p2 = xHi * rHi;
    const mid = (p0 >>> 16) + p1;
    const lo = ((p0 & 0xffff) | ((mid & 0xffff) << 16)) >>> 0;
    const hi = (p2 + Math.floor(mid / 65536)) >>> 0;
    if (lo >= range) {
      return hi;
    }
    if (lo >= thresh) {
      return hi;
    }
  }
}

/**
 * Draw a 64-bit unsigned integer uniformly in `[0n, rng]` (inclusive) using Lemire's
 * 64-bit algorithm, bit-exact with NumPy `random_bounded_uint64`.
 */
export function lemireBoundedUint64(bg: BitGenerator, rng: bigint): bigint {
  if (rng === 0n) return 0n;
  const MASK64 = 0xffffffffffffffffn;
  if (rng === MASK64) {
    return bg.nextUint64();
  }
  const range = rng + 1n;
  const thresh = ((1n << 64n) - range) % range;
  for (;;) {
    const x = bg.nextUint64();
    const m = x * range;
    const lo = m & MASK64;
    if (lo >= range || lo >= thresh) {
      return m >> 64n;
    }
  }
}
