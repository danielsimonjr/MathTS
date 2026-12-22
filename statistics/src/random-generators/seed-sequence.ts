/**
 * NumPy 2.5.5 bit-exact `SeedSequence` implementation (Melissa O'Neill's seed_seq_fe mixing).
 *
 * Produces identical `pool`, `generateState(nWords, dtype)`, and `spawn(nChildren)` sequences
 * to `numpy.random.SeedSequence` for every non-negative integer, bigint, array, and spawn key.
 */

import {
  assertRngNonNegInt,
  getSystemEntropy32,
  type EntropyInput,
  type SeedSequenceOptions,
  type SeedSequenceState,
} from './types.js';

const INIT_A = 0x43b0d7e5;
const MULT_A = 0x931e8875;
const INIT_B = 0x8b51f9dd;
const MULT_B = 0x58f38ded;
const MIX_MULT_L = 0xca01f9dd;
const MIX_MULT_R = 0x4973f715;
const XSHIFT = 16;
const DEFAULT_POOL_SIZE = 4;

/** Accepted seed input for `SeedSequence`, `BitGenerator`s, and `defaultRng`. */
export type SeedInput = EntropyInput | SeedSequence;

function intToUint32Words(value: number | bigint, fn: string): number[] {
  if (typeof value === 'number') {
    if (!Number.isInteger(value) || !Number.isFinite(value)) {
      throw new TypeError(`${fn}: entropy values must be finite integers (got ${value})`);
    }
    if (value < 0) {
      throw new RangeError(`${fn}: entropy values must be non-negative (got ${value})`);
    }
    if (value === 0) return [0];
    let n = BigInt(value);
    const words: number[] = [];
    while (n > 0n) {
      words.push(Number(n & 0xffffffffn));
      n >>= 32n;
    }
    return words;
  }
  if (typeof value === 'bigint') {
    if (value < 0n) {
      throw new RangeError(`${fn}: entropy values must be non-negative`);
    }
    if (value === 0n) return [0];
    let n = value;
    const words: number[] = [];
    while (n > 0n) {
      words.push(Number(n & 0xffffffffn));
      n >>= 32n;
    }
    return words;
  }
  throw new TypeError(
    `${fn}: entropy must be a non-negative integer, bigint, or array of integers`
  );
}

function coerceToUint32Array(input: EntropyInput, fn: string): Uint32Array {
  if (input === null || input === undefined) {
    return new Uint32Array(0);
  }
  if (input instanceof Uint32Array) {
    return new Uint32Array(input);
  }
  if (typeof input === 'number' || typeof input === 'bigint') {
    return Uint32Array.from(intToUint32Words(input, fn));
  }
  if (Array.isArray(input)) {
    const words: number[] = [];
    for (let i = 0; i < input.length; i++) {
      const elemWords = intToUint32Words(input[i], fn);
      for (let j = 0; j < elemWords.length; j++) {
        words.push(elemWords[j]);
      }
    }
    return Uint32Array.from(words);
  }
  throw new TypeError(
    `${fn}: entropy must be a non-negative integer, bigint, array, Uint32Array, or null`
  );
}

function mix32(x: number, y: number): number {
  let result = (Math.imul(MIX_MULT_L, x) - Math.imul(MIX_MULT_R, y)) >>> 0;
  result = (result ^ (result >>> XSHIFT)) >>> 0;
  return result;
}

function mixEntropy(mixer: Uint32Array, entropyArray: Uint32Array): void {
  let hashConst = INIT_A;
  const hashmix = (value: number): number => {
    const v = (value ^ hashConst) >>> 0;
    hashConst = Math.imul(hashConst, MULT_A) >>> 0;
    const prod = Math.imul(v, hashConst) >>> 0;
    return (prod ^ (prod >>> XSHIFT)) >>> 0;
  };

  const poolLen = mixer.length;
  const entLen = entropyArray.length;

  // Fill initial mixer from first poolLen entropy words (or 0 if fewer).
  for (let i = 0; i < poolLen; i++) {
    mixer[i] = hashmix(i < entLen ? entropyArray[i] : 0);
  }

  // Mix all words within the pool against each other.
  for (let iSrc = 0; iSrc < poolLen; iSrc++) {
    for (let iDst = 0; iDst < poolLen; iDst++) {
      if (iSrc !== iDst) {
        mixer[iDst] = mix32(mixer[iDst], hashmix(mixer[iSrc]));
      }
    }
  }

  // Mix any remaining entropy beyond poolLen into every pool slot.
  for (let iSrc = poolLen; iSrc < entLen; iSrc++) {
    for (let iDst = 0; iDst < poolLen; iDst++) {
      mixer[iDst] = mix32(mixer[iDst], hashmix(entropyArray[iSrc]));
    }
  }
}

function isSeedSequenceOptions(value: unknown): value is SeedSequenceOptions {
  if (typeof value !== 'object' || value === null) return false;
  if (Array.isArray(value) || value instanceof Uint32Array || value instanceof SeedSequence) {
    return false;
  }
  const obj: Record<string, unknown> = Object(value);
  return 'entropy' in obj || 'spawnKey' in obj || 'poolSize' in obj || 'nChildrenSpawned' in obj;
}

/**
 * Entropy mixer and independent child-stream spawner matching `numpy.random.SeedSequence`
 * (NumPy 2.5.5, bit-exact).
 *
 * Mixes arbitrarily-sized integer, bigint, or array seeds together with a `spawnKey` into a
 * fixed-size pool of 32-bit unsigned integers, and derives reproducible initial states for
 * {@link BitGenerator} instances via {@link generateState} and {@link spawn}.
 *
 * @example
 * ```ts
 * const ss = new SeedSequence(0);
 * ss.generateState(4); // Uint32Array [2968811710, 3677149159, 745650761, 2884920346]
 * const [c0, c1] = ss.spawn(2);
 * ```
 */
export class SeedSequence {
  /** Original entropy passed to the constructor, or the generated 128-bit bigint entropy. */
  readonly entropy: number | bigint | number[] | null;
  /** Tuple of non-negative spawn indices distinguishing child streams. */
  readonly spawnKey: readonly number[];
  /** Number of 32-bit words in the internal entropy pool (minimum 4). */
  readonly poolSize: number;
  /** Number of child sequences spawned so far from this sequence. */
  nChildrenSpawned: number;

  private readonly _pool: Uint32Array;

  /**
   * Create a new {@link SeedSequence}.
   *
   * @param entropyOrOptions - Entropy (`number | bigint | (number|bigint)[] | Uint32Array | null | undefined`) or a {@link SeedSequenceOptions} object.
   * @param options - Optional `spawnKey`, `poolSize`, and `nChildrenSpawned` overrides when entropy is passed positionally.
   */
  constructor(
    entropyOrOptions?: EntropyInput | SeedSequenceOptions,
    options?: Omit<SeedSequenceOptions, 'entropy'>
  ) {
    let rawEntropy: EntropyInput;
    let rawSpawnKey: readonly number[];
    let rawPoolSize: number;
    let rawChildrenSpawned: number;

    if (isSeedSequenceOptions(entropyOrOptions)) {
      rawEntropy = entropyOrOptions.entropy;
      rawSpawnKey = entropyOrOptions.spawnKey ?? [];
      rawPoolSize = entropyOrOptions.poolSize ?? DEFAULT_POOL_SIZE;
      rawChildrenSpawned = entropyOrOptions.nChildrenSpawned ?? 0;
    } else {
      rawEntropy = entropyOrOptions;
      rawSpawnKey = options?.spawnKey ?? [];
      rawPoolSize = options?.poolSize ?? DEFAULT_POOL_SIZE;
      rawChildrenSpawned = options?.nChildrenSpawned ?? 0;
    }

    assertRngNonNegInt('SeedSequence', 'poolSize', rawPoolSize);
    if (rawPoolSize < DEFAULT_POOL_SIZE) {
      throw new RangeError(`SeedSequence: poolSize must be at least ${DEFAULT_POOL_SIZE}`);
    }
    assertRngNonNegInt('SeedSequence', 'nChildrenSpawned', rawChildrenSpawned);

    if (!Array.isArray(rawSpawnKey)) {
      throw new TypeError('SeedSequence: spawnKey must be an array of non-negative integers');
    }
    const spawnKeyCopy: number[] = [];
    for (let i = 0; i < rawSpawnKey.length; i++) {
      assertRngNonNegInt('SeedSequence', `spawnKey[${i}]`, rawSpawnKey[i]);
      spawnKeyCopy.push(rawSpawnKey[i]);
    }

    this.poolSize = rawPoolSize;
    this.spawnKey = Object.freeze(spawnKeyCopy);
    this.nChildrenSpawned = rawChildrenSpawned;

    // Resolve entropy: null/undefined generates 128-bit OS entropy (stored as bigint like NumPy).
    let effectiveEntropy: EntropyInput = rawEntropy;
    if (rawEntropy === null || rawEntropy === undefined) {
      const words = getSystemEntropy32(4);
      const entBig =
        BigInt(words[0]) |
        (BigInt(words[1]) << 32n) |
        (BigInt(words[2]) << 64n) |
        (BigInt(words[3]) << 96n);
      this.entropy = entBig;
      effectiveEntropy = entBig;
    } else if (rawEntropy instanceof Uint32Array) {
      this.entropy = Array.from(rawEntropy);
    } else if (Array.isArray(rawEntropy)) {
      const copy: number[] = [];
      for (let i = 0; i < rawEntropy.length; i++) {
        const v = rawEntropy[i];
        // Validate each entry while preserving numeric array representation when small
        intToUint32Words(v, 'SeedSequence');
        copy.push(Number(v));
      }
      this.entropy = copy;
    } else if (typeof rawEntropy === 'number' || typeof rawEntropy === 'bigint') {
      intToUint32Words(rawEntropy, 'SeedSequence');
      this.entropy = rawEntropy;
    } else {
      throw new TypeError(
        'SeedSequence: entropy must be a non-negative integer, bigint, array, Uint32Array, or null'
      );
    }

    // Assemble entropy + spawnKey exactly as NumPy does:
    // if spawnKey is non-empty and runEntropy has fewer than poolSize words, zero-pad runEntropy to poolSize first.
    const runEntropy = coerceToUint32Array(effectiveEntropy, 'SeedSequence');
    const spawnEntropy = coerceToUint32Array(spawnKeyCopy, 'SeedSequence');

    let assembled: Uint32Array;
    if (spawnEntropy.length === 0) {
      assembled = runEntropy;
    } else {
      const padLen = Math.max(runEntropy.length, this.poolSize);
      assembled = new Uint32Array(padLen + spawnEntropy.length);
      assembled.set(runEntropy, 0);
      assembled.set(spawnEntropy, padLen);
    }

    this._pool = new Uint32Array(this.poolSize);
    mixEntropy(this._pool, assembled);
  }

  /** Copy of the internal 32-bit mixing pool (identical to NumPy `SeedSequence.pool`). */
  get pool(): Uint32Array {
    return new Uint32Array(this._pool);
  }

  /** Serializable snapshot of this sequence's parameters. */
  get state(): SeedSequenceState {
    return {
      entropy: Array.isArray(this.entropy) ? [...this.entropy] : this.entropy,
      spawnKey: [...this.spawnKey],
      poolSize: this.poolSize,
      nChildrenSpawned: this.nChildrenSpawned,
    };
  }

  /**
   * Generate `nWords` pseudorandom unsigned words from the mixed pool.
   * Matches `numpy.random.SeedSequence.generate_state(n_words, dtype)` bit-for-bit.
   *
   * @param nWords - Number of words to generate (non-negative integer).
   * @param dtype - Output word type: `'uint32'` (default) or `'uint64'`.
   * @returns `Uint32Array` when `dtype === 'uint32'`, or `BigUint64Array` when `dtype === 'uint64'`.
   */
  generateState(nWords: number, dtype?: 'uint32'): Uint32Array;
  generateState(nWords: number, dtype: 'uint64'): BigUint64Array;
  generateState(
    nWords: number,
    dtype: 'uint32' | 'uint64' = 'uint32'
  ): Uint32Array | BigUint64Array {
    assertRngNonNegInt('SeedSequence.generateState', 'nWords', nWords);
    if (dtype !== 'uint32' && dtype !== 'uint64') {
      throw new TypeError(`SeedSequence.generateState: dtype must be 'uint32' or 'uint64'`);
    }
    const n32 = dtype === 'uint64' ? nWords * 2 : nWords;
    const state32 = new Uint32Array(n32);
    let hashConst = INIT_B;
    const poolLen = this._pool.length;

    for (let i = 0; i < n32; i++) {
      let dataVal = this._pool[i % poolLen];
      dataVal = (dataVal ^ hashConst) >>> 0;
      hashConst = Math.imul(hashConst, MULT_B) >>> 0;
      dataVal = Math.imul(dataVal, hashConst) >>> 0;
      dataVal = (dataVal ^ (dataVal >>> XSHIFT)) >>> 0;
      state32[i] = dataVal;
    }

    if (dtype === 'uint32') {
      return state32;
    }

    const state64 = new BigUint64Array(nWords);
    for (let i = 0; i < nWords; i++) {
      const lo = BigInt(state32[2 * i]);
      const hi = BigInt(state32[2 * i + 1]);
      state64[i] = lo | (hi << 32n);
    }
    return state64;
  }

  /**
   * Spawn `nChildren` independent child {@link SeedSequence} instances with distinct spawn keys.
   * Matches `numpy.random.SeedSequence.spawn(n_children)` bit-for-bit.
   *
   * @param nChildren - Number of child sequences to spawn (non-negative integer).
   * @returns Array of `nChildren` independent {@link SeedSequence} objects.
   */
  spawn(nChildren: number): SeedSequence[] {
    assertRngNonNegInt('SeedSequence.spawn', 'nChildren', nChildren);
    const seqs: SeedSequence[] = new Array(nChildren);
    const start = this.nChildrenSpawned;
    for (let i = 0; i < nChildren; i++) {
      seqs[i] = new SeedSequence({
        entropy: this.entropy,
        spawnKey: [...this.spawnKey, start + i],
        poolSize: this.poolSize,
        nChildrenSpawned: 0,
      });
    }
    this.nChildrenSpawned = start + nChildren;
    return seqs;
  }
}

/**
 * Coerce any {@link SeedInput} into a {@link SeedSequence}.
 *
 * @param seed - Existing `SeedSequence` or raw entropy input.
 * @returns The passed `SeedSequence` (unchanged) or a newly constructed `SeedSequence`.
 */
export function ensureSeedSequence(seed?: SeedInput): SeedSequence {
  if (seed instanceof SeedSequence) {
    return seed;
  }
  return new SeedSequence(seed);
}
