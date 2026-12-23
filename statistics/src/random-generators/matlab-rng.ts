/**
 * MATLAB-compatible random stream and sampling API:
 * - {@link RandStream} (`twister`/`mt19937ar`, `combRecursive`/`mrg32k3a`, `philox`, `pcg64`, `pcg64dxsm`, `sfc64`, substreams)
 * - {@link rng} (seed, generator selection, `'default'`, `'shuffle'`, full state save/restore)
 * - {@link rand}, {@link randn}, {@link randi}, {@link randperm} (MATLAB dimension & 1-based conventions)
 *
 * Completely independent of the mathjs-compatible `random`/`randomInt`/`pickRandom` stream
 * (`seedProbabilityRng`) so existing mathjs parity pins remain untouched.
 * Global state is initialized lazily on first use so the module stays tree-shakeable.
 */

import {
  assertRngNonNegInt,
  getSystemEntropy32,
  productOfDims,
  MAX_RANDOM_ELEMENTS,
  type NestedArray,
  type RandStreamCreateOptions,
  type RandStreamOptions,
  type RandStreamState,
  type RandStreamType,
  type RngSettings,
} from './types.js';
import { BitGenerator } from './bit-generator.js';
import { PCG64, PCG64DXSM } from './pcg64.js';
import { MRG32k3a, MT19937, Philox, SFC64 } from './bit-generators-extra.js';
import { Generator } from './generator.js';
import { lemireBoundedUint32 } from './ziggurat.js';

/** Options accepted as a trailing argument to MATLAB-style {@link rand}, {@link randn}, and {@link randi}. */
export interface MatlabRandOptions {
  /** Explicit {@link RandStream} or {@link Generator} to draw from instead of the global MATLAB stream. */
  stream?: RandStream | Generator;
  /** Seed of a new `'twister'` stream for this call only; the global stream does not move. */
  seed?: number;
  /** Output numeric precision (`'double' | 'float64'` default, or `'single' | 'float32'`). */
  dtype?: 'double' | 'single' | 'float64' | 'float32';
  /** Prototype array whose precision (`Float32Array` vs `Float64Array`) is matched. */
  like?: Float32Array | Float64Array | readonly number[];
}

function canonicalizeStreamType(type: string): RandStreamType {
  switch (type) {
    case 'twister':
    case 'mt19937ar':
      return 'twister';
    case 'combRecursive':
    case 'mrg32k3a':
      return 'combRecursive';
    case 'philox':
    case 'philox4x32_10':
      return 'philox';
    case 'pcg64':
      return 'pcg64';
    case 'pcg64dxsm':
      return 'pcg64dxsm';
    case 'sfc64':
      return 'sfc64';
    default:
      throw new TypeError(
        `RandStream: unsupported generator type '${type}' (expected 'twister', 'mt19937ar', 'combRecursive', 'mrg32k3a', 'philox', 'pcg64', 'pcg64dxsm', or 'sfc64')`
      );
  }
}

function resolveSeedValue(seed: number | 'shuffle' | undefined): number {
  if (seed === undefined) return 0;
  if (seed === 'shuffle') {
    return getSystemEntropy32(1)[0] >>> 0;
  }
  if (
    typeof seed !== 'number' ||
    !Number.isInteger(seed) ||
    !Number.isFinite(seed) ||
    seed < 0 ||
    seed > 0xffffffff
  ) {
    throw new RangeError(
      `RandStream: seed must be 'shuffle' or an integer in [0, 2^32 - 1] (got ${seed})`
    );
  }
  return seed >>> 0;
}

function buildBitGenerator(type: RandStreamType, seed: number, substream: number): BitGenerator {
  const jumps = substream - 1;
  switch (type) {
    case 'twister':
    case 'mt19937ar': {
      // MATLAB's mt19937ar maps seed 0 -> 5489 so rng('default'); rand(1, 5) matches MATLAB bit-for-bit.
      const effectiveSeed = seed === 0 ? 5489 : seed;
      const base = MT19937.fromLegacySeed(effectiveSeed);
      return jumps > 0 ? base.jumped(jumps) : base;
    }
    case 'combRecursive':
    case 'mrg32k3a': {
      const base = new MRG32k3a(seed);
      return jumps > 0 ? base.jumped(jumps) : base;
    }
    case 'philox':
    case 'philox4x32_10': {
      const base = new Philox(seed);
      return jumps > 0 ? base.jumped(jumps) : base;
    }
    case 'pcg64': {
      const base = new PCG64(seed);
      return jumps > 0 ? base.jumped(jumps) : base;
    }
    case 'pcg64dxsm': {
      const base = new PCG64DXSM(seed);
      return jumps > 0 ? base.jumped(jumps) : base;
    }
    case 'sfc64': {
      return jumps > 0 ? new SFC64([seed, substream]) : new SFC64(seed);
    }
  }
}

function buildEmptyBitGenerator(type: RandStreamType): BitGenerator {
  return buildBitGenerator(type, 0, 1);
}

/**
 * Fill a nested JavaScript array of shape `dims` in **column-major** (Fortran / MATLAB) order,
 * so `rand(2, 3)` matches MATLAB / GNU Octave entry-by-entry.
 */
export function fillColumnMajor(dims: readonly number[], draw: () => number): NestedArray<number> {
  if (dims.length === 0) return draw();
  const total = productOfDims(dims);
  if (dims.length === 1) {
    const out = new Array<number>(dims[0]);
    for (let i = 0; i < dims[0]; i++) out[i] = draw();
    return out;
  }
  const flat = new Float64Array(total);
  for (let i = 0; i < total; i++) {
    flat[i] = draw();
  }
  // Compute column-major strides: stride[0] = 1, stride[k] = prod(dims[0..k-1])
  const strides = new Array<number>(dims.length);
  strides[0] = 1;
  for (let d = 1; d < dims.length; d++) {
    strides[d] = strides[d - 1] * dims[d - 1];
  }

  const build = (depth: number, offset: number): NestedArray<number> => {
    const len = dims[depth];
    const stride = strides[depth];
    const arr: NestedArray<number>[] = new Array(len);
    if (depth === dims.length - 1) {
      for (let i = 0; i < len; i++) {
        arr[i] = flat[offset + i * stride];
      }
    } else {
      for (let i = 0; i < len; i++) {
        arr[i] = build(depth + 1, offset + i * stride);
      }
    }
    return arr;
  };
  return build(0, 0);
}

function isMatlabRandOptions(value: unknown): value is MatlabRandOptions {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (value instanceof RandStream || value instanceof Generator) return false;
  const obj: Record<string, unknown> = Object(value);
  return 'stream' in obj || 'seed' in obj || 'dtype' in obj || 'like' in obj;
}

/**
 * Read the trailing arguments of a MATLAB-style random function: an optional leading stream, the
 * dimensions (`n` alone is `n x n`) and an optional class name or {@link MatlabRandOptions}.
 */
export function parseMatlabCallArgs(
  fn: string,
  args: readonly unknown[]
): { gen: Generator; dims: number[] | null; singlePrecision: boolean } {
  let start = 0;
  let end = args.length;
  let explicitGen: Generator | null = null;
  let singlePrecision = false;

  if (end > 0) {
    const first = args[0];
    if (first instanceof RandStream) {
      explicitGen = first.generator;
      start = 1;
    } else if (first instanceof Generator) {
      explicitGen = first;
      start = 1;
    }
  }

  if (end > start) {
    const last = args[end - 1];
    if (typeof last === 'string') {
      if (last === 'single' || last === 'float32') {
        singlePrecision = true;
        end--;
      } else if (last === 'double' || last === 'float64') {
        singlePrecision = false;
        end--;
      } else {
        throw new TypeError(`${fn}: unsupported typename '${last}'`);
      }
    } else if (isMatlabRandOptions(last)) {
      if (last.stream !== undefined && last.seed !== undefined) {
        throw new TypeError(`${fn}: give stream or seed, not both`);
      }
      if (last.seed !== undefined) {
        explicitGen = new RandStream('twister', { seed: last.seed }).generator;
      }
      if (last.stream !== undefined) {
        explicitGen = last.stream instanceof RandStream ? last.stream.generator : last.stream;
      }
      if (last.dtype !== undefined) {
        if (last.dtype === 'single' || last.dtype === 'float32') {
          singlePrecision = true;
        } else if (last.dtype === 'double' || last.dtype === 'float64') {
          singlePrecision = false;
        } else {
          throw new TypeError(`${fn}: unsupported dtype '${String(last.dtype)}'`);
        }
      } else if (last.like instanceof Float32Array) {
        singlePrecision = true;
      }
      end--;
    }
  }

  const gen = explicitGen ?? RandStream.getGlobalStream().generator;
  const dimCount = end - start;
  if (dimCount === 0) {
    return { gen, dims: null, singlePrecision };
  }

  let dims: number[];
  if (dimCount === 1) {
    const only = args[start];
    if (Array.isArray(only)) {
      dims = [];
      for (let i = 0; i < only.length; i++) {
        assertRngNonNegInt(fn, `size[${i}]`, only[i]);
        dims.push(only[i]);
      }
    } else if (typeof only === 'number') {
      assertRngNonNegInt(fn, 'n', only);
      // MATLAB convention: rand(n) creates an n x n square matrix!
      dims = [only, only];
    } else {
      throw new TypeError(`${fn}: size arguments must be non-negative integers or a shape array`);
    }
  } else {
    dims = [];
    for (let i = start; i < end; i++) {
      const v = args[i];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: dimension arguments must be non-negative integers`);
      }
      assertRngNonNegInt(fn, `dim[${i - start}]`, v);
      dims.push(v);
    }
  }

  const total = productOfDims(dims);
  if (total > MAX_RANDOM_ELEMENTS) {
    throw new RangeError(`${fn}: total elements ${total} exceeds limit of ${MAX_RANDOM_ELEMENTS}`);
  }
  return { gen, dims, singlePrecision };
}

/**
 * MATLAB-compatible random number stream (`RandStream`) supporting multiple generator
 * families (`'twister'`, `'combRecursive'`, `'philox'`, `'pcg64'`, `'pcg64dxsm'`, `'sfc64'`),
 * reproducible substreams, full state save/restore, and stream-scoped sampling.
 *
 * @example
 * ```ts
 * const s = new RandStream('twister', { seed: 0 });
 * s.rand(1, 3); // [[0.8147236863931789, 0.9057919370756192, 0.12698681629350606]]
 * ```
 */
export class RandStream {
  /** Canonical generator family name. */
  readonly type: RandStreamType;

  private _seed: number;
  private _substream: number;
  private _bitGenerator: BitGenerator;
  private _generator: Generator;

  /**
   * Create a new {@link RandStream}.
   *
   * @param type - Generator family (default `'twister'`).
   * @param options - Optional `{ seed, substream }` configuration.
   */
  constructor(type: RandStreamType = 'twister', options?: RandStreamOptions) {
    this.type = canonicalizeStreamType(type);
    this._seed = resolveSeedValue(options?.seed);
    const sub = options?.substream ?? 1;
    if (typeof sub !== 'number' || !Number.isSafeInteger(sub) || sub < 1) {
      throw new RangeError(`RandStream: substream must be a positive integer (got ${sub})`);
    }
    this._substream = sub;
    this._bitGenerator = buildBitGenerator(this.type, this._seed, this._substream);
    this._generator = new Generator(this._bitGenerator);
  }

  /** Seed used when this stream was initialized or last reset. */
  get seed(): number {
    return this._seed;
  }

  /** Underlying {@link Generator} instance backed by this stream's {@link BitGenerator}. */
  get generator(): Generator {
    return this._generator;
  }

  /** Current 1-based substream index. Setting it jumps deterministically to that substream. */
  get substream(): number {
    return this._substream;
  }

  set substream(value: number) {
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) {
      throw new RangeError(`RandStream.substream: must be a positive integer (got ${value})`);
    }
    this._substream = value;
    this._bitGenerator = buildBitGenerator(this.type, this._seed, this._substream);
    this._generator = new Generator(this._bitGenerator);
  }

  /**
   * Reset this stream to its original seed (or a new `seed`) at substream `1`.
   *
   * @param seed - Optional new seed (`number | 'shuffle'`); omit to reuse `this.seed`.
   */
  reset(seed?: number | 'shuffle'): void {
    if (seed !== undefined) {
      this._seed = resolveSeedValue(seed);
    }
    this._substream = 1;
    this._bitGenerator = buildBitGenerator(this.type, this._seed, 1);
    this._generator = new Generator(this._bitGenerator);
  }

  /**
   * Capture a deep-copied state snapshot of this stream for exact later restoration.
   *
   * @returns Serializable {@link RandStreamState}.
   */
  getState(): RandStreamState {
    return {
      type: this.type,
      seed: this._seed,
      substream: this._substream,
      bitGeneratorState: this._bitGenerator.state,
    };
  }

  /**
   * Restore this stream to a previously captured {@link RandStreamState}.
   *
   * @param state - State snapshot obtained from {@link getState}.
   */
  setState(state: RandStreamState): void {
    const canon = canonicalizeStreamType(state.type);
    if (canon !== this.type) {
      throw new TypeError(
        `RandStream.setState: state type '${state.type}' does not match stream type '${this.type}'`
      );
    }
    this._seed = state.seed;
    this._substream = state.substream;
    const bg = buildEmptyBitGenerator(this.type);
    bg.state = state.bitGeneratorState;
    this._bitGenerator = bg;
    this._generator = new Generator(bg);
  }

  /** Draw uniform `[0, 1)` values from this stream using MATLAB dimension rules. */
  rand(...args: unknown[]): number | NestedArray<number> {
    return rand(this, ...args);
  }

  /** Draw standard normal `N(0, 1)` values from this stream using MATLAB dimension rules. */
  randn(...args: unknown[]): number | NestedArray<number> {
    return randn(this, ...args);
  }

  /** Draw 1-based inclusive random integers from this stream using MATLAB `randi` rules. */
  randi(
    imax: number | readonly [number, number],
    ...args: unknown[]
  ): number | NestedArray<number> {
    return randi(this, imax, ...args);
  }

  /** Draw a 1-based random permutation of `1..n` (or `k` unique draws) from this stream. */
  randperm(n: number, k?: number): number[] {
    return randperm(this, n, k);
  }

  /**
   * Create one or more independent {@link RandStream} instances (`RandStream.create`).
   *
   * @param type - Generator family (default `'twister'`).
   * @param options - Optional `{ numStreams, seed, substream }`.
   * @returns A single {@link RandStream} when `numStreams` is omitted or `1`, else an array of `numStreams` streams.
   */
  static create(
    type: RandStreamType = 'twister',
    options?: RandStreamCreateOptions
  ): RandStream | RandStream[] {
    const numStreams = options?.numStreams ?? 1;
    if (typeof numStreams !== 'number' || !Number.isSafeInteger(numStreams) || numStreams < 1) {
      throw new RangeError(
        `RandStream.create: numStreams must be a positive integer (got ${numStreams})`
      );
    }
    const seed = resolveSeedValue(options?.seed);
    const startSub = options?.substream ?? 1;
    if (numStreams === 1) {
      return new RandStream(type, { seed, substream: startSub });
    }
    const streams: RandStream[] = new Array(numStreams);
    for (let i = 0; i < numStreams; i++) {
      streams[i] = new RandStream(type, { seed, substream: startSub + i });
    }
    return streams;
  }

  /**
   * Return the active global MATLAB {@link RandStream} (lazily initialized to `'twister'`, seed `0`).
   *
   * @returns The current global {@link RandStream}.
   */
  static getGlobalStream(): RandStream {
    if (globalMatlabStream === null) {
      globalMatlabStream = new RandStream('twister', { seed: 0 });
    }
    return globalMatlabStream;
  }

  /**
   * Replace the global MATLAB {@link RandStream} used by {@link rand}, {@link randn},
   * {@link randi}, {@link randperm}, and {@link rng}.
   *
   * @param stream - New global {@link RandStream}.
   * @returns The previous global {@link RandStream}.
   */
  static setGlobalStream(stream: RandStream): RandStream {
    if (!(stream instanceof RandStream)) {
      throw new TypeError('RandStream.setGlobalStream: stream must be a RandStream instance');
    }
    const prev = RandStream.getGlobalStream();
    globalMatlabStream = stream;
    return prev;
  }
}

let globalMatlabStream: RandStream | null = null;

function isRngSettings(value: unknown): value is RngSettings {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const obj: Record<string, unknown> = Object(value);
  return 'type' in obj && 'seed' in obj && 'state' in obj;
}

function snapshotGlobalRng(): RngSettings {
  const s = RandStream.getGlobalStream();
  return {
    type: s.type,
    seed: s.seed,
    state: s.getState(),
  };
}

/**
 * Control the global MATLAB random number generator used by {@link rand}, {@link randn},
 * {@link randi}, and {@link randperm} (MATLAB `rng` parity).
 *
 * - `rng()` returns the current {@link RngSettings} without mutating state.
 * - `rng('default')` resets to `'twister'` with seed `0` and returns the **previous** settings.
 * - `rng('shuffle')` reseeds the current generator type with OS entropy and returns previous settings.
 * - `rng(seed)` reseeds the current generator type with `seed` and returns previous settings.
 * - `rng(seed, generatorType)` switches both seed (`number | 'shuffle'`) and generator type.
 * - `rng(savedSettings)` restores exact saved generator type, seed, and internal state.
 *
 * Does **not** alter mathjs's `random`/`randomInt`/`pickRandom` stream (`seedProbabilityRng`).
 *
 * @param seedOrCommand - Optional seed, `'default'`, `'shuffle'`, or saved {@link RngSettings}.
 * @param generatorType - Optional {@link RandStreamType} when specifying a seed or `'shuffle'`.
 * @returns Current settings (when called with no arguments) or previous settings (when mutating).
 *
 * @example
 * ```ts
 * const prev = rng('default');
 * const vals = rand(1, 3);
 * rng(prev); // restore previous state
 * ```
 */
export function rng(
  seedOrCommand?: number | 'default' | 'shuffle' | RngSettings,
  generatorType?: RandStreamType
): RngSettings {
  const prev = snapshotGlobalRng();
  if (seedOrCommand === undefined) {
    return prev;
  }

  if (seedOrCommand === 'default') {
    if (generatorType !== undefined) {
      throw new TypeError(`rng: cannot specify generatorType together with 'default'`);
    }
    globalMatlabStream = new RandStream('twister', { seed: 0 });
    return prev;
  }

  if (isRngSettings(seedOrCommand)) {
    if (generatorType !== undefined) {
      throw new TypeError('rng: cannot specify generatorType when restoring saved settings');
    }
    const targetType = canonicalizeStreamType(seedOrCommand.type);
    const restored = new RandStream(targetType, { seed: seedOrCommand.seed });
    restored.setState(seedOrCommand.state);
    globalMatlabStream = restored;
    return prev;
  }

  if (seedOrCommand === 'shuffle' || typeof seedOrCommand === 'number') {
    const targetType =
      generatorType !== undefined
        ? canonicalizeStreamType(generatorType)
        : RandStream.getGlobalStream().type;
    globalMatlabStream = new RandStream(targetType, { seed: seedOrCommand });
    return prev;
  }

  throw new TypeError(
    `rng: expected a non-negative integer seed, 'default', 'shuffle', or RngSettings`
  );
}

/**
 * Draw uniformly distributed random numbers in `(0, 1)` following MATLAB's `rand` conventions.
 *
 * - `rand()` → scalar
 * - `rand(n)` → `n × n` square 2-D array
 * - `rand(m, n, ...)` or `rand([m, n, ...])` → column-major filled array of shape `[m, n, ...]`
 * - Optional leading {@link RandStream} / {@link Generator} and/or trailing `'single' | 'double'` / {@link MatlabRandOptions}.
 *
 * @param args - Optional stream, dimension(s) or shape tuple, and precision options.
 * @returns Scalar float or column-major nested array of uniform draws.
 */
export function rand(...args: unknown[]): number | NestedArray<number> {
  const { gen, dims, singlePrecision } = parseMatlabCallArgs('rand', args);
  const draw = singlePrecision
    ? () => Math.fround(gen.bitGenerator.nextDouble())
    : () => gen.bitGenerator.nextDouble();
  if (dims === null) return draw();
  return fillColumnMajor(dims, draw);
}

/**
 * Draw standard normal `N(0, 1)` random numbers following MATLAB's `randn` conventions.
 *
 * - `randn()` → scalar
 * - `randn(n)` → `n × n` square 2-D array
 * - `randn(m, n, ...)` or `randn([m, n, ...])` → column-major filled array of shape `[m, n, ...]`
 * - Optional leading {@link RandStream} / {@link Generator} and/or trailing `'single' | 'double'` / {@link MatlabRandOptions}.
 *
 * @param args - Optional stream, dimension(s) or shape tuple, and precision options.
 * @returns Scalar float or column-major nested array of standard normal draws.
 */
export function randn(...args: unknown[]): number | NestedArray<number> {
  const { gen, dims, singlePrecision } = parseMatlabCallArgs('randn', args);
  const draw = singlePrecision
    ? () => {
        const v = gen.standardNormal();
        return typeof v === 'number' ? Math.fround(v) : 0;
      }
    : () => {
        const v = gen.standardNormal();
        return typeof v === 'number' ? v : 0;
      };
  if (dims === null) return draw();
  return fillColumnMajor(dims, draw);
}

/**
 * Draw uniformly distributed 1-based inclusive random integers following MATLAB's `randi` conventions.
 *
 * - `randi(imax, ...dims)` draws integers in `[1, imax]` inclusive.
 * - `randi([imin, imax], ...dims)` draws integers in `[imin, imax]` inclusive.
 * - Optional leading {@link RandStream} or {@link Generator} (`randi(stream, imax, ...dims)`).
 *
 * @param first - Upper bound `imax`, `[imin, imax]` pair, or explicit {@link RandStream} / {@link Generator}.
 * @param rest - Remaining bounds/dimensions/options.
 * @returns Scalar integer or column-major nested array of integers.
 */
export function randi(
  first: number | readonly [number, number] | RandStream | Generator,
  ...rest: unknown[]
): number | NestedArray<number> {
  let streamPrefix: unknown[] = [];
  let rangeArg: unknown;
  let dimArgs: unknown[];

  if (first instanceof RandStream || first instanceof Generator) {
    streamPrefix = [first];
    if (rest.length === 0) {
      throw new TypeError('randi: imax argument is required');
    }
    rangeArg = rest[0];
    dimArgs = rest.slice(1);
  } else {
    rangeArg = first;
    dimArgs = rest;
  }

  let imin: number;
  let imax: number;
  if (typeof rangeArg === 'number') {
    if (!Number.isSafeInteger(rangeArg) || rangeArg < 1) {
      throw new RangeError(`randi: imax must be a positive integer (got ${rangeArg})`);
    }
    imin = 1;
    imax = rangeArg;
  } else if (Array.isArray(rangeArg) && rangeArg.length === 2) {
    const lo = rangeArg[0];
    const hi = rangeArg[1];
    if (
      typeof lo !== 'number' ||
      typeof hi !== 'number' ||
      !Number.isSafeInteger(lo) ||
      !Number.isSafeInteger(hi)
    ) {
      throw new TypeError('randi: [imin, imax] bounds must be safe integers');
    }
    if (hi < lo) {
      throw new RangeError(`randi: imax (${hi}) must be >= imin (${lo})`);
    }
    imin = lo;
    imax = hi;
  } else {
    throw new TypeError('randi: first argument must be a positive integer imax or [imin, imax]');
  }

  const { gen, dims } = parseMatlabCallArgs('randi', [...streamPrefix, ...dimArgs]);
  const span = imax - imin;
  const draw = (): number => {
    if (span === 0) return imin;
    if (span <= 0xffffffff) {
      return imin + lemireBoundedUint32(gen.bitGenerator, span);
    }
    return imin + Math.floor(gen.bitGenerator.nextDouble() * (span + 1));
  };
  if (dims === null) return draw();
  return fillColumnMajor(dims, draw);
}

/**
 * Return a random permutation of the 1-based integers `1..n` (or `k` unique integers selected
 * from `1..n` without replacement), following MATLAB's `randperm(n)` / `randperm(n, k)`.
 *
 * @param nOrStream - Positive/zero integer `n`, or an explicit {@link RandStream} / {@link Generator}.
 * @param kOrN - Optional `k` (`0 <= k <= n`), or `n` when a stream is passed first.
 * @param maybeK - Optional `k` when a stream is passed first.
 * @returns Array of length `k` (or `n`) containing unique 1-based integers in `[1, n]`.
 *
 * @example
 * ```ts
 * rng('default');
 * randperm(5);    // random permutation of [1, 2, 3, 4, 5]
 * randperm(10, 3); // 3 unique integers from 1..10
 * ```
 */
export function randperm(
  nOrStream: number | RandStream | Generator,
  kOrN?: number,
  maybeK?: number
): number[] {
  let gen: Generator;
  let n: number;
  let k: number | undefined;

  if (nOrStream instanceof RandStream) {
    gen = nOrStream.generator;
    if (kOrN === undefined) throw new TypeError('randperm: n is required');
    n = kOrN;
    k = maybeK;
  } else if (nOrStream instanceof Generator) {
    gen = nOrStream;
    if (kOrN === undefined) throw new TypeError('randperm: n is required');
    n = kOrN;
    k = maybeK;
  } else {
    gen = RandStream.getGlobalStream().generator;
    n = nOrStream;
    k = kOrN;
  }

  assertRngNonNegInt('randperm', 'n', n);
  const count = k === undefined ? n : k;
  assertRngNonNegInt('randperm', 'k', count);
  if (count > n) {
    throw new RangeError(`randperm: k (${count}) cannot exceed n (${n})`);
  }
  if (count === 0) return [];

  if (count === n) {
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) out[i] = i + 1;
    gen.shuffle(out);
    return out;
  }

  // O(k) Floyd's sampling without replacement + shuffle for partial randperm(n, k)
  const chosen = new Set<number>();
  const start = n - count;
  for (let j = start; j < n; j++) {
    const t = lemireBoundedUint32(gen.bitGenerator, j);
    chosen.add(chosen.has(t) ? j : t);
  }
  const out: number[] = [];
  for (const idx of chosen) {
    out.push(idx + 1);
  }
  if (out.length > 1) {
    gen.shuffle(out);
  }
  return out;
}
