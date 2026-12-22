/**
 * Additional NumPy 2.5.5 bit-exact BitGenerators ({@link MT19937}, {@link Philox}, {@link SFC64})
 * plus L'Ecuyer's {@link MRG32k3a} backing MATLAB `RandStream('combRecursive')`.
 */

import {
  assertRngNonNegInt,
  type BitGeneratorState,
  type MRG32k3aState,
  type MT19937State,
  type PhiloxState,
  type SFC64State,
} from './types.js';
import { type SeedInput } from './seed-sequence.js';
import { BitGenerator, BitGenerator64, INV_2_POW_53 } from './bit-generator.js';

const MASK64 = (1n << 64n) - 1n;

// ---------------------------------------------------------------------------
// MT19937 (NumPy 2.5.5 bit-exact + legacy init_genrand for MATLAB twister)
// ---------------------------------------------------------------------------

const MT_N = 624;
const MT_M = 397;
const MT_MATRIX_A = 0x9908b0df;
const MT_UPPER_MASK = 0x80000000;
const MT_LOWER_MASK = 0x7fffffff;

/**
 * Haramoto et al. (2008) 2^128 jump polynomial `x^(2^128) mod M(x)` for MT19937
 * (624 little-endian uint32 words encoded as base64; matches NumPy `MT19937.jumped(1)` bit-for-bit).
 */
const MT19937_POLY128_B64 =
  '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';

let cachedMtPoly128: Uint32Array | null = null;

function decodeBase64ToUint32LE(b64: string): Uint32Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Int8Array(128).fill(-1);
  for (let i = 0; i < alphabet.length; i++) {
    lookup[alphabet.charCodeAt(i)] = i;
  }
  let pad = 0;
  if (b64.endsWith('==')) pad = 2;
  else if (b64.endsWith('=')) pad = 1;
  const byteLen = (b64.length * 3) / 4 - pad;
  const bytes = new Uint8Array(byteLen);
  let outIdx = 0;
  for (let i = 0; i < b64.length; i += 4) {
    const c0 = lookup[b64.charCodeAt(i)];
    const c1 = lookup[b64.charCodeAt(i + 1)];
    const c2 = b64[i + 2] === '=' ? 0 : lookup[b64.charCodeAt(i + 2)];
    const c3 = b64[i + 3] === '=' ? 0 : lookup[b64.charCodeAt(i + 3)];
    const triple = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3;
    bytes[outIdx++] = (triple >>> 16) & 0xff;
    if (outIdx < byteLen) bytes[outIdx++] = (triple >>> 8) & 0xff;
    if (outIdx < byteLen) bytes[outIdx++] = triple & 0xff;
  }
  const words = new Uint32Array(byteLen / 4);
  for (let i = 0; i < words.length; i++) {
    const o = i * 4;
    words[i] = (bytes[o] | (bytes[o + 1] << 8) | (bytes[o + 2] << 16) | (bytes[o + 3] << 24)) >>> 0;
  }
  return words;
}

function getMtPoly128(): Uint32Array {
  if (cachedMtPoly128 === null) {
    cachedMtPoly128 = decodeBase64ToUint32LE(MT19937_POLY128_B64);
  }
  return cachedMtPoly128;
}

function mtTwist(key: Uint32Array): void {
  let y = 0;
  for (let i = 0; i < MT_N - MT_M; i++) {
    y = (key[i] & MT_UPPER_MASK) | (key[i + 1] & MT_LOWER_MASK);
    key[i] = (key[i + MT_M] ^ (y >>> 1) ^ ((y & 1) !== 0 ? MT_MATRIX_A : 0)) >>> 0;
  }
  for (let i = MT_N - MT_M; i < MT_N - 1; i++) {
    y = (key[i] & MT_UPPER_MASK) | (key[i + 1] & MT_LOWER_MASK);
    key[i] = (key[i + (MT_M - MT_N)] ^ (y >>> 1) ^ ((y & 1) !== 0 ? MT_MATRIX_A : 0)) >>> 0;
  }
  y = (key[MT_N - 1] & MT_UPPER_MASK) | (key[0] & MT_LOWER_MASK);
  key[MT_N - 1] = (key[MT_M - 1] ^ (y >>> 1) ^ ((y & 1) !== 0 ? MT_MATRIX_A : 0)) >>> 0;
}

/**
 * Mersenne Twister 19937 BitGenerator matching `numpy.random.MT19937` (NumPy 2.5.5, bit-exact),
 * with {@link MT19937.fromLegacySeed} for classic `init_genrand` / MATLAB `twister` streams.
 *
 * @example
 * ```ts
 * const mt = new MT19937(0);
 * mt.nextUint32(); // 2058676884
 * ```
 */
export class MT19937 extends BitGenerator {
  readonly name = 'MT19937';

  private _key: Uint32Array;
  private _pos: number;

  /**
   * Create a new {@link MT19937} seeded via {@link SeedSequence} (NumPy 2.5.5 protocol).
   *
   * @param seed - Optional seed integer, bigint, array, `Uint32Array`, `SeedSequence`, or `null`.
   */
  constructor(seed?: SeedInput) {
    super(seed);
    const key = this.seedSeq.generateState(MT_N, 'uint32');
    key[0] = MT_UPPER_MASK;
    this._key = key;
    this._pos = MT_N - 1; // NumPy MT19937 initializes pos = 623
  }

  /**
   * Construct an {@link MT19937} initialized with the classic Matsumoto & Nishimura
   * `init_genrand` (32-bit integer) or `init_by_array` algorithm.
   *
   * Used by MATLAB `rng(seed, 'twister')` / `RandStream('mt19937ar')` (where seed `0` maps
   * to `5489`, yielding `[0.8147236863931789, 0.9057919370756192, ...]`).
   *
   * @param seed - Non-negative 32-bit integer seed or array of 32-bit integer seeds.
   * @returns A legacy-seeded {@link MT19937} instance.
   */
  static fromLegacySeed(seed: number | readonly number[]): MT19937 {
    const inst = new MT19937(0);
    const key = new Uint32Array(MT_N);
    if (typeof seed === 'number') {
      if (!Number.isInteger(seed) || !Number.isFinite(seed) || seed < 0 || seed > 0xffffffff) {
        throw new RangeError(
          `MT19937.fromLegacySeed: seed must be an integer in [0, 2^32 - 1] (got ${seed})`
        );
      }
      key[0] = seed >>> 0;
      for (let i = 1; i < MT_N; i++) {
        const prev = key[i - 1];
        key[i] = (Math.imul(1812433253, prev ^ (prev >>> 30)) + i) >>> 0;
      }
    } else if (Array.isArray(seed) && seed.length > 0) {
      key[0] = 19650218;
      for (let i = 1; i < MT_N; i++) {
        const prev = key[i - 1];
        key[i] = (Math.imul(1812433253, prev ^ (prev >>> 30)) + i) >>> 0;
      }
      let i = 1;
      let j = 0;
      let k = Math.max(MT_N, seed.length);
      for (; k > 0; k--) {
        const prev = key[i - 1];
        const s = seed[j] >>> 0;
        key[i] = ((key[i] ^ Math.imul(prev ^ (prev >>> 30), 1664525)) + s + j) >>> 0;
        i++;
        j++;
        if (i >= MT_N) {
          key[0] = key[MT_N - 1];
          i = 1;
        }
        if (j >= seed.length) j = 0;
      }
      for (k = MT_N - 1; k > 0; k--) {
        const prev = key[i - 1];
        key[i] = ((key[i] ^ Math.imul(prev ^ (prev >>> 30), 1566083941)) - i) >>> 0;
        i++;
        if (i >= MT_N) {
          key[0] = key[MT_N - 1];
          i = 1;
        }
      }
      key[0] = MT_UPPER_MASK;
    } else {
      throw new TypeError(
        'MT19937.fromLegacySeed: seed must be a uint32 or non-empty uint32 array'
      );
    }
    inst._key = key;
    inst._pos = MT_N;
    return inst;
  }

  /** Return the next tempered 32-bit unsigned integer from the Mersenne Twister. */
  override nextUint32(): number {
    if (this._pos >= MT_N) {
      mtTwist(this._key);
      this._pos = 0;
    }
    let y = this._key[this._pos++];
    y = (y ^ (y >>> 11)) >>> 0;
    y = (y ^ ((y << 7) & 0x9d2c5680)) >>> 0;
    y = (y ^ ((y << 15) & 0xefc60000)) >>> 0;
    y = (y ^ (y >>> 18)) >>> 0;
    return y >>> 0;
  }

  /** Populate `rawHi` then `rawLo` from two consecutive 32-bit draws (`(a << 32) | b`). */
  override nextRaw64ToParts(): void {
    const hi = this.nextUint32();
    const lo = this.nextUint32();
    this._rawHi = hi;
    this._rawLo = lo;
  }

  /**
   * Return the next 53-bit double in `[0, 1)` matching NumPy's `mt19937_next_double`
   * and MATLAB's `mt19937ar`: `((a >>> 5) * 67108864 + (b >>> 6)) * 2^-53`.
   *
   * @returns Uniform float64 in `[0, 1)`.
   */
  override nextDouble(): number {
    const a = this.nextUint32() >>> 5;
    const b = this.nextUint32() >>> 6;
    return (a * 67108864.0 + b) * INV_2_POW_53;
  }

  /**
   * Return one raw uint32 or a `Uint32Array` of `size` raw uint32 words
   * (matching NumPy `MT19937.random_raw`).
   *
   * @param size - Optional count of 32-bit raw words.
   * @returns Single uint32 number or `Uint32Array`.
   */
  override randomRaw(size?: number): number | Uint32Array {
    if (size === undefined) {
      return this.nextUint32();
    }
    assertRngNonNegInt('MT19937.randomRaw', 'size', size);
    const out = new Uint32Array(size);
    for (let i = 0; i < size; i++) {
      out[i] = this.nextUint32();
    }
    return out;
  }

  /**
   * Return a new {@link MT19937} instance whose state is jumped ahead by `jumps * 2^128`
   * steps using Haramoto et al.'s (2008) F_2 polynomial algorithm (bit-exact with NumPy 2.5.5).
   *
   * @param jumps - Non-negative integer number of 2^128-step jumps (default `1`).
   * @returns New jumped {@link MT19937} instance.
   */
  jumped(jumps = 1): MT19937 {
    assertRngNonNegInt('MT19937.jumped', 'jumps', jumps);
    const clone = new MT19937(this.seedSeq);
    const key = new Uint32Array(this._key);
    let pos = this._pos;
    const poly = getMtPoly128();
    const acc = new Uint32Array(MT_N);

    for (let iter = 0; iter < jumps; iter++) {
      acc.fill(0);
      if (pos >= MT_N) pos = 0;
      for (let w = 0; w < MT_N; w++) {
        const word = poly[w];
        const maxBit = w === MT_N - 1 ? 1 : 32; // total 19937 bits = 623 * 32 + 1
        for (let b = 0; b < maxBit; b++) {
          if (((word >>> b) & 1) !== 0) {
            for (let j = 0; j < MT_N; j++) {
              const srcIdx = j + pos;
              acc[j] = (acc[j] ^ key[srcIdx < MT_N ? srcIdx : srcIdx - MT_N]) >>> 0;
            }
          }
          const nextPos = pos + 1 < MT_N ? pos + 1 : 0;
          const mPos = pos + MT_M < MT_N ? pos + MT_M : pos + MT_M - MT_N;
          const y = (key[pos] & MT_UPPER_MASK) | (key[nextPos] & MT_LOWER_MASK);
          key[pos] = (key[mPos] ^ (y >>> 1) ^ ((y & 1) !== 0 ? MT_MATRIX_A : 0)) >>> 0;
          pos = nextPos;
        }
      }
      key.set(acc);
      pos = 0;
    }

    clone._key = key;
    clone._pos = pos;
    return clone;
  }

  /**
   * Spawn `nChildren` independent child {@link MT19937} generators.
   *
   * @param nChildren - Number of child generators to spawn.
   * @returns Array of `nChildren` independent {@link MT19937} instances.
   */
  override spawn(nChildren: number): MT19937[] {
    assertRngNonNegInt('MT19937.spawn', 'nChildren', nChildren);
    return this.seedSeq.spawn(nChildren).map((seq) => new MT19937(seq));
  }

  /** Snapshot of the 624-word Mersenne Twister key array and cursor position. */
  override get state(): MT19937State {
    return {
      bitGenerator: 'MT19937',
      state: {
        key: new Uint32Array(this._key),
        pos: this._pos,
      },
    };
  }

  override set state(value: BitGeneratorState) {
    if (value.bitGenerator !== 'MT19937') {
      throw new TypeError(
        `MT19937.state: expected state for 'MT19937', got '${value.bitGenerator}'`
      );
    }
    if (value.state.key.length !== MT_N) {
      throw new RangeError(`MT19937.state: key length must be ${MT_N}`);
    }
    if (!Number.isInteger(value.state.pos) || value.state.pos < 0 || value.state.pos > MT_N) {
      throw new RangeError(`MT19937.state: pos must be an integer in [0, ${MT_N}]`);
    }
    this._key = new Uint32Array(value.state.key);
    this._pos = value.state.pos;
  }
}

// ---------------------------------------------------------------------------
// Philox 4x64-10 (NumPy 2.5.5 bit-exact)
// ---------------------------------------------------------------------------

const PHILOX_M0 = 0xd2e7470ee14c6c93n;
const PHILOX_M1 = 0xca5a826395121157n;
const PHILOX_W0 = 0x9e3779b97f4a7c15n;
const PHILOX_W1 = 0xbb67ae8584caa73bn;

/** Options for constructing a {@link Philox} counter-based BitGenerator. */
export interface PhiloxOptions {
  /** Initial 256-bit counter as a bigint, number, or 4-element uint64 array. */
  counter?: number | bigint | readonly (number | bigint)[] | BigUint64Array;
  /** Explicit 128-bit key as a bigint, number, or 2-element uint64 array (overrides seed key). */
  key?: number | bigint | readonly (number | bigint)[] | BigUint64Array;
}

function parsePhiloxWords(
  fn: string,
  name: string,
  value: number | bigint | readonly (number | bigint)[] | BigUint64Array,
  length: number
): BigUint64Array {
  const out = new BigUint64Array(length);
  if (typeof value === 'number') {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`${fn}: ${name} must be a non-negative integer`);
    }
    out[0] = BigInt(value) & MASK64;
    return out;
  }
  if (typeof value === 'bigint') {
    if (value < 0n) {
      throw new RangeError(`${fn}: ${name} must be non-negative`);
    }
    let rem = value;
    for (let i = 0; i < length; i++) {
      out[i] = rem & MASK64;
      rem >>= 64n;
    }
    return out;
  }
  if (value instanceof BigUint64Array || Array.isArray(value)) {
    if (value.length > length) {
      throw new RangeError(`${fn}: ${name} length must be <= ${length}`);
    }
    for (let i = 0; i < value.length; i++) {
      const elem = value[i];
      if (typeof elem === 'bigint') {
        if (elem < 0n) throw new RangeError(`${fn}: ${name}[${i}] must be non-negative`);
        out[i] = elem & MASK64;
      } else if (typeof elem === 'number' && Number.isInteger(elem) && elem >= 0) {
        out[i] = BigInt(elem) & MASK64;
      } else {
        throw new TypeError(`${fn}: ${name}[${i}] must be a non-negative integer or bigint`);
      }
    }
    return out;
  }
  throw new TypeError(`${fn}: invalid ${name}`);
}

/**
 * Counter-based Philox 4x64-10 BitGenerator matching `numpy.random.Philox` (NumPy 2.5.5, bit-exact).
 *
 * Uses a 256-bit counter, 128-bit key, and 10 Philox rounds generating 4 × 64-bit words per block.
 *
 * @example
 * ```ts
 * const ph = new Philox(0);
 * ph.nextUint64(); // 259491006799949737n
 * ```
 */
export class Philox extends BitGenerator64 {
  readonly name = 'Philox';

  private _counter: BigUint64Array;
  private _key: BigUint64Array;
  private _buffer: BigUint64Array;
  private _bufferPos: number;

  /**
   * Create a new {@link Philox} BitGenerator.
   *
   * @param seed - Optional seed integer, bigint, array, `Uint32Array`, `SeedSequence`, or `null`.
   * @param options - Optional explicit `counter` and `key` overrides.
   */
  constructor(seed?: SeedInput, options?: PhiloxOptions) {
    super(seed);
    this._key =
      options?.key !== undefined
        ? parsePhiloxWords('Philox', 'key', options.key, 2)
        : this.seedSeq.generateState(2, 'uint64');
    this._counter =
      options?.counter !== undefined
        ? parsePhiloxWords('Philox', 'counter', options.counter, 4)
        : new BigUint64Array(4);
    this._buffer = new BigUint64Array(4);
    this._bufferPos = 4;
  }

  private _incrementCounter(): void {
    for (let i = 0; i < 4; i++) {
      const next = (this._counter[i] + 1n) & MASK64;
      this._counter[i] = next;
      if (next !== 0n) break;
    }
  }

  private _refillBuffer(): void {
    // NumPy increments the 256-bit counter BEFORE applying the 10 Philox rounds.
    this._incrementCounter();
    let c0 = this._counter[0];
    let c1 = this._counter[1];
    let c2 = this._counter[2];
    let c3 = this._counter[3];
    let k0 = this._key[0];
    let k1 = this._key[1];

    for (let round = 0; round < 10; round++) {
      const p0 = PHILOX_M0 * c0;
      const lo0 = p0 & MASK64;
      const hi0 = (p0 >> 64n) & MASK64;
      const p1 = PHILOX_M1 * c2;
      const lo1 = p1 & MASK64;
      const hi1 = (p1 >> 64n) & MASK64;

      c0 = (hi1 ^ c1 ^ k0) & MASK64;
      c1 = lo1;
      c2 = (hi0 ^ c3 ^ k1) & MASK64;
      c3 = lo0;

      k0 = (k0 + PHILOX_W0) & MASK64;
      k1 = (k1 + PHILOX_W1) & MASK64;
    }

    this._buffer[0] = c0;
    this._buffer[1] = c1;
    this._buffer[2] = c2;
    this._buffer[3] = c3;
    this._bufferPos = 0;
  }

  override nextRaw64ToParts(): void {
    if (this._bufferPos >= 4) {
      this._refillBuffer();
    }
    const word = this._buffer[this._bufferPos++];
    this._rawLo = Number(word & 0xffffffffn);
    this._rawHi = Number((word >> 32n) & 0xffffffffn);
  }

  /**
   * Advance the 256-bit counter by `delta` blocks (4 × 64-bit draws per block),
   * matching `numpy.random.Philox.advance(delta)`.
   *
   * @param delta - Non-negative integer or bigint step added to the 256-bit counter.
   * @returns `this` for chaining.
   */
  advance(delta: number | bigint): this {
    let d: bigint;
    if (typeof delta === 'bigint') {
      if (delta < 0n) throw new RangeError('Philox.advance: delta must be non-negative');
      d = delta;
    } else if (typeof delta === 'number' && Number.isInteger(delta) && delta >= 0) {
      d = BigInt(delta);
    } else {
      throw new TypeError('Philox.advance: delta must be a non-negative integer or bigint');
    }
    let carry = d;
    for (let i = 0; i < 4 && carry > 0n; i++) {
      const sum = this._counter[i] + (carry & MASK64);
      this._counter[i] = sum & MASK64;
      carry = (carry >> 64n) + (sum >> 64n);
    }
    this._bufferPos = 4;
    this._hasUint32 = 0;
    this._uinteger = 0;
    return this;
  }

  /**
   * Return a new {@link Philox} instance jumped ahead by `jumps * 2^128` counter steps,
   * matching `numpy.random.Philox.jumped(jumps)`.
   *
   * @param jumps - Non-negative integer number of jumps (default `1`).
   * @returns New jumped {@link Philox} instance.
   */
  jumped(jumps = 1): Philox {
    assertRngNonNegInt('Philox.jumped', 'jumps', jumps);
    const clone = new Philox(this.seedSeq, {
      key: this._key,
      counter: this._counter,
    });
    let carry = BigInt(jumps);
    for (let i = 2; i < 4 && carry > 0n; i++) {
      const sum = clone._counter[i] + (carry & MASK64);
      clone._counter[i] = sum & MASK64;
      carry = (carry >> 64n) + (sum >> 64n);
    }
    clone._bufferPos = 4;
    clone._hasUint32 = 0;
    clone._uinteger = 0;
    return clone;
  }

  /**
   * Spawn `nChildren` independent child {@link Philox} generators.
   *
   * @param nChildren - Number of child generators to spawn.
   * @returns Array of `nChildren` independent {@link Philox} instances.
   */
  override spawn(nChildren: number): Philox[] {
    assertRngNonNegInt('Philox.spawn', 'nChildren', nChildren);
    return this.seedSeq.spawn(nChildren).map((seq) => new Philox(seq));
  }

  /** Snapshot of counter, key, buffer, bufferPos, and 32-bit cache. */
  override get state(): PhiloxState {
    return {
      bitGenerator: 'Philox',
      state: {
        counter: new BigUint64Array(this._counter),
        key: new BigUint64Array(this._key),
      },
      buffer: new BigUint64Array(this._buffer),
      bufferPos: this._bufferPos,
      hasUint32: this._hasUint32,
      uinteger: this._uinteger >>> 0,
    };
  }

  override set state(value: BitGeneratorState) {
    if (value.bitGenerator !== 'Philox') {
      throw new TypeError(`Philox.state: expected state for 'Philox', got '${value.bitGenerator}'`);
    }
    if (
      value.state.counter.length !== 4 ||
      value.state.key.length !== 2 ||
      value.buffer.length !== 4
    ) {
      throw new RangeError('Philox.state: invalid array lengths');
    }
    if (!Number.isInteger(value.bufferPos) || value.bufferPos < 0 || value.bufferPos > 4) {
      throw new RangeError('Philox.state: bufferPos must be an integer in [0, 4]');
    }
    this._counter = new BigUint64Array(value.state.counter);
    this._key = new BigUint64Array(value.state.key);
    this._buffer = new BigUint64Array(value.buffer);
    this._bufferPos = value.bufferPos;
    this._hasUint32 = value.hasUint32 ? 1 : 0;
    this._uinteger = value.uinteger >>> 0;
  }
}

// ---------------------------------------------------------------------------
// SFC64 (NumPy 2.5.5 bit-exact)
// ---------------------------------------------------------------------------

/**
 * Small Fast Chaotic 64-bit BitGenerator matching `numpy.random.SFC64` (NumPy 2.5.5, bit-exact).
 *
 * Uses four 64-bit state words `[a, b, c, w]` (Chris Doty-Humphrey's PractRand SFC64)
 * seeded from `SeedSequence.generateState(3, 'uint64')` plus `w = 1` and 12 warmup rounds.
 *
 * @example
 * ```ts
 * const sfc = new SFC64(0);
 * sfc.nextUint64(); // 10490465040999277362n
 * ```
 */
export class SFC64 extends BitGenerator64 {
  readonly name = 'SFC64';

  // Store each 64-bit word as (lo, hi) unsigned 32-bit limbs for zero-BigInt hot path.
  private _aLo = 0;
  private _aHi = 0;
  private _bLo = 0;
  private _bHi = 0;
  private _cLo = 0;
  private _cHi = 0;
  private _wLo = 1;
  private _wHi = 0;

  /**
   * Create a new {@link SFC64} BitGenerator seeded from `seed`.
   *
   * @param seed - Optional integer, bigint, array, `Uint32Array`, `SeedSequence`, or `null`.
   */
  constructor(seed?: SeedInput) {
    super(seed);
    const init = this.seedSeq.generateState(3, 'uint64');
    this._setWords(init[0], init[1], init[2], 1n);
    for (let i = 0; i < 12; i++) {
      this.nextRaw64ToParts();
    }
  }

  private _setWords(a: bigint, b: bigint, c: bigint, w: bigint): void {
    this._aLo = Number(a & 0xffffffffn);
    this._aHi = Number((a >> 32n) & 0xffffffffn);
    this._bLo = Number(b & 0xffffffffn);
    this._bHi = Number((b >> 32n) & 0xffffffffn);
    this._cLo = Number(c & 0xffffffffn);
    this._cHi = Number((c >> 32n) & 0xffffffffn);
    this._wLo = Number(w & 0xffffffffn);
    this._wHi = Number((w >> 32n) & 0xffffffffn);
  }

  /** Step SFC64 in pure 32-bit limb arithmetic (zero BigInt allocation). */
  override nextRaw64ToParts(): void {
    // tmp = (a + b + w) mod 2^64
    const sumLo = this._aLo + this._bLo + this._wLo;
    const tmpLo = sumLo >>> 0;
    const carry0 = Math.floor(sumLo / 4294967296);
    const tmpHi = (this._aHi + this._bHi + this._wHi + carry0) >>> 0;

    // w = (w + 1) mod 2^64
    const nextWLo = (this._wLo + 1) >>> 0;
    if (nextWLo === 0) {
      this._wHi = (this._wHi + 1) >>> 0;
    }
    this._wLo = nextWLo;

    // a = b ^ (b >> 11)
    const bShrLo = ((this._bLo >>> 11) | (this._bHi << 21)) >>> 0;
    const bShrHi = this._bHi >>> 11;
    this._aLo = (this._bLo ^ bShrLo) >>> 0;
    this._aHi = (this._bHi ^ bShrHi) >>> 0;

    // b = (c + (c << 3)) mod 2^64
    const cShlLo = (this._cLo << 3) >>> 0;
    const cShlHi = ((this._cHi << 3) | (this._cLo >>> 29)) >>> 0;
    const bSumLo = this._cLo + cShlLo;
    this._bLo = bSumLo >>> 0;
    this._bHi = (this._cHi + cShlHi + Math.floor(bSumLo / 4294967296)) >>> 0;

    // c = (rotl64(c, 24) + tmp) mod 2^64
    const rotLo = ((this._cLo << 24) | (this._cHi >>> 8)) >>> 0;
    const rotHi = ((this._cHi << 24) | (this._cLo >>> 8)) >>> 0;
    const cSumLo = rotLo + tmpLo;
    this._cLo = cSumLo >>> 0;
    this._cHi = (rotHi + tmpHi + Math.floor(cSumLo / 4294967296)) >>> 0;

    this._rawLo = tmpLo;
    this._rawHi = tmpHi;
  }

  /**
   * Spawn `nChildren` independent child {@link SFC64} generators.
   *
   * @param nChildren - Number of child generators to spawn.
   * @returns Array of `nChildren` independent {@link SFC64} instances.
   */
  override spawn(nChildren: number): SFC64[] {
    assertRngNonNegInt('SFC64.spawn', 'nChildren', nChildren);
    return this.seedSeq.spawn(nChildren).map((seq) => new SFC64(seq));
  }

  /** Snapshot of the 4 × uint64 internal state and 32-bit cache. */
  override get state(): SFC64State {
    const arr = new BigUint64Array(4);
    arr[0] = (BigInt(this._aHi >>> 0) << 32n) | BigInt(this._aLo >>> 0);
    arr[1] = (BigInt(this._bHi >>> 0) << 32n) | BigInt(this._bLo >>> 0);
    arr[2] = (BigInt(this._cHi >>> 0) << 32n) | BigInt(this._cLo >>> 0);
    arr[3] = (BigInt(this._wHi >>> 0) << 32n) | BigInt(this._wLo >>> 0);
    return {
      bitGenerator: 'SFC64',
      state: { state: arr },
      hasUint32: this._hasUint32,
      uinteger: this._uinteger >>> 0,
    };
  }

  override set state(value: BitGeneratorState) {
    if (value.bitGenerator !== 'SFC64') {
      throw new TypeError(`SFC64.state: expected state for 'SFC64', got '${value.bitGenerator}'`);
    }
    if (value.state.state.length !== 4) {
      throw new RangeError('SFC64.state: state array must have length 4');
    }
    const s = value.state.state;
    this._setWords(s[0], s[1], s[2], s[3]);
    this._hasUint32 = value.hasUint32 ? 1 : 0;
    this._uinteger = value.uinteger >>> 0;
  }
}

// ---------------------------------------------------------------------------
// MRG32k3a (L'Ecuyer 1999, backing MATLAB RandStream('combRecursive'))
// ---------------------------------------------------------------------------

const MRG_M1 = 4294967087; // 2^32 - 209
const MRG_M2 = 4294944443; // 2^32 - 22853
const MRG_NORM = 1 / 4294967088; // 1 / (M1 + 1)

// L'Ecuyer (2002) substream jump matrices (2^76 steps per substream)
const A1_P76: readonly (readonly [bigint, bigint, bigint])[] = [
  [82758667n, 1871391091n, 4127413238n],
  [3672831523n, 69195019n, 1871391091n],
  [3672091415n, 3528743235n, 69195019n],
];
const A2_P76: readonly (readonly [bigint, bigint, bigint])[] = [
  [1511326704n, 3759209742n, 1610795712n],
  [4292754251n, 1511326704n, 3889917532n],
  [3859662829n, 4292754251n, 3708466080n],
];

type Mat3Big = [[bigint, bigint, bigint], [bigint, bigint, bigint], [bigint, bigint, bigint]];

function matMulMod3(
  a: readonly (readonly [bigint, bigint, bigint])[],
  b: readonly (readonly [bigint, bigint, bigint])[],
  mod: bigint
): Mat3Big {
  const res: Mat3Big = [
    [0n, 0n, 0n],
    [0n, 0n, 0n],
    [0n, 0n, 0n],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let acc = 0n;
      for (let k = 0; k < 3; k++) {
        acc = (acc + a[i][k] * b[k][j]) % mod;
      }
      res[i][j] = acc;
    }
  }
  return res;
}

function matPowMod3(
  base: readonly (readonly [bigint, bigint, bigint])[],
  exp: number,
  mod: bigint
): Mat3Big {
  let result: Mat3Big = [
    [1n, 0n, 0n],
    [0n, 1n, 0n],
    [0n, 0n, 1n],
  ];
  let cur: Mat3Big = [
    [base[0][0], base[0][1], base[0][2]],
    [base[1][0], base[1][1], base[1][2]],
    [base[2][0], base[2][1], base[2][2]],
  ];
  let e = exp;
  while (e > 0) {
    if ((e & 1) !== 0) {
      result = matMulMod3(result, cur, mod);
    }
    e = Math.floor(e / 2);
    if (e > 0) {
      cur = matMulMod3(cur, cur, mod);
    }
  }
  return result;
}

function matVecMod3(
  mat: readonly (readonly [bigint, bigint, bigint])[],
  vec: [number, number, number],
  mod: bigint
): [number, number, number] {
  const v0 = BigInt(vec[0]);
  const v1 = BigInt(vec[1]);
  const v2 = BigInt(vec[2]);
  return [
    Number((mat[0][0] * v0 + mat[0][1] * v1 + mat[0][2] * v2) % mod),
    Number((mat[1][0] * v0 + mat[1][1] * v1 + mat[1][2] * v2) % mod),
    Number((mat[2][0] * v0 + mat[2][1] * v1 + mat[2][2] * v2) % mod),
  ];
}

/**
 * L'Ecuyer's MRG32k3a combined multiple recursive BitGenerator (period ~2^191)
 * backing MATLAB `RandStream('combRecursive')` / `rng(seed, 'combRecursive')`
 * with exact 2^76-step substream jumping.
 */
export class MRG32k3a extends BitGenerator {
  readonly name = 'MRG32k3a';

  private _s10: number;
  private _s11: number;
  private _s12: number;
  private _s20: number;
  private _s21: number;
  private _s22: number;

  /**
   * Create a new {@link MRG32k3a} BitGenerator.
   *
   * @param seed - Optional integer seed or `SeedInput` (default `0` uses L'Ecuyer's canonical `[12345, ..., 12345]`).
   */
  constructor(seed?: SeedInput) {
    super(seed);
    if (seed === 0 || seed === undefined) {
      this._s10 = 12345;
      this._s11 = 12345;
      this._s12 = 12345;
      this._s20 = 12345;
      this._s21 = 12345;
      this._s22 = 12345;
    } else {
      const words = this.seedSeq.generateState(6, 'uint32');
      this._s10 = words[0] % MRG_M1;
      this._s11 = words[1] % MRG_M1;
      this._s12 = words[2] % MRG_M1;
      if (this._s10 === 0 && this._s11 === 0 && this._s12 === 0) this._s10 = 1;
      this._s20 = words[3] % MRG_M2;
      this._s21 = words[4] % MRG_M2;
      this._s22 = words[5] % MRG_M2;
      if (this._s20 === 0 && this._s21 === 0 && this._s22 === 0) this._s20 = 1;
    }
  }

  /** Step the two 3-word recurrences and return integer `z in [1, M1]`. */
  private _stepRaw(): number {
    let p1 = 1403580 * this._s11 - 810728 * this._s10;
    p1 -= Math.floor(p1 / MRG_M1) * MRG_M1;
    if (p1 < 0) p1 += MRG_M1;
    this._s10 = this._s11;
    this._s11 = this._s12;
    this._s12 = p1;

    let p2 = 527612 * this._s22 - 1370589 * this._s20;
    p2 -= Math.floor(p2 / MRG_M2) * MRG_M2;
    if (p2 < 0) p2 += MRG_M2;
    this._s20 = this._s21;
    this._s21 = this._s22;
    this._s22 = p2;

    let z = p1 - p2;
    if (z <= 0) z += MRG_M1;
    return z;
  }

  override nextUint32(): number {
    return (this._stepRaw() - 1) >>> 0;
  }

  override nextRaw64ToParts(): void {
    const hi = this.nextUint32();
    const lo = this.nextUint32();
    this._rawHi = hi;
    this._rawLo = lo;
  }

  /** Return uniform float64 in `(0, 1)` per L'Ecuyer's exact `z / (m1 + 1)` normalization. */
  override nextDouble(): number {
    return this._stepRaw() * MRG_NORM;
  }

  /**
   * Jump ahead by `substreams * 2^76` steps (exact L'Ecuyer substream advancement).
   *
   * @param jumps - Non-negative integer number of substreams to advance (default `1`).
   * @returns New jumped {@link MRG32k3a} instance.
   */
  jumped(jumps = 1): MRG32k3a {
    assertRngNonNegInt('MRG32k3a.jumped', 'jumps', jumps);
    const clone = new MRG32k3a(this.seedSeq);
    const m1Big = BigInt(MRG_M1);
    const m2Big = BigInt(MRG_M2);
    const p1 = matPowMod3(A1_P76, jumps, m1Big);
    const p2 = matPowMod3(A2_P76, jumps, m2Big);
    const ns1 = matVecMod3(p1, [this._s10, this._s11, this._s12], m1Big);
    const ns2 = matVecMod3(p2, [this._s20, this._s21, this._s22], m2Big);
    clone._s10 = ns1[0];
    clone._s11 = ns1[1];
    clone._s12 = ns1[2];
    clone._s20 = ns2[0];
    clone._s21 = ns2[1];
    clone._s22 = ns2[2];
    return clone;
  }

  override spawn(nChildren: number): MRG32k3a[] {
    assertRngNonNegInt('MRG32k3a.spawn', 'nChildren', nChildren);
    return this.seedSeq.spawn(nChildren).map((seq) => new MRG32k3a(seq));
  }

  override get state(): MRG32k3aState {
    return {
      bitGenerator: 'MRG32k3a',
      state: {
        s1: [this._s10, this._s11, this._s12],
        s2: [this._s20, this._s21, this._s22],
      },
    };
  }

  override set state(value: BitGeneratorState) {
    if (value.bitGenerator !== 'MRG32k3a') {
      throw new TypeError(
        `MRG32k3a.state: expected state for 'MRG32k3a', got '${value.bitGenerator}'`
      );
    }
    this._s10 = value.state.s1[0];
    this._s11 = value.state.s1[1];
    this._s12 = value.state.s1[2];
    this._s20 = value.state.s2[0];
    this._s21 = value.state.s2[1];
    this._s22 = value.state.s2[2];
  }
}
