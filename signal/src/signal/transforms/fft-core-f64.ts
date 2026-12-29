/**
 * The ONE radix-2 Cooley-Tukey core for this package, on flat Float64Arrays.
 *
 * There used to be two. This flat one (used by `parallelFFT`), and a second inside
 * `signal/transforms/fft.ts` that did the butterfly arithmetic in Complex OBJECTS — a `{ re, im }`
 * allocation per twiddle step and per butterfly. Same transform, same machine:
 *
 * | n         | flat Float64Array core | Complex-object core |
 * | --------- | ---------------------- | ------------------- |
 * | 262,144   |                  80 ms |              607 ms |
 * | 1,048,576 |                 358 ms |             2987 ms |
 *
 * The public `fft()` used the SLOW one, so the FFT every consumer reaches by default was
 * ~8x slower than the library's own fast path. Its `ComplexNumber[]` return type was not
 * the cause: materialising the objects once at the boundary is cheap — doing the
 * ARITHMETIC in them is what cost 8x. Both surfaces now share this core and box at the
 * edge.
 *
 * Internal. Not part of the public API.
 *
 * @packageDocumentation
 */

/** 32-bit int / 64-bit float aliases, matching the annotations used across `signal/`. */
type i32 = number;
type f64 = number;

/** 8-bit reversal LUT (256 bytes) for fast bit-reversal without per-call heap tables. */
const REV8 = /* #__PURE__ */ (() => {
  const lut = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    let x = i;
    x = ((x >>> 1) & 0x55) | ((x & 0x55) << 1);
    x = ((x >>> 2) & 0x33) | ((x & 0x33) << 2);
    lut[i] = ((x >>> 4) | (x << 4)) & 0xff;
  }
  return lut;
})();

/**
 * Bit reverse for FFT
 */
export function bitReverse(x: i32, bits: i32): i32 {
  if (bits === 0) return 0;
  if (bits <= 8) return REV8[x & 0xff] >>> (8 - bits);
  if (bits <= 16) return ((REV8[x & 0xff] << 8) | REV8[(x >>> 8) & 0xff]) >>> (16 - bits);
  return (
    ((REV8[x & 0xff] << 24) |
      (REV8[(x >>> 8) & 0xff] << 16) |
      (REV8[(x >>> 16) & 0xff] << 8) |
      REV8[(x >>> 24) & 0xff]) >>>
    (32 - bits)
  );
}

/**
 * Default most bytes of twiddle tables and Bluestein plans kept for reuse, one budget for both.
 * A twiddle table of size n holds n/2 cos and n/2 sin values, so it takes 8n bytes. A table or a
 * plan larger than the cap is built on each call and not kept. Measured on Bun: building the
 * table of 2^22 points takes 44 ms against 1,300 ms for the transform (3%); at 2^20 it takes
 * 17 ms against 156 ms (11%). The default keeps one table of 2^22 points, so the three transforms
 * of one Bluestein call of up to 2^21 points share it.
 */
export const TWIDDLE_CACHE_DEFAULT_MAX_BYTES = 1 << 25;
let twiddleCacheMaxBytes = TWIDDLE_CACHE_DEFAULT_MAX_BYTES;

/** A cached value and the tick of its last use. The tick orders the two caches by recency. */
interface Stamped<T> {
  value: T;
  tick: number;
}
let cacheTick = 0;
/** Least recently used first: a hit moves the table to the end, and eviction takes the first. */
const twiddleCache = new Map<i32, Stamped<{ cos: Float64Array; sin: Float64Array }>>();
let twiddleCacheBytes = 0;
let lastTwiddleN: i32 = -1;
let lastTwiddleEntry: Stamped<{ cos: Float64Array; sin: Float64Array }> | undefined;

/** What `fftExactFloat64` computes from n and the direction only (read-only after it is built). */
interface BluesteinPlan {
  /** The chirp `exp(i * sign * pi * k^2 / n)` for k in [0, n). */
  chirpRe: Float64Array;
  chirpIm: Float64Array;
  /** The FFT of the filter `conj(chirp)`, wrapped to length `convLen`. */
  filterRe: Float64Array;
  filterIm: Float64Array;
  convLen: i32;
  bytes: i32;
}
/** The plans, least recently used first, keyed by `n * 2 + (inverse ? 1 : 0)`. */
const bluesteinCache = new Map<number, Stamped<BluesteinPlan & { n: i32; inverse: boolean }>>();
let bluesteinCacheBytes = 0;

/** Evicts the least recently used entry of the two caches until their total is at most `limit`. */
function evictCachesDownTo(limit: i32): void {
  while (twiddleCacheBytes + bluesteinCacheBytes > limit) {
    const oldTwiddle = twiddleCache.entries().next().value;
    const oldPlan = bluesteinCache.entries().next().value;
    if (oldTwiddle === undefined && oldPlan === undefined) return;
    if (
      oldPlan === undefined ||
      (oldTwiddle !== undefined && oldTwiddle[1].tick < oldPlan[1].tick)
    ) {
      const evictedN = oldTwiddle![0];
      twiddleCache.delete(evictedN);
      twiddleCacheBytes -= 8 * evictedN;
      if (evictedN === lastTwiddleN) {
        lastTwiddleN = -1;
        lastTwiddleEntry = undefined;
      }
    } else {
      bluesteinCache.delete(oldPlan[0]);
      bluesteinCacheBytes -= oldPlan[1].value.bytes;
    }
  }
}

/** Sets the byte cap and evicts down to it. A cap of 0 empties both caches. For tests. */
export function setTwiddleCacheMaxBytes(bytes: i32): void {
  twiddleCacheMaxBytes = bytes;
  evictCachesDownTo(bytes);
}

/** The sizes kept (least recently used first) and their total bytes. For tests. */
export function twiddleCacheState(): { sizes: i32[]; bytes: i32 } {
  return { sizes: Array.from(twiddleCache.keys()), bytes: twiddleCacheBytes };
}

/** The Bluestein plans kept (least recently used first) and their total bytes. For tests. */
export function bluesteinCacheState(): {
  plans: { n: i32; inverse: boolean; bytes: i32 }[];
  bytes: i32;
} {
  return {
    plans: Array.from(bluesteinCache.values(), ({ value }) => ({
      n: value.n,
      inverse: value.inverse,
      bytes: value.bytes,
    })),
    bytes: bluesteinCacheBytes,
  };
}

/**
 * The forward twiddles `exp(-2 pi i k / n)` for k in [0, n/2), as cos and sin tables.
 *
 * Each entry is one `Math.cos` and one `Math.sin` call of its own angle, so the error of a
 * twiddle does not depend on its index. The tables are cached per size. The inverse transform
 * takes the conjugate of the same values, so it needs no second set of trig calls.
 *
 * Why not a running product: a twiddle that is the product of the previous one carries a
 * rounding error that grows with its index (640 ULP of the largest sample for a round trip at
 * n = 4096, against about 4 with this table). With twiddles of fixed relative error, the
 * standard bound for a radix-2 FFT grows as log2(n) times that error (Higham, Accuracy and
 * Stability of Numerical Algorithms, 2nd ed., Theorem 24.2). The test bound of 2 log2(n) ULP
 * follows that growth. It is a measured margin, not a proven constant. `Math.cos` and
 * `Math.sin` still differ in the last bit between V8 and JavaScriptCore, so the result is
 * bounded, not bit-identical across runtimes.
 */
function forwardTwiddles(n: i32): { cos: Float64Array; sin: Float64Array } {
  if (n === lastTwiddleN && lastTwiddleEntry !== undefined) {
    lastTwiddleEntry.tick = ++cacheTick;
    return lastTwiddleEntry.value;
  }
  const hit = twiddleCache.get(n);
  if (hit) {
    twiddleCache.delete(n);
    hit.tick = ++cacheTick;
    twiddleCache.set(n, hit);
    lastTwiddleN = n;
    lastTwiddleEntry = hit;
    return hit.value;
  }
  const half: i32 = n / 2;
  const cos = new Float64Array(half);
  const sin = new Float64Array(half);
  for (let k: i32 = 0; k < half; k++) {
    const angle: f64 = (-2.0 * Math.PI * k) / n;
    cos[k] = Math.cos(angle);
    sin[k] = Math.sin(angle);
  }
  const table = { cos, sin };
  const bytes = 8 * n;
  if (bytes > twiddleCacheMaxBytes) return table;
  evictCachesDownTo(twiddleCacheMaxBytes - bytes);
  const entry = { value: table, tick: ++cacheTick };
  twiddleCache.set(n, entry);
  twiddleCacheBytes += bytes;
  lastTwiddleN = n;
  lastTwiddleEntry = entry;
  return table;
}

/**
 * Radix-4 / mixed-radix Cooley-Tukey FFT core on flat Float64Arrays.
 *
 * Uses standard radix-2 bit-reversed order fused with the first stage (size 4 when log2(n) is
 * even, size 2 when odd), followed by radix-4 DIT stages. Uses cached exact cos/sin twiddles
 * from `forwardTwiddles(n)` so twiddle error stays bounded independent of index.
 */
export function fftCoreFloat64(
  realIn: Float64Array,
  imagIn: Float64Array | undefined,
  inverse: boolean = false
): { real: Float64Array; imag: Float64Array } {
  const n: i32 = realIn.length;
  const real = new Float64Array(n);
  const imag = new Float64Array(n);
  if (n === 0) return { real, imag };
  if (n === 1) {
    real[0] = realIn[0];
    if (imagIn !== undefined) imag[0] = imagIn[0];
    return { real, imag };
  }

  const bits: i32 = Math.round(Math.log2(n)) as i32;
  const hasImag = imagIn !== undefined;

  // Fused bit-reversal + initial trivial-twiddle stage:
  // - even bits: fused bit-reversal + radix-4 stage (size = 4, 0 multiplications)
  // - odd bits:  fused bit-reversal + radix-2 stage (size = 2, 0 multiplications)
  let size: i32;
  if ((bits & 1) === 0) {
    const q = n >>> 2;
    const h = n >>> 1;
    const t3 = h + q;
    const shiftBits = bits - 2;
    if (!inverse) {
      if (hasImag) {
        for (let idx = 0, out = 0; idx < q; idx++, out += 4) {
          const r = bitReverse(idx, shiftBits);
          const i0 = r;
          const i1 = r + h;
          const i2 = r + q;
          const i3 = r + t3;
          const r0 = realIn[i0];
          const m0 = imagIn[i0];
          const r1 = realIn[i1];
          const m1 = imagIn[i1];
          const r2 = realIn[i2];
          const m2 = imagIn[i2];
          const r3 = realIn[i3];
          const m3 = imagIn[i3];
          const a0Re = r0 + r1;
          const a0Im = m0 + m1;
          const a1Re = r0 - r1;
          const a1Im = m0 - m1;
          const b0Re = r2 + r3;
          const b0Im = m2 + m3;
          const b1Re = r2 - r3;
          const b1Im = m2 - m3;
          real[out] = a0Re + b0Re;
          imag[out] = a0Im + b0Im;
          real[out + 1] = a1Re + b1Im;
          imag[out + 1] = a1Im - b1Re;
          real[out + 2] = a0Re - b0Re;
          imag[out + 2] = a0Im - b0Im;
          real[out + 3] = a1Re - b1Im;
          imag[out + 3] = a1Im + b1Re;
        }
      } else {
        for (let idx = 0, out = 0; idx < q; idx++, out += 4) {
          const r = bitReverse(idx, shiftBits);
          const r0 = realIn[r];
          const r1 = realIn[r + h];
          const r2 = realIn[r + q];
          const r3 = realIn[r + t3];
          const a0Re = r0 + r1;
          const a1Re = r0 - r1;
          const b0Re = r2 + r3;
          const b1Re = r2 - r3;
          real[out] = a0Re + b0Re;
          imag[out] = 0;
          real[out + 1] = a1Re;
          imag[out + 1] = -b1Re;
          real[out + 2] = a0Re - b0Re;
          imag[out + 2] = 0;
          real[out + 3] = a1Re;
          imag[out + 3] = b1Re;
        }
      }
    } else if (hasImag) {
      for (let idx = 0, out = 0; idx < q; idx++, out += 4) {
        const r = bitReverse(idx, shiftBits);
        const i0 = r;
        const i1 = r + h;
        const i2 = r + q;
        const i3 = r + t3;
        const r0 = realIn[i0];
        const m0 = imagIn[i0];
        const r1 = realIn[i1];
        const m1 = imagIn[i1];
        const r2 = realIn[i2];
        const m2 = imagIn[i2];
        const r3 = realIn[i3];
        const m3 = imagIn[i3];
        const a0Re = r0 + r1;
        const a0Im = m0 + m1;
        const a1Re = r0 - r1;
        const a1Im = m0 - m1;
        const b0Re = r2 + r3;
        const b0Im = m2 + m3;
        const b1Re = r2 - r3;
        const b1Im = m2 - m3;
        real[out] = a0Re + b0Re;
        imag[out] = a0Im + b0Im;
        real[out + 1] = a1Re - b1Im;
        imag[out + 1] = a1Im + b1Re;
        real[out + 2] = a0Re - b0Re;
        imag[out + 2] = a0Im - b0Im;
        real[out + 3] = a1Re + b1Im;
        imag[out + 3] = a1Im - b1Re;
      }
    } else {
      for (let idx = 0, out = 0; idx < q; idx++, out += 4) {
        const r = bitReverse(idx, shiftBits);
        const r0 = realIn[r];
        const r1 = realIn[r + h];
        const r2 = realIn[r + q];
        const r3 = realIn[r + t3];
        const a0Re = r0 + r1;
        const a1Re = r0 - r1;
        const b0Re = r2 + r3;
        const b1Re = r2 - r3;
        real[out] = a0Re + b0Re;
        imag[out] = 0;
        real[out + 1] = a1Re;
        imag[out + 1] = b1Re;
        real[out + 2] = a0Re - b0Re;
        imag[out + 2] = 0;
        real[out + 3] = a1Re;
        imag[out + 3] = -b1Re;
      }
    }
    size = 16;
  } else {
    const h = n >>> 1;
    const shiftBits = bits - 1;
    if (hasImag) {
      for (let idx = 0, out = 0; idx < h; idx++, out += 2) {
        const r = bitReverse(idx, shiftBits);
        const r0 = realIn[r];
        const m0 = imagIn[r];
        const r1 = realIn[r + h];
        const m1 = imagIn[r + h];
        real[out] = r0 + r1;
        imag[out] = m0 + m1;
        real[out + 1] = r0 - r1;
        imag[out + 1] = m0 - m1;
      }
    } else {
      for (let idx = 0, out = 0; idx < h; idx++, out += 2) {
        const r = bitReverse(idx, shiftBits);
        const r0 = realIn[r];
        const r1 = realIn[r + h];
        real[out] = r0 + r1;
        imag[out] = 0;
        real[out + 1] = r0 - r1;
        imag[out + 1] = 0;
      }
    }
    size = 8;
  }

  // Remaining radix-4 DIT stages (two radix-2 stages per memory pass).
  if (size <= n) {
    const { cos: twRe, sin: twIm } = forwardTwiddles(n);
    for (; size <= n; size <<= 2) {
      const q: i32 = size >>> 2;
      const h: i32 = size >>> 1;
      const t3: i32 = h + q;
      const stride1: i32 = n / size;
      const stride2: i32 = stride1 << 1;

      if (!inverse) {
        for (let start: i32 = 0; start < n; start += size) {
          // j = 0: all twiddles are 1
          {
            const i0 = start;
            const i1 = start + q;
            const i2 = start + h;
            const i3 = start + t3;
            const r0 = real[i0];
            const m0 = imag[i0];
            const r1 = real[i1];
            const m1 = imag[i1];
            const r2 = real[i2];
            const m2 = imag[i2];
            const r3 = real[i3];
            const m3 = imag[i3];
            const a0Re = r0 + r1;
            const a0Im = m0 + m1;
            const a1Re = r0 - r1;
            const a1Im = m0 - m1;
            const b0Re = r2 + r3;
            const b0Im = m2 + m3;
            const b1Re = r2 - r3;
            const b1Im = m2 - m3;
            real[i0] = a0Re + b0Re;
            imag[i0] = a0Im + b0Im;
            real[i1] = a1Re + b1Im;
            imag[i1] = a1Im - b1Re;
            real[i2] = a0Re - b0Re;
            imag[i2] = a0Im - b0Im;
            real[i3] = a1Re - b1Im;
            imag[i3] = a1Im + b1Re;
          }
          for (
            let j: i32 = 1, k1 = stride1, k2 = stride2;
            j < q;
            j++, k1 += stride1, k2 += stride2
          ) {
            const i0 = start + j;
            const i1 = i0 + q;
            const i2 = i0 + h;
            const i3 = i0 + t3;

            const w1Re = twRe[k1];
            const w1Im = twIm[k1];
            const w2Re = twRe[k2];
            const w2Im = twIm[k2];
            const w3Re = w1Re * w2Re - w1Im * w2Im;
            const w3Im = w1Re * w2Im + w1Im * w2Re;

            const r0 = real[i0];
            const m0 = imag[i0];
            const x1Re = real[i1];
            const x1Im = imag[i1];
            const x2Re = real[i2];
            const x2Im = imag[i2];
            const x3Re = real[i3];
            const x3Im = imag[i3];

            const p1Re = x1Re * w2Re - x1Im * w2Im;
            const p1Im = x1Re * w2Im + x1Im * w2Re;
            const p2Re = x2Re * w1Re - x2Im * w1Im;
            const p2Im = x2Re * w1Im + x2Im * w1Re;
            const p3Re = x3Re * w3Re - x3Im * w3Im;
            const p3Im = x3Re * w3Im + x3Im * w3Re;

            const a0Re = r0 + p1Re;
            const a0Im = m0 + p1Im;
            const a1Re = r0 - p1Re;
            const a1Im = m0 - p1Im;
            const b0Re = p2Re + p3Re;
            const b0Im = p2Im + p3Im;
            const b1Re = p2Re - p3Re;
            const b1Im = p2Im - p3Im;

            real[i0] = a0Re + b0Re;
            imag[i0] = a0Im + b0Im;
            real[i1] = a1Re + b1Im;
            imag[i1] = a1Im - b1Re;
            real[i2] = a0Re - b0Re;
            imag[i2] = a0Im - b0Im;
            real[i3] = a1Re - b1Im;
            imag[i3] = a1Im + b1Re;
          }
        }
      } else {
        for (let start: i32 = 0; start < n; start += size) {
          // j = 0: all twiddles are 1
          {
            const i0 = start;
            const i1 = start + q;
            const i2 = start + h;
            const i3 = start + t3;
            const r0 = real[i0];
            const m0 = imag[i0];
            const r1 = real[i1];
            const m1 = imag[i1];
            const r2 = real[i2];
            const m2 = imag[i2];
            const r3 = real[i3];
            const m3 = imag[i3];
            const a0Re = r0 + r1;
            const a0Im = m0 + m1;
            const a1Re = r0 - r1;
            const a1Im = m0 - m1;
            const b0Re = r2 + r3;
            const b0Im = m2 + m3;
            const b1Re = r2 - r3;
            const b1Im = m2 - m3;
            real[i0] = a0Re + b0Re;
            imag[i0] = a0Im + b0Im;
            real[i1] = a1Re - b1Im;
            imag[i1] = a1Im + b1Re;
            real[i2] = a0Re - b0Re;
            imag[i2] = a0Im - b0Im;
            real[i3] = a1Re + b1Im;
            imag[i3] = a1Im - b1Re;
          }
          for (
            let j: i32 = 1, k1 = stride1, k2 = stride2;
            j < q;
            j++, k1 += stride1, k2 += stride2
          ) {
            const i0 = start + j;
            const i1 = i0 + q;
            const i2 = i0 + h;
            const i3 = i0 + t3;

            const w1Re = twRe[k1];
            const w1Im = -twIm[k1];
            const w2Re = twRe[k2];
            const w2Im = -twIm[k2];
            const w3Re = w1Re * w2Re - w1Im * w2Im;
            const w3Im = w1Re * w2Im + w1Im * w2Re;

            const r0 = real[i0];
            const m0 = imag[i0];
            const x1Re = real[i1];
            const x1Im = imag[i1];
            const x2Re = real[i2];
            const x2Im = imag[i2];
            const x3Re = real[i3];
            const x3Im = imag[i3];

            const p1Re = x1Re * w2Re - x1Im * w2Im;
            const p1Im = x1Re * w2Im + x1Im * w2Re;
            const p2Re = x2Re * w1Re - x2Im * w1Im;
            const p2Im = x2Re * w1Im + x2Im * w1Re;
            const p3Re = x3Re * w3Re - x3Im * w3Im;
            const p3Im = x3Re * w3Im + x3Im * w3Re;

            const a0Re = r0 + p1Re;
            const a0Im = m0 + p1Im;
            const a1Re = r0 - p1Re;
            const a1Im = m0 - p1Im;
            const b0Re = p2Re + p3Re;
            const b0Im = p2Im + p3Im;
            const b1Re = p2Re - p3Re;
            const b1Im = p2Im - p3Im;

            real[i0] = a0Re + b0Re;
            imag[i0] = a0Im + b0Im;
            real[i1] = a1Re - b1Im;
            imag[i1] = a1Im + b1Re;
            real[i2] = a0Re - b0Re;
            imag[i2] = a0Im - b0Im;
            real[i3] = a1Re + b1Im;
            imag[i3] = a1Im - b1Re;
          }
        }
      }
    }
  }

  // Scale for inverse
  if (inverse) {
    const invN: f64 = 1.0 / n;
    for (let i: i32 = 0; i < n; i++) {
      real[i] *= invN;
      imag[i] *= invN;
    }
  }

  return { real, imag };
}

/**
 * FFT of a real power-of-two buffer. Pack its even and odd samples into one
 * half-length complex transform, then recover the two spectra by conjugation.
 */
export function fftRealCoreFloat64(input: Float64Array): {
  real: Float64Array;
  imag: Float64Array;
} {
  const n = input.length;
  if (n < 64) return fftCoreFloat64(input, undefined);
  const half = n / 2;
  const limit = Number.MAX_VALUE / n;
  const even = new Float64Array(half);
  const odd = new Float64Array(half);
  for (let k = 0; k < half; k++) {
    const a = input[2 * k];
    const b = input[2 * k + 1];
    if (!(Math.abs(a) <= limit && Math.abs(b) <= limit)) return fftCoreFloat64(input, undefined);
    even[k] = a;
    odd[k] = b;
  }
  const packed = fftCoreFloat64(even, odd);
  const real = new Float64Array(n);
  const imag = new Float64Array(n);
  const twiddles = forwardTwiddles(n);
  real[0] = packed.real[0] + packed.imag[0];
  real[half] = packed.real[0] - packed.imag[0];
  for (let k = 1; k < half; k++) {
    const mirror = half - k;
    const evenRe = (packed.real[k] + packed.real[mirror]) * 0.5;
    const evenIm = (packed.imag[k] - packed.imag[mirror]) * 0.5;
    const oddRe = (packed.imag[k] + packed.imag[mirror]) * 0.5;
    const oddIm = (packed.real[mirror] - packed.real[k]) * 0.5;
    const cos = twiddles.cos[k];
    const sin = twiddles.sin[k];
    const re = evenRe + (cos * oddRe - sin * oddIm);
    const im = evenIm + (cos * oddIm + sin * oddRe);
    real[k] = re;
    imag[k] = im;
    real[n - k] = re;
    imag[n - k] = -im;
  }
  return { real, imag };
}

function nextPow2AtLeast(n: i32): i32 {
  let p: i32 = 1;
  while (p < n) p <<= 1;
  return p;
}

/**
 * The phase `sign * pi * k^2 / n` of the Bluestein chirp, reduced to one turn first: `k^2 mod 2n`
 * is exact in integers, and `exp(i pi k^2 / n)` repeats with that period. Without the reduction
 * the angle reaches `pi * n`, and its rounding error (about `n * 1e-16`) is the error of the
 * whole transform. At n = 4093 the error against a direct DFT is 1.9e-10 before the reduction
 * and 6.7e-12 after. Past `k^2 = 2^53` the product is not exact, so the angle is used as it is.
 */
function chirpAngle(sign: f64, k: i32, n: i32): f64 {
  const kk: f64 = k * k;
  const reduced: f64 = kk <= Number.MAX_SAFE_INTEGER ? kk % (2 * n) : kk;
  return (sign * Math.PI * reduced) / n;
}

/**
 * The chirp and the filter spectrum of the length-n Bluestein transform. They depend on `n` and
 * the direction only, so a caller that transforms many segments of one length (csd, coherence,
 * stft) builds them once. The plan is read-only: the transform reads it and never writes to it.
 * A plan larger than the byte cap is built on each call and not kept. The result bits equal the
 * ones of a plan built for each call, because the same code builds both.
 *
 * The byte count is 8 * (2 * n + 2 * convLen): the chirp and the filter spectrum, each in two
 * buffers. The cache removes the chirp build and one of the three length-`convLen` transforms.
 */
function bluesteinPlan(n: i32, inverse: boolean): BluesteinPlan {
  const key = n * 2 + (inverse ? 1 : 0);
  const hit = bluesteinCache.get(key);
  if (hit) {
    bluesteinCache.delete(key);
    hit.tick = ++cacheTick;
    bluesteinCache.set(key, hit);
    return hit.value;
  }

  const sign: f64 = inverse ? 1 : -1;
  const convLen: i32 = nextPow2AtLeast(2 * n - 1);
  const chirpRe = new Float64Array(n);
  const chirpIm = new Float64Array(n);
  const hRe = new Float64Array(convLen);
  const hIm = new Float64Array(convLen);
  for (let k: i32 = 0; k < n; k++) {
    const ang: f64 = chirpAngle(sign, k, n);
    const cRe: f64 = Math.cos(ang);
    const cIm: f64 = Math.sin(ang);
    chirpRe[k] = cRe;
    chirpIm[k] = cIm;
    // h = conj(chirp), wrapped: h[convLen - k] = h[k].
    hRe[k] = cRe;
    hIm[k] = -cIm;
    if (k > 0) {
      hRe[convLen - k] = cRe;
      hIm[convLen - k] = -cIm;
    }
  }
  const H = fftCoreFloat64(hRe, hIm, false);
  const bytes: i32 = 8 * (2 * n + 2 * convLen);
  const plan: BluesteinPlan = {
    chirpRe,
    chirpIm,
    filterRe: H.real,
    filterIm: H.imag,
    convLen,
    bytes,
  };
  if (bytes <= twiddleCacheMaxBytes) {
    // The twiddle table of `convLen` points was cached by the transform above; eviction keeps
    // the most recently used entries, so the table stays.
    evictCachesDownTo(twiddleCacheMaxBytes - bytes);
    bluesteinCache.set(key, { value: { ...plan, n, inverse }, tick: ++cacheTick });
    bluesteinCacheBytes += bytes;
  }
  return plan;
}

/**
 * Length-n DFT on flat buffers. Power-of-two lengths use the radix-2 core.
 * Every other length uses Bluestein's algorithm (chirp-z) so the result is the
 * same transform as NumPy `np.fft.fft` / `np.fft.ifft`, not a zero-padded radix-2.
 *
 * `inverse` applies the 1/n scale. n = 0 returns empty buffers. n = 1 is the input.
 */
export function fftExactFloat64(
  realIn: Float64Array,
  imagIn?: Float64Array,
  inverse: boolean = false
): { real: Float64Array; imag: Float64Array } {
  const n: i32 = realIn.length;
  if (n === 0) return { real: new Float64Array(0), imag: new Float64Array(0) };
  if (n === 1) {
    const real = new Float64Array([realIn[0] ?? 0]);
    const imag = new Float64Array([imagIn?.[0] ?? 0]);
    return { real, imag };
  }
  if ((n & (n - 1)) === 0) {
    if (imagIn === undefined && !inverse) return fftRealCoreFloat64(realIn);
    return fftCoreFloat64(realIn, imagIn, inverse);
  }

  const { chirpRe, chirpIm, filterRe: Hre, filterIm: Him, convLen } = bluesteinPlan(n, inverse);
  const yRe = new Float64Array(convLen);
  const yIm = new Float64Array(convLen);

  for (let k: i32 = 0; k < n; k++) {
    const cRe: f64 = chirpRe[k]!;
    const cIm: f64 = chirpIm[k]!;
    const xRe: f64 = realIn[k] ?? 0;
    const xIm: f64 = imagIn?.[k] ?? 0;
    // y = x * chirp. kn = (k² + n² - (k-n)²) / 2.
    yRe[k] = xRe * cRe - xIm * cIm;
    yIm[k] = xRe * cIm + xIm * cRe;
  }

  const Y = fftCoreFloat64(yRe, yIm, false);
  const prodRe = new Float64Array(convLen);
  const prodIm = new Float64Array(convLen);
  for (let i: i32 = 0; i < convLen; i++) {
    prodRe[i] = Y.real[i]! * Hre[i]! - Y.imag[i]! * Him[i]!;
    prodIm[i] = Y.real[i]! * Him[i]! + Y.imag[i]! * Hre[i]!;
  }
  const conv = fftCoreFloat64(prodRe, prodIm, true);

  const real = new Float64Array(n);
  const imag = new Float64Array(n);
  const scale: f64 = inverse ? 1 / n : 1;
  for (let k: i32 = 0; k < n; k++) {
    const cRe: f64 = chirpRe[k]!;
    const cIm: f64 = chirpIm[k]!;
    const re: f64 = conv.real[k]! * cRe - conv.imag[k]! * cIm;
    const im: f64 = conv.real[k]! * cIm + conv.imag[k]! * cRe;
    real[k] = re * scale;
    imag[k] = im * scale;
  }
  return { real, imag };
}
