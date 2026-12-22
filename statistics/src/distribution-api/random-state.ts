import { enterSeedFrame, exitSeedFrame } from '../probability-laws/live.js';
import { type f64 } from '../families/types.js';

/**
 * Serializable snapshot of the statistical PRNG state (Wolfram `$RandomGeneratorState`).
 * Backed by a deterministic 128-bit `xoshiro128**` generator so snapshots can be saved,
 * compared, serialized, and restored bit-for-bit.
 */
export interface RandomGeneratorState {
  /** PRNG algorithm identifier. */
  readonly algorithm: 'xoshiro128**';
  /** Four unsigned 32-bit state words `[s0, s1, s2, s3]`. */
  readonly state: readonly [number, number, number, number];
}

/** Options for {@link blockRandom}. */
export interface BlockRandomOptions {
  /** Optional integer or string seed for the isolated random scope. */
  seed?: number | string;
}

/** SplitMix32 mixer to expand a single 32-bit seed into four non-zero xoshiro128** words. */
function seedToState(seed: number): [number, number, number, number] {
  let z = seed >>> 0;
  const next = (): number => {
    z = (z + 0x9e3779b9) >>> 0;
    let t = z;
    t = Math.imul(t ^ (t >>> 16), 0x21f0aaad) >>> 0;
    t = Math.imul(t ^ (t >>> 15), 0x735a2d97) >>> 0;
    return (t ^ (t >>> 15)) >>> 0;
  };
  const s: [number, number, number, number] = [next(), next(), next(), next()];
  if ((s[0] | s[1] | s[2] | s[3]) === 0) s[0] = 0x9e3779b9;
  return s;
}

function hashSeed(seed: number | string): number {
  if (typeof seed === 'number') {
    if (!Number.isFinite(seed)) {
      throw new RangeError('blockRandom: seed must be a finite number or string');
    }
    return seed >>> 0;
  }
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function rotl32(x: number, k: number): number {
  return ((x << k) | (x >>> (32 - k))) >>> 0;
}

// Module-level active xoshiro128** state (initialized deterministically from a default non-zero seed).
let currentState: [number, number, number, number] = seedToState(0x243f6a88);

/**
 * Draw one uniform float in `[0, 1)` from the active {@link RandomGeneratorState} stream
 * and advance its internal state.
 */
export function randomStateDraw(): f64 {
  const s0 = currentState[0];
  const s1 = currentState[1];
  const s2 = currentState[2];
  const s3 = currentState[3];
  const result = Math.imul(rotl32(Math.imul(s1, 5) >>> 0, 7), 9) >>> 0;
  const t = (s1 << 9) >>> 0;
  currentState[2] = (s2 ^ s0) >>> 0;
  currentState[3] = (s3 ^ s1) >>> 0;
  currentState[1] = (s1 ^ currentState[2]) >>> 0;
  currentState[0] = (s0 ^ currentState[3]) >>> 0;
  currentState[2] = (currentState[2] ^ t) >>> 0;
  currentState[3] = rotl32(currentState[3], 11);
  return result / 4294967296;
}

/**
 * Capture an immutable snapshot of the current PRNG state (Wolfram `$RandomGeneratorState`).
 * Pass the returned object to {@link setRandomGeneratorState} to replay the exact same stream.
 */
export function getRandomGeneratorState(): RandomGeneratorState {
  return {
    algorithm: 'xoshiro128**',
    state: [currentState[0], currentState[1], currentState[2], currentState[3]],
  };
}

/**
 * Restore a previously saved {@link RandomGeneratorState}, or reseed the stream from a numeric
 * or string seed (Wolfram `BlockRandom` / `$RandomGeneratorState` assignment).
 *
 * @param stateOrSeed - Saved {@link RandomGeneratorState} snapshot or integer/string seed
 * @returns The newly active {@link RandomGeneratorState}
 */
export function setRandomGeneratorState(
  stateOrSeed: RandomGeneratorState | number | string
): RandomGeneratorState {
  if (typeof stateOrSeed === 'number' || typeof stateOrSeed === 'string') {
    currentState = seedToState(hashSeed(stateOrSeed));
    return getRandomGeneratorState();
  }
  if (
    stateOrSeed === null ||
    typeof stateOrSeed !== 'object' ||
    stateOrSeed.algorithm !== 'xoshiro128**' ||
    !Array.isArray(stateOrSeed.state) ||
    stateOrSeed.state.length !== 4
  ) {
    throw new TypeError(
      'setRandomGeneratorState: expected a RandomGeneratorState snapshot or a numeric/string seed'
    );
  }
  const s: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) {
    const w = stateOrSeed.state[i];
    if (typeof w !== 'number' || !Number.isInteger(w) || w < 0 || w > 0xffffffff) {
      throw new RangeError(
        `setRandomGeneratorState: state[${i}] must be a 32-bit unsigned integer`
      );
    }
    s[i] = w >>> 0;
  }
  if ((s[0] | s[1] | s[2] | s[3]) === 0) {
    throw new RangeError('setRandomGeneratorState: all-zero state is invalid for xoshiro128**');
  }
  currentState = s;
  return getRandomGeneratorState();
}

/**
 * Execute `fn` with an isolated random generator state (Wolfram `BlockRandom`).
 *
 * Saves the active {@link RandomGeneratorState} and pushes an isolated seed frame for `random()`,
 * `randomInt()`, and `pickRandom()`, guaranteeing that random draws inside `fn` never perturb
 * the outer PRNG state (restored even if `fn` throws).
 *
 * @param fn - Callback receiving an isolated uniform `[0, 1)` RNG function
 * @param opts - Optional `{ seed }` for deterministic local execution
 * @returns The return value of `fn`
 */
export function blockRandom<T>(fn: (rng: () => f64) => T, opts: BlockRandomOptions = {}): T {
  if (typeof fn !== 'function') {
    throw new TypeError(`blockRandom: fn must be a function, got ${typeof fn}`);
  }
  const saved = getRandomGeneratorState();
  const localSeed =
    opts.seed !== undefined ? hashSeed(opts.seed) : (Math.random() * 0xffffffff) >>> 0;
  currentState = seedToState(localSeed);
  enterSeedFrame({ randomSeed: opts.seed !== undefined ? opts.seed : String(localSeed) });
  try {
    return fn(randomStateDraw);
  } finally {
    exitSeedFrame();
    setRandomGeneratorState(saved);
  }
}
