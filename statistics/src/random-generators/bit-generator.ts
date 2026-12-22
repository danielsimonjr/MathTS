/**
 * Abstract base class {@link BitGenerator} matching `numpy.random.BitGenerator`.
 *
 * Provides zero-allocation hot-path 32-bit/64-bit/double primitives (`nextUint32`,
 * `nextDouble`, `nextFloat32`, `nextRaw64Parts`) alongside BigInt `nextUint64` and
 * `randomRaw`, state snapshot/restore, and independent stream `spawn`.
 */

import { assertRngNonNegInt, type BitGeneratorState } from './types.js';
import { ensureSeedSequence, type SeedInput, type SeedSequence } from './seed-sequence.js';

/** 2^-53 = 1 / 9007199254740992 for IEEE-754 53-bit double conversion. */
export const INV_2_POW_53 = 1 / 9007199254740992;

/** 2^-24 = 1 / 16777216 for IEEE-754 24-bit float32 conversion. */
export const INV_2_POW_24 = 1 / 16777216;

/**
 * Abstract base class for pseudo-random bit generators (`numpy.random.BitGenerator`).
 *
 * Subclasses ({@link PCG64}, {@link PCG64DXSM}, {@link MT19937}, {@link Philox}, {@link SFC64})
 * provide deterministic bit streams seeded from a {@link SeedSequence}, support serializing and
 * restoring their internal {@link state}, and can {@link spawn} independent child generators.
 */
export abstract class BitGenerator {
  /** Human-readable bit-generator identifier (e.g. `'PCG64'`, `'MT19937'`). */
  abstract readonly name: string;

  /** Underlying {@link SeedSequence} used to seed and spawn this generator. */
  readonly seedSeq: SeedSequence;

  /** Low 32 bits of the most recent 64-bit raw draw (internal zero-allocation scratch slot). */
  protected _rawLo = 0;

  /** High 32 bits of the most recent 64-bit raw draw (internal zero-allocation scratch slot). */
  protected _rawHi = 0;

  /**
   * Initialize the base {@link BitGenerator} with a seed or {@link SeedSequence}.
   *
   * @param seed - Optional seed integer, bigint, array, `Uint32Array`, `SeedSequence`, or `null`.
   */
  constructor(seed?: SeedInput) {
    this.seedSeq = ensureSeedSequence(seed);
  }

  /**
   * Populate `this._rawLo` and `this._rawHi` with the next 64-bit unsigned output word
   * without allocating a `BigInt` or tuple.
   */
  abstract nextRaw64ToParts(): void;

  /** Low 32 bits populated by the latest {@link nextRaw64ToParts} call. */
  get rawLo(): number {
    return this._rawLo;
  }

  /** High 32 bits populated by the latest {@link nextRaw64ToParts} call. */
  get rawHi(): number {
    return this._rawHi;
  }

  /** Return the next unsigned 32-bit integer in `[0, 2^32 - 1]`. */
  abstract nextUint32(): number;

  /**
   * Return the next unsigned 64-bit integer as a `bigint` in `[0n, 2^64 - 1n]`.
   *
   * @returns 64-bit unsigned bigint.
   */
  nextUint64(): bigint {
    this.nextRaw64ToParts();
    return (BigInt(this._rawHi >>> 0) << 32n) | BigInt(this._rawLo >>> 0);
  }

  /**
   * Return the next uniform double in `[0, 1)` with 53 bits of precision,
   * matching NumPy's `uint64_to_double(next_uint64()) = (x >> 11) * 2^-53`.
   *
   * @returns Uniform float64 in `[0, 1)`.
   */
  nextDouble(): number {
    this.nextRaw64ToParts();
    // (val64 >> 11) = (hi >>> 0) * 2^21 + (lo >>> 11)
    return ((this._rawHi >>> 0) * 2097152 + (this._rawLo >>> 11)) * INV_2_POW_53;
  }

  /**
   * Return the next uniform float32 in `[0, 1)` with 24 bits of precision,
   * matching NumPy's `(next_uint32() >> 8) * 2^-24`.
   *
   * @returns Uniform float32 rounded to IEEE-754 single precision.
   */
  nextFloat32(): number {
    return Math.fround((this.nextUint32() >>> 8) * INV_2_POW_24);
  }

  /**
   * Return one or more raw unsigned output words from this generator
   * (`BigUint64Array` / `bigint` for 64-bit generators; `Uint32Array` / `number` for 32-bit `MT19937`).
   *
   * @param size - Optional count of raw words to generate; omit for a single scalar word.
   * @returns Scalar raw word or TypedArray of `size` raw words.
   */
  randomRaw(size?: number): bigint | BigUint64Array | number | Uint32Array {
    if (size === undefined) {
      return this.nextUint64();
    }
    assertRngNonNegInt(`${this.name}.randomRaw`, 'size', size);
    const out = new BigUint64Array(size);
    for (let i = 0; i < size; i++) {
      out[i] = this.nextUint64();
    }
    return out;
  }

  /**
   * Spawn `nChildren` independent child generators of the same concrete class
   * via `this.seedSeq.spawn(nChildren)`.
   *
   * @param nChildren - Number of child bit generators to create (non-negative integer).
   * @returns Array of `nChildren` independent child bit generators.
   */
  abstract spawn(nChildren: number): BitGenerator[];

  /** Current internal state snapshot (safe to serialize and restore). */
  abstract get state(): BitGeneratorState;
  abstract set state(value: BitGeneratorState);
}

/**
 * Mixin-free base class for 64-bit {@link BitGenerator}s that buffer the upper 32 bits
 * of each 64-bit draw for `nextUint32()`, matching NumPy's `has_uint32` / `uinteger` protocol.
 */
export abstract class BitGenerator64 extends BitGenerator {
  protected _hasUint32 = 0;
  protected _uinteger = 0;

  /**
   * Return the next unsigned 32-bit integer using NumPy's exact 64-to-32 buffering:
   * odd calls return the low 32 bits of a 64-bit draw and cache the high 32 bits;
   * even calls return the cached high 32 bits.
   *
   * @returns Unsigned 32-bit integer in `[0, 2^32 - 1]`.
   */
  override nextUint32(): number {
    if (this._hasUint32 !== 0) {
      this._hasUint32 = 0;
      return this._uinteger >>> 0;
    }
    this.nextRaw64ToParts();
    this._hasUint32 = 1;
    this._uinteger = this._rawHi >>> 0;
    return this._rawLo >>> 0;
  }
}
