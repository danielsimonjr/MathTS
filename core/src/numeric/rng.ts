/**
 * Seeded pseudo-random number generation (Mulberry32) and Box–Muller normal pairs.
 *
 * Mulberry32 is a small, fast 32-bit PRNG with period 2^32. It is **not**
 * cryptographically secure — use only for reproducible simulation and sampling.
 *
 * Reference: Tommy Ettinger,
 * https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
 */

/**
 * Create a Mulberry32 PRNG seeded with `seed`.
 *
 * Returns a closure that yields uniformly distributed floats in [0, 1) on
 * each call. The seed is coerced with `seed | 0`. Separate calls with the
 * same seed do not share state.
 *
 * @param seed - Integer seed (coerced with `| 0`).
 * @returns A function that returns the next U[0, 1) sample.
 *
 * @example
 * ```ts
 * const rng = mulberry32(42);
 * rng(); // 0.6011037519201636
 * ```
 */
export function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    z = (z ^ (z >>> 14)) >>> 0;
    return z / 0x100000000;
  };
}

/**
 * Generate a pair of independent N(0, 1) samples from two U(0, 1) inputs via
 * the Box–Muller transform.
 *
 * @param u1 - First uniform in [0, 1); clamped away from 0 internally.
 * @param u2 - Second uniform in [0, 1).
 * @returns Two independent standard normal samples.
 *
 * @example
 * ```ts
 * const [z0, z1] = boxMuller(0.3, 0.7);
 * Number.isFinite(z0); // true
 * boxMuller(0, 0.5); // u1 === 0 is clamped; result is not NaN
 * ```
 */
export function boxMuller(u1: number, u2: number): [number, number] {
  // Clamp u1 away from 0 to avoid log(0).
  const clamped = u1 === 0 ? Number.EPSILON : u1;
  const r = Math.sqrt(-2 * Math.log(clamped));
  const theta = 2 * Math.PI * u2;
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

const FNV_OFFSET = 0x811c9dc5; // 2166136261 — FNV-1a 32 empty string → 0x811c9dc5
const FNV_PRIME = 0x01000193; // 16777619 — ASCII "a" → 0xe40c292c

/**
 * FNV-1a 32 over raw bytes. Published vectors: `""` → `0x811c9dc5`, `"a"` → `0xe40c292c`.
 *
 * `fork` payload for parent seed 42 and string label `'a'`:
 * little-endian `42,0,0,0`, tag byte `1`, then UTF-8 `97` → child seed `1619994241`.
 */
function fnv1a32(bytes: Uint8Array): number {
  let h = FNV_OFFSET;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = Math.imul(h, FNV_PRIME) >>> 0;
  }
  return h >>> 0;
}

const textEncoder = new TextEncoder();

function coerceSeedInt(seed: number | string): number {
  if (typeof seed === 'number') {
    return seed | 0;
  }
  if (typeof seed === 'string') {
    return fnv1a32(textEncoder.encode(seed)) | 0;
  }
  throw new TypeError('seed must be a number or a string');
}

function mixFork(parentSeed: number, label: string | number): number {
  const payload: number[] = [
    (parentSeed >>> 0) & 0xff,
    (parentSeed >>> 8) & 0xff,
    (parentSeed >>> 16) & 0xff,
    (parentSeed >>> 24) & 0xff,
  ];
  if (typeof label === 'number') {
    const n = label | 0;
    payload.push(0, (n >>> 0) & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff);
  } else if (typeof label === 'string') {
    payload.push(1);
    for (const b of textEncoder.encode(label)) payload.push(b);
  } else {
    throw new TypeError('fork label must be a string or a number');
  }
  return fnv1a32(new Uint8Array(payload)) | 0;
}

/**
 * Serializable snapshot of a {@link SeededRng} stream's internal state.
 *
 * Plain JSON-safe data that captures the coerced int32 seed (used by `fork`),
 * the current Mulberry32 state word, and the optional Box–Muller spare normal.
 */
export interface SeededRngState {
  /** Snapshot format version (always `1`). */
  readonly version: 1;
  /** Coerced int32 seed that determines {@link SeededRng.fork} outputs. */
  readonly seed: number;
  /** Current Mulberry32 internal int32 state word. */
  readonly state: number;
  /** Cached Box–Muller spare normal, or `null` when empty. */
  readonly spare: number | null;
}

/**
 * Instance-scoped Mulberry32 stream with optional string seeds, Box–Muller normals,
 * integer draws, splittable child streams, and exact state serialization/restoration.
 */
export interface SeededRng {
  /** Next U[0, 1) from this stream. Does not touch the normal spare. */
  next(): number;
  /**
   * Integer in `[0, maxExclusive)`.
   *
   * @throws RangeError when `maxExclusive` is not an integer in `[1, 4294967296]`.
   */
  nextInt(maxExclusive: number): number;
  /**
   * N(0, 1) via {@link boxMuller}. The second sample of the pair is cached on this
   * instance only. `next`, `nextInt`, and `fork` do not read or clear that cache.
   */
  normal(): number;
  /**
   * Child stream fixed by this instance's coerced seed and `label`.
   * Does not advance this stream and does not read this stream's normal spare.
   */
  fork(label: string | number): SeededRng;
  /**
   * Capture a plain JSON-serializable snapshot of this stream's current state.
   * Does not advance the stream or modify the Box–Muller spare.
   */
  getState(): SeededRngState;
  /**
   * Alias for {@link getState}: returns a plain JSON-serializable snapshot of this stream.
   */
  serialize(): SeededRngState;
  /**
   * Restore this stream's evolving state word and Box–Muller spare from a snapshot
   * previously produced by {@link getState} or {@link serialize}.
   *
   * @throws TypeError when `state` is not a plain object or has invalid field types.
   * @throws RangeError when `state` has an unsupported version, out-of-range int32 fields,
   *   non-finite spare, or a `seed` that differs from this frozen stream's `seed`.
   */
  restore(state: SeededRngState): void;
  /** Int32 seed actually used. Not the evolving PRNG state. */
  readonly seed: number;
}

function isPlainStateRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function validateSeededRngState(raw: unknown, prefix: string): SeededRngState {
  if (!isPlainStateRecord(raw)) {
    throw new TypeError(`${prefix}: state must be a plain object`);
  }
  const { version, seed, state, spare } = raw;
  if (typeof version !== 'number') {
    throw new TypeError(`${prefix}: state.version must be 1`);
  }
  if (version !== 1) {
    throw new RangeError(`${prefix}: unsupported state.version ${version}`);
  }
  if (typeof seed !== 'number') {
    throw new TypeError(`${prefix}: state.seed must be an int32 integer`);
  }
  if (!Number.isInteger(seed) || (seed | 0) !== seed) {
    throw new RangeError(`${prefix}: state.seed must be an int32 integer, got ${seed}`);
  }
  if (typeof state !== 'number') {
    throw new TypeError(`${prefix}: state.state must be an int32 integer`);
  }
  if (!Number.isInteger(state) || (state | 0) !== state) {
    throw new RangeError(`${prefix}: state.state must be an int32 integer, got ${state}`);
  }
  if (spare !== null) {
    if (typeof spare !== 'number') {
      throw new TypeError(`${prefix}: state.spare must be null or a finite number`);
    }
    if (!Number.isFinite(spare)) {
      throw new RangeError(`${prefix}: state.spare must be finite, got ${spare}`);
    }
  }
  return {
    version: 1,
    seed: seed | 0,
    state: state | 0,
    spare: spare === null ? null : spare,
  };
}

function makeSeededRng(
  seedInt: number,
  initialState: number = seedInt,
  initialSpare: number | null = null
): SeededRng {
  let s = initialState | 0;
  let spare: number | null = initialSpare;
  const uniform = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let z = s;
    z = Math.imul(z ^ (z >>> 15), z | 1);
    z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
    z = (z ^ (z >>> 14)) >>> 0;
    return z / 0x100000000;
  };
  const snapshot = (): SeededRngState => ({
    version: 1,
    seed: seedInt,
    state: s,
    spare,
  });
  const rng: SeededRng = {
    seed: seedInt,
    next: () => uniform(),
    nextInt(maxExclusive: number): number {
      if (!Number.isInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > 0x100000000) {
        throw new RangeError('maxExclusive must be an integer in [1, 4294967296]');
      }
      return Math.floor(uniform() * maxExclusive);
    },
    normal(): number {
      if (spare !== null) {
        const z = spare;
        spare = null;
        return z;
      }
      const pair = boxMuller(uniform(), uniform());
      spare = pair[1];
      return pair[0];
    },
    fork(label: string | number): SeededRng {
      return makeSeededRng(mixFork(seedInt, label));
    },
    getState: snapshot,
    serialize: snapshot,
    restore(rawState: SeededRngState): void {
      const valid = validateSeededRngState(rawState, 'SeededRng.restore');
      if (valid.seed !== seedInt) {
        throw new RangeError(
          `SeededRng.restore: state.seed (${valid.seed}) does not match stream seed (${seedInt})`
        );
      }
      s = valid.state;
      spare = valid.spare;
    },
  };
  return Object.freeze(rng);
}

/**
 * Create a forkable Mulberry32 stream. Number seeds use `seed | 0` (same as {@link mulberry32}).
 * String seeds are FNV-1a 32 over UTF-8. Not cryptographically secure.
 *
 * @param seed - Integer (coerced with `| 0`) or string (hashed to int32).
 * @returns A frozen {@link SeededRng} instance.
 * @throws TypeError when `seed` is neither a number nor a string.
 *
 * @example
 * ```ts
 * import { createSeededRng } from '@danielsimonjr/mathts-core';
 *
 * const rng = createSeededRng(42);
 * rng.next(); // 0.6011037519201636
 * rng.fork('a').next(); // 0.668102843221277
 * createSeededRng('a').seed; // -468965076
 * ```
 */
export function createSeededRng(seed: number | string): SeededRng {
  return makeSeededRng(coerceSeedInt(seed));
}

/**
 * Recreate a frozen {@link SeededRng} stream from a snapshot produced by
 * {@link SeededRng.serialize} or {@link SeededRng.getState}.
 *
 * Produces the exact bit-identical sequence of uniforms, integers, normals
 * (including any cached Box–Muller spare), and `fork` children as the original
 * stream at the moment the snapshot was taken.
 *
 * @param state - Snapshot returned by {@link SeededRng.serialize}.
 * @returns A frozen {@link SeededRng} restored to `state`.
 * @throws TypeError when `state` is not a plain object or has invalid field types.
 * @throws RangeError when `state` has an unsupported version, out-of-range int32 fields,
 *   or a non-finite spare.
 *
 * @example
 * ```ts
 * import { createSeededRng, createSeededRngFromState } from '@danielsimonjr/mathts-core';
 *
 * const a = createSeededRng(42);
 * a.next();
 * const saved = a.serialize();
 * const b = createSeededRngFromState(saved);
 * a.next() === b.next(); // true
 * ```
 */
export function createSeededRngFromState(state: SeededRngState): SeededRng {
  const valid = validateSeededRngState(state, 'createSeededRngFromState');
  return makeSeededRng(valid.seed, valid.state, valid.spare);
}
