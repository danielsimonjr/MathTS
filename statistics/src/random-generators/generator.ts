/**
 * NumPy 2.5.5-compatible {@link Generator} class and {@link defaultRng} factory.
 *
 * Wraps any {@link BitGenerator} (defaulting to {@link PCG64}) and exposes the complete
 * NumPy `Generator` surface:
 * - Core primitives: `random`, `integers`, `bytes`, `choice`, `shuffle`, `permutation`, `permuted`, `spawn`
 * - Continuous samplers: `normal`, `standardNormal`, `uniform`, `beta`, `chisquare`, `exponential`,
 *   `gamma`, `lognormal`, `multivariateNormal`, `standardT`, `dirichlet`, `f`, `gumbel`, `laplace`,
 *   `logistic`, `noncentralChisquare`, `noncentralF`, `pareto`, `power`, `rayleigh`,
 *   `standardCauchy`, `standardExponential`, `standardGamma`, `triangular`, `vonmises`, `wald`, `weibull`
 * - Discrete samplers: `binomial`, `poisson`, `geometric`, `hypergeometric`, `logseries`,
 *   `multinomial`, `multivariateHypergeometric`, `negativeBinomial`, `zipf`
 */

import {
  assertFinite,
  assertRngNonNegInt,
  deepCloneNested,
  fillNestedArray,
  fillNestedVectors,
  inferNestedShape,
  normalizeRngAxis,
  normalizeSize,
  productOfDims,
  type ChoiceOptions,
  type FloatArrayOutput,
  type FloatDtype,
  type IntegerDtype,
  type IntegerTypedArray,
  type IntegersOptions,
  type MultivariateHypergeometricMethod,
  type MultivariateNormalGenOptions,
  type NestedArray,
  type PermutedOptions,
  type RandomOptions,
  type RandomSize,
  type StandardExponentialOptions,
} from './types.js';
import { type SeedInput } from './seed-sequence.js';
import { BitGenerator } from './bit-generator.js';
import { PCG64 } from './pcg64.js';
import {
  lemireBoundedUint32,
  lemireBoundedUint64,
  randomInterval32,
  standardGammaScalar,
  zigguratExponential,
  zigguratNormal,
} from './ziggurat.js';
import {
  computeMvnFactor,
  drawMvnFromFactor,
  sampleBeta,
  sampleChisquare,
  sampleDirichlet,
  sampleF,
  sampleGumbel,
  sampleLaplace,
  sampleLogistic,
  sampleLognormal,
  sampleNoncentralChisquare,
  sampleNoncentralF,
  samplePareto,
  samplePower,
  sampleRayleigh,
  sampleStandardCauchy,
  sampleStandardT,
  sampleTriangular,
  sampleVonmises,
  sampleWald,
  sampleWeibull,
} from './samplers-continuous.js';
import {
  sampleBinomial,
  sampleGeometric,
  sampleHypergeometric,
  sampleLogseries,
  sampleMultinomial,
  sampleMultivariateHypergeometric,
  sampleNegativeBinomial,
  samplePoisson,
  sampleZipf,
} from './samplers-discrete.js';

/** Accepted input to {@link defaultRng}: seed, `SeedSequence`, `BitGenerator`, or existing `Generator`. */
export type DefaultRngInput = SeedInput | BitGenerator | Generator;

/** Mutable 1-D typed array accepted by {@link Generator.shuffle} and {@link Generator.permutation}. */
export type MutableTypedArray =
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | Float32Array
  | Float64Array;

function isMutableTypedArray(value: unknown): value is MutableTypedArray {
  return (
    value instanceof Int8Array ||
    value instanceof Uint8Array ||
    value instanceof Uint8ClampedArray ||
    value instanceof Int16Array ||
    value instanceof Uint16Array ||
    value instanceof Int32Array ||
    value instanceof Uint32Array ||
    value instanceof Float32Array ||
    value instanceof Float64Array
  );
}

function cloneTypedArray(arr: MutableTypedArray): MutableTypedArray {
  if (arr instanceof Int8Array) return new Int8Array(arr);
  if (arr instanceof Uint8Array) return new Uint8Array(arr);
  if (arr instanceof Uint8ClampedArray) return new Uint8ClampedArray(arr);
  if (arr instanceof Int16Array) return new Int16Array(arr);
  if (arr instanceof Uint16Array) return new Uint16Array(arr);
  if (arr instanceof Int32Array) return new Int32Array(arr);
  if (arr instanceof Uint32Array) return new Uint32Array(arr);
  if (arr instanceof Float32Array) return new Float32Array(arr);
  return new Float64Array(arr);
}

interface DtypeRange {
  min: bigint;
  max: bigint;
  bits: 1 | 8 | 16 | 32 | 64;
}

function getIntegerDtypeRange(dtype: IntegerDtype): DtypeRange {
  switch (dtype) {
    case 'bool':
      return { min: 0n, max: 1n, bits: 1 };
    case 'int8':
      return { min: -128n, max: 127n, bits: 8 };
    case 'uint8':
      return { min: 0n, max: 255n, bits: 8 };
    case 'int16':
      return { min: -32768n, max: 32767n, bits: 16 };
    case 'uint16':
      return { min: 0n, max: 65535n, bits: 16 };
    case 'int32':
      return { min: -2147483648n, max: 2147483647n, bits: 32 };
    case 'uint32':
      return { min: 0n, max: 4294967295n, bits: 32 };
    case 'int64':
      return { min: -9223372036854775808n, max: 9223372036854775807n, bits: 64 };
    case 'uint64':
      return { min: 0n, max: 18446744073709551615n, bits: 64 };
    case 'number':
      return {
        min: BigInt(Number.MIN_SAFE_INTEGER),
        max: BigInt(Number.MAX_SAFE_INTEGER),
        bits: 64,
      };
    default:
      throw new TypeError(`integers: unsupported dtype '${String(dtype)}'`);
  }
}

function toBigIntBound(fn: string, name: string, value: number | bigint): bigint {
  if (typeof value === 'bigint') return value;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || !Number.isInteger(value)) {
      throw new TypeError(`${fn}: ${name} must be a finite integer (got ${value})`);
    }
    return BigInt(value);
  }
  throw new TypeError(`${fn}: ${name} must be an integer or bigint`);
}

function isIntegersOptions(value: unknown): value is IntegersOptions {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const obj: Record<string, unknown> = Object(value);
  return 'size' in obj || 'dtype' in obj || 'endpoint' in obj;
}

function validateOutBuffer(
  fn: string,
  out: Float64Array | Float32Array,
  dtype: FloatDtype,
  expectedLength: number | null
): void {
  if (dtype === 'float32' && !(out instanceof Float32Array)) {
    throw new TypeError(`${fn}: out buffer must be Float32Array when dtype is 'float32'`);
  }
  if (dtype === 'float64' && !(out instanceof Float64Array)) {
    throw new TypeError(`${fn}: out buffer must be Float64Array when dtype is 'float64'`);
  }
  if (expectedLength !== null && out.length !== expectedLength) {
    throw new RangeError(
      `${fn}: out length (${out.length}) does not match requested size (${expectedLength})`
    );
  }
}

function fillTypedFloat(
  n: number,
  dtype: FloatDtype,
  draw64: () => number,
  draw32: () => number,
  out?: Float64Array | Float32Array
): FloatArrayOutput {
  if (out !== undefined) {
    validateOutBuffer('random', out, dtype, n);
    if (out instanceof Float32Array) {
      for (let i = 0; i < n; i++) out[i] = draw32();
    } else {
      for (let i = 0; i < n; i++) out[i] = draw64();
    }
    return out;
  }
  if (dtype === 'float32') {
    const arr = new Float32Array(n);
    for (let i = 0; i < n; i++) arr[i] = draw32();
    return arr;
  }
  const arr = new Float64Array(n);
  for (let i = 0; i < n; i++) arr[i] = draw64();
  return arr;
}

/**
 * Container for a {@link BitGenerator} providing NumPy 2.5.5-compatible random sampling methods.
 *
 * Construct via {@link defaultRng} (recommended, backed by {@link PCG64}) or pass an explicit
 * {@link BitGenerator} (`PCG64`, `PCG64DXSM`, `MT19937`, `Philox`, `SFC64`).
 *
 * @example
 * ```ts
 * const rng = defaultRng(42);
 * rng.random(3);             // Float64Array of 3 uniforms in [0, 1)
 * rng.integers(0, 10, 5);    // Float64Array / Int32Array of 5 ints in [0, 10)
 * rng.normal(0, 1, [2, 3]);  // 2x3 nested array of standard normals
 * ```
 */
export class Generator {
  /** Underlying {@link BitGenerator} providing raw pseudo-random bits. */
  readonly bitGenerator: BitGenerator;

  /**
   * Create a new {@link Generator} wrapping `bitGenerator`.
   *
   * @param bitGenerator - Concrete {@link BitGenerator} instance.
   */
  constructor(bitGenerator: BitGenerator) {
    if (!(bitGenerator instanceof BitGenerator)) {
      throw new TypeError('Generator: bitGenerator must be an instance of BitGenerator');
    }
    this.bitGenerator = bitGenerator;
  }

  /**
   * Spawn `nChildren` independent child {@link Generator} instances backed by spawned
   * child BitGenerators (`numpy.random.Generator.spawn`).
   *
   * @param nChildren - Non-negative integer count of child generators to spawn.
   * @returns Array of `nChildren` independent {@link Generator} instances.
   */
  spawn(nChildren: number): Generator[] {
    assertRngNonNegInt('Generator.spawn', 'nChildren', nChildren);
    return this.bitGenerator.spawn(nChildren).map((bg) => new Generator(bg));
  }

  // -------------------------------------------------------------------------
  // Core primitives: random, integers, bytes
  // -------------------------------------------------------------------------

  /**
   * Return random floats in the half-open interval `[0.0, 1.0)` (`numpy.random.Generator.random`,
   * bit-exact with NumPy 2.5.5 for both `'float64'` and `'float32'`).
   *
   * @param size - Omit for a scalar, integer `n` for a 1-D TypedArray, or shape tuple for nested arrays.
   * @param options - Optional `{ dtype?: 'float64' | 'float32', out?: Float64Array | Float32Array }`.
   * @returns Scalar number, `Float64Array`/`Float32Array`, or nested array matching `size`.
   */
  random(): number;
  random(size: undefined, options: RandomOptions & { out: FloatArrayOutput }): FloatArrayOutput;
  random(size: undefined, options?: RandomOptions): number;
  random(size: number, options?: RandomOptions): FloatArrayOutput;
  random(size: readonly number[], options?: RandomOptions): NestedArray<number>;
  random(
    size?: RandomSize,
    options?: RandomOptions
  ): number | FloatArrayOutput | NestedArray<number>;
  random(
    size?: RandomSize,
    options?: RandomOptions
  ): number | FloatArrayOutput | NestedArray<number> {
    const dtype: FloatDtype =
      options?.dtype ?? (options?.out instanceof Float32Array ? 'float32' : 'float64');
    if (dtype !== 'float64' && dtype !== 'float32') {
      throw new TypeError(`random: dtype must be 'float64' or 'float32'`);
    }
    const draw64 = () => this.bitGenerator.nextDouble();
    const draw32 = () => this.bitGenerator.nextFloat32();

    if (size === undefined) {
      if (options?.out !== undefined) {
        return fillTypedFloat(options.out.length, dtype, draw64, draw32, options.out);
      }
      return dtype === 'float32' ? draw32() : draw64();
    }
    if (typeof size === 'number') {
      const dims = normalizeSize('random', size);
      return fillTypedFloat(dims[0], dtype, draw64, draw32, options?.out);
    }
    if (options?.out !== undefined) {
      throw new TypeError(
        'random: out buffer is only supported with 1-D numeric size or omitted size'
      );
    }
    const dims = normalizeSize('random', size);
    return fillNestedArray(dims, dtype === 'float32' ? draw32 : draw64);
  }

  /**
   * Return random integers from `low` (inclusive) to `high` (exclusive, or inclusive when
   * `endpoint: true`), bit-exact with `numpy.random.Generator.integers` across all integer dtypes.
   *
   * @param low - Lowest signed integer (or upper bound if `high` is omitted, drawing from `[0, low)`).
   * @param highOrOptions - Optional upper bound, or an {@link IntegersOptions} object when drawing from `[0, low)`.
   * @param sizeOrOptions - Optional output shape (`number | number[]`) or {@link IntegersOptions} object.
   * @param options - Optional `{ dtype, endpoint }` when `size` is passed positionally.
   * @returns Scalar integer/bigint/boolean, 1-D TypedArray/boolean[], or nested array matching `size`.
   */
  integers(
    low: number | bigint,
    highOrOptions?: number | bigint | IntegersOptions,
    sizeOrOptions?: RandomSize | IntegersOptions,
    options?: Omit<IntegersOptions, 'size'>
  ):
    | number
    | bigint
    | boolean
    | IntegerTypedArray
    | boolean[]
    | NestedArray<number | bigint | boolean> {
    let rawHigh: number | bigint | undefined;
    let size: RandomSize | undefined;
    let dtype: IntegerDtype = 'number';
    let endpoint = false;

    if (isIntegersOptions(highOrOptions)) {
      size = highOrOptions.size;
      dtype = highOrOptions.dtype ?? 'number';
      endpoint = highOrOptions.endpoint ?? false;
    } else {
      rawHigh = highOrOptions;
      if (isIntegersOptions(sizeOrOptions)) {
        size = sizeOrOptions.size;
        dtype = sizeOrOptions.dtype ?? 'number';
        endpoint = sizeOrOptions.endpoint ?? false;
      } else {
        size = sizeOrOptions;
        dtype = options?.dtype ?? 'number';
        endpoint = options?.endpoint ?? false;
      }
    }

    const lowBig = rawHigh === undefined ? 0n : toBigIntBound('integers', 'low', low);
    const highBig =
      rawHigh === undefined
        ? toBigIntBound('integers', 'high', low)
        : toBigIntBound('integers', 'high', rawHigh);

    const upperIncl = endpoint ? highBig : highBig - 1n;
    if (upperIncl < lowBig) {
      throw new RangeError(endpoint ? 'integers: low > high' : 'integers: low >= high');
    }

    const rangeInfo = getIntegerDtypeRange(dtype);
    if (lowBig < rangeInfo.min || upperIncl > rangeInfo.max) {
      throw new RangeError(
        `integers: bounds [${lowBig}, ${upperIncl}] out of range for dtype '${dtype}'`
      );
    }

    const span = upperIncl - lowBig; // inclusive span >= 0n
    const bg = this.bitGenerator;

    // Build exact NumPy buffered draw closures matching uint8/uint16/bool/uint32/uint64 bit packing
    let bitBuf = 0;
    let bitRem = 0;

    const drawBit = (): number => {
      if (bitRem === 0) {
        bitBuf = bg.nextUint32();
        bitRem = 32;
      }
      const b = bitBuf & 1;
      bitBuf >>>= 1;
      bitRem--;
      return b;
    };

    let byteBuf = 0;
    let byteRem = 0;
    const nextByte = (): number => {
      if (byteRem === 0) {
        byteBuf = bg.nextUint32();
        byteRem = 4;
      }
      const b = byteBuf & 0xff;
      byteBuf >>>= 8;
      byteRem--;
      return b;
    };

    let shortBuf = 0;
    let shortRem = 0;
    const nextShort = (): number => {
      if (shortRem === 0) {
        shortBuf = bg.nextUint32();
        shortRem = 2;
      }
      const s = shortBuf & 0xffff;
      shortBuf >>>= 16;
      shortRem--;
      return s;
    };

    const drawUint8Lemire = (rng: number): number => {
      if (rng === 0) return 0;
      if (rng === 0xff) return nextByte();
      const range = rng + 1;
      const thresh = (0x100 - range) % range;
      for (;;) {
        const x = nextByte();
        const m = (x * range) & 0xffff;
        const lo = m & 0xff;
        if (lo >= range || lo >= thresh) return m >>> 8;
      }
    };

    const drawUint16Lemire = (rng: number): number => {
      if (rng === 0) return 0;
      if (rng === 0xffff) return nextShort();
      const range = rng + 1;
      const thresh = (0x10000 - range) % range;
      for (;;) {
        const x = nextShort();
        const m = Math.imul(x, range) >>> 0;
        const lo = m & 0xffff;
        if (lo >= range || lo >= thresh) return m >>> 16;
      }
    };

    const drawBig = (): bigint => {
      if (span === 0n) return lowBig;
      if (rangeInfo.bits === 1) {
        return BigInt(drawBit());
      }
      if (rangeInfo.bits === 8) {
        return lowBig + BigInt(drawUint8Lemire(Number(span)));
      }
      if (rangeInfo.bits === 16) {
        return lowBig + BigInt(drawUint16Lemire(Number(span)));
      }
      if (span <= 0xffffffffn) {
        return lowBig + BigInt(lemireBoundedUint32(bg, Number(span)));
      }
      return lowBig + lemireBoundedUint64(bg, span);
    };

    const drawNum = (): number => Number(drawBig());
    const drawBool = (): boolean => (span === 0n ? lowBig !== 0n : drawBit() !== 0);

    if (size === undefined) {
      if (dtype === 'bool') return drawBool();
      if (dtype === 'int64' || dtype === 'uint64') return drawBig();
      return drawNum();
    }

    if (typeof size === 'number') {
      const n = normalizeSize('integers', size)[0];
      if (dtype === 'bool') {
        const out: boolean[] = new Array(n);
        for (let i = 0; i < n; i++) out[i] = drawBool();
        return out;
      }
      if (dtype === 'int8') {
        const out = new Int8Array(n);
        for (let i = 0; i < n; i++) out[i] = drawNum();
        return out;
      }
      if (dtype === 'uint8') {
        const out = new Uint8Array(n);
        for (let i = 0; i < n; i++) out[i] = drawNum();
        return out;
      }
      if (dtype === 'int16') {
        const out = new Int16Array(n);
        for (let i = 0; i < n; i++) out[i] = drawNum();
        return out;
      }
      if (dtype === 'uint16') {
        const out = new Uint16Array(n);
        for (let i = 0; i < n; i++) out[i] = drawNum();
        return out;
      }
      if (dtype === 'int32') {
        const out = new Int32Array(n);
        for (let i = 0; i < n; i++) out[i] = drawNum();
        return out;
      }
      if (dtype === 'uint32') {
        const out = new Uint32Array(n);
        for (let i = 0; i < n; i++) out[i] = drawNum();
        return out;
      }
      if (dtype === 'int64') {
        const out = new BigInt64Array(n);
        for (let i = 0; i < n; i++) out[i] = drawBig();
        return out;
      }
      if (dtype === 'uint64') {
        const out = new BigUint64Array(n);
        for (let i = 0; i < n; i++) out[i] = drawBig();
        return out;
      }
      const out = new Float64Array(n);
      for (let i = 0; i < n; i++) out[i] = drawNum();
      return out;
    }

    const dims = normalizeSize('integers', size);
    if (dtype === 'bool') {
      return fillNestedArray(dims, drawBool);
    }
    if (dtype === 'int64' || dtype === 'uint64') {
      return fillNestedArray(dims, drawBig);
    }
    return fillNestedArray(dims, drawNum);
  }

  /**
   * Return `length` random bytes packed little-endian from `nextUint32()`,
   * bit-exact with `numpy.random.Generator.bytes(length)`.
   *
   * @param length - Number of bytes to generate (non-negative integer).
   * @returns `Uint8Array` of length `length`.
   */
  bytes(length: number): Uint8Array {
    assertRngNonNegInt('bytes', 'length', length);
    const out = new Uint8Array(length);
    const fullWords = Math.floor(length / 4);
    let offset = 0;
    for (let i = 0; i < fullWords; i++) {
      const word = this.bitGenerator.nextUint32();
      out[offset++] = word & 0xff;
      out[offset++] = (word >>> 8) & 0xff;
      out[offset++] = (word >>> 16) & 0xff;
      out[offset++] = (word >>> 24) & 0xff;
    }
    const rem = length - offset;
    if (rem > 0) {
      let word = this.bitGenerator.nextUint32();
      for (let j = 0; j < rem; j++) {
        out[offset++] = word & 0xff;
        word >>>= 8;
      }
    }
    return out;
  }

  // -------------------------------------------------------------------------
  // Permutations & sampling: shuffle, permutation, permuted, choice
  // -------------------------------------------------------------------------

  /**
   * Modify an array or TypedArray in place by shuffling its contents along `axis`
   * (default `0`), bit-exact with `numpy.random.Generator.shuffle`.
   *
   * @param x - Mutable JavaScript array (1-D or N-D) or TypedArray to shuffle in place.
   * @param axis - Axis along which to shuffle (default `0`; negative axes supported).
   */
  shuffle(x: unknown[] | MutableTypedArray, axis = 0): void {
    if (isMutableTypedArray(x)) {
      normalizeRngAxis('shuffle', axis, 1);
      for (let i = x.length - 1; i >= 1; i--) {
        const j = randomInterval32(this.bitGenerator, i);
        const tmp = x[i];
        x[i] = x[j];
        x[j] = tmp;
      }
      return;
    }
    if (!Array.isArray(x)) {
      throw new TypeError('shuffle: x must be an array or TypedArray');
    }
    const shape = inferNestedShape('shuffle', x);
    const normAxis = normalizeRngAxis('shuffle', axis, shape.length);
    const len = shape[normAxis];
    if (len <= 1) return;

    if (normAxis === 0) {
      for (let i = len - 1; i >= 1; i--) {
        const j = randomInterval32(this.bitGenerator, i);
        const tmp = x[i];
        x[i] = x[j];
        x[j] = tmp;
      }
      return;
    }

    // Generate shared permutation order along normAxis and apply to every sub-slice (NumPy shuffle semantics)
    const order = new Int32Array(len);
    for (let i = 0; i < len; i++) order[i] = i;
    for (let i = len - 1; i >= 1; i--) {
      const j = randomInterval32(this.bitGenerator, i);
      const tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }

    const applyAlongAxis = (node: unknown[], depth: number): void => {
      if (depth === normAxis) {
        const snapshot = node.slice();
        for (let i = 0; i < len; i++) {
          node[i] = snapshot[order[i]];
        }
        return;
      }
      for (let i = 0; i < node.length; i++) {
        const child = node[i];
        if (Array.isArray(child)) {
          applyAlongAxis(child, depth + 1);
        }
      }
    };
    applyAlongAxis(x, 0);
  }

  /**
   * Randomly permute a sequence or return a permuted range `[0, ..., x - 1]` without
   * mutating the input (`numpy.random.Generator.permutation`, bit-exact with NumPy 2.5.5).
   *
   * @param x - Non-negative integer (permuting `0..x-1`) or array / TypedArray to permute.
   * @param axis - Axis along which to permute array inputs (default `0`).
   * @returns Permuted array or TypedArray.
   */
  permutation(x: number): number[];
  permutation(x: MutableTypedArray): MutableTypedArray;
  permutation<T>(x: readonly T[], axis?: number): T[];
  permutation(
    x: number | MutableTypedArray | readonly unknown[],
    axis = 0
  ): number[] | MutableTypedArray | unknown[] {
    if (typeof x === 'number') {
      assertRngNonNegInt('permutation', 'x', x);
      const out = new Array<number>(x);
      for (let i = 0; i < x; i++) out[i] = i;
      this.shuffle(out);
      return out;
    }
    if (isMutableTypedArray(x)) {
      normalizeRngAxis('permutation', axis, 1);
      const copy = cloneTypedArray(x);
      this.shuffle(copy);
      return copy;
    }
    if (Array.isArray(x)) {
      const cloned = deepCloneNested(x);
      if (!Array.isArray(cloned)) {
        throw new TypeError('permutation: x must be a non-negative integer, array, or TypedArray');
      }
      this.shuffle(cloned, axis);
      return cloned;
    }
    throw new TypeError('permutation: x must be a non-negative integer, array, or TypedArray');
  }

  /**
   * Randomly permute `x` along `axis` with each 1-D slice shuffled **independently**
   * (`numpy.random.Generator.permuted`). When `axis` is omitted, shuffles all flattened
   * elements and reshapes back to the original shape.
   *
   * @param x - Input 1-D or N-D array.
   * @param options - Optional `{ axis?: number, out?: unknown[] }`.
   * @returns Permuted array matching the shape of `x` (or `options.out` if provided).
   */
  permuted(x: readonly unknown[], options?: PermutedOptions): unknown[] {
    if (!Array.isArray(x)) {
      throw new TypeError('permuted: x must be an array');
    }
    const shape = inferNestedShape('permuted', x);

    const target = options?.out !== undefined ? options.out : deepCloneNested(x);
    if (!Array.isArray(target)) {
      throw new TypeError('permuted: out must be an array matching the shape of x');
    }
    if (options?.out !== undefined) {
      const outShape = inferNestedShape('permuted', options.out);
      if (outShape.length !== shape.length || outShape.some((d, idx) => d !== shape[idx])) {
        throw new RangeError('permuted: out shape must match x shape');
      }
      // Copy values from x into target first if out !== x
      if (options.out !== x) {
        const copyInto = (src: readonly unknown[], dst: unknown[], depth: number): void => {
          if (depth === shape.length - 1) {
            for (let i = 0; i < src.length; i++) dst[i] = src[i];
            return;
          }
          for (let i = 0; i < src.length; i++) {
            const s = src[i];
            const d = dst[i];
            if (Array.isArray(s) && Array.isArray(d)) {
              copyInto(s, d, depth + 1);
            }
          }
        };
        copyInto(x, target, 0);
      }
    }

    if (options?.axis === undefined) {
      // Flatten, shuffle all elements, and write back in row-major order
      const flat: unknown[] = [];
      const collect = (node: readonly unknown[], depth: number): void => {
        if (depth === shape.length - 1) {
          for (let i = 0; i < node.length; i++) flat.push(node[i]);
          return;
        }
        for (let i = 0; i < node.length; i++) {
          const child = node[i];
          if (Array.isArray(child)) collect(child, depth + 1);
        }
      };
      collect(target, 0);
      this.shuffle(flat);
      let cursor = 0;
      const writeBack = (node: unknown[], depth: number): void => {
        if (depth === shape.length - 1) {
          for (let i = 0; i < node.length; i++) node[i] = flat[cursor++];
          return;
        }
        for (let i = 0; i < node.length; i++) {
          const child = node[i];
          if (Array.isArray(child)) writeBack(child, depth + 1);
        }
      };
      writeBack(target, 0);
      return target;
    }

    const normAxis = normalizeRngAxis('permuted', options.axis, shape.length);
    const axisLen = shape[normAxis];
    if (axisLen <= 1) return target;

    // Shuffle every 1-D lane along normAxis independently in row-major order of the other axes
    const otherDims: number[] = [];
    for (let d = 0; d < shape.length; d++) {
      if (d !== normAxis) otherDims.push(shape[d]);
    }
    const laneCount = productOfDims(otherDims);
    const laneBuf = new Array<unknown>(axisLen);

    const getAt = (root: unknown[], coords: readonly number[]): unknown => {
      let cur: unknown = root;
      for (let d = 0; d < coords.length; d++) {
        if (!Array.isArray(cur)) break;
        cur = cur[coords[d]];
      }
      return cur;
    };

    const setAt = (root: unknown[], coords: readonly number[], value: unknown): void => {
      let cur: unknown[] = root;
      for (let d = 0; d < coords.length - 1; d++) {
        const next = cur[coords[d]];
        if (!Array.isArray(next)) return;
        cur = next;
      }
      cur[coords[coords.length - 1]] = value;
    };

    const coords = new Array<number>(shape.length).fill(0);
    for (let lane = 0; lane < laneCount; lane++) {
      let rem = lane;
      for (let d = shape.length - 1; d >= 0; d--) {
        if (d === normAxis) continue;
        coords[d] = rem % shape[d];
        rem = Math.floor(rem / shape[d]);
      }
      for (let k = 0; k < axisLen; k++) {
        coords[normAxis] = k;
        laneBuf[k] = getAt(target, coords);
      }
      this.shuffle(laneBuf);
      for (let k = 0; k < axisLen; k++) {
        coords[normAxis] = k;
        setAt(target, coords, laneBuf[k]);
      }
    }

    return target;
  }

  /**
   * Generate a random sample from a 1-D/N-D array or integer range `0..a-1`
   * (`numpy.random.Generator.choice`).
   *
   * Supports sampling with or without replacement (`replace`), custom probability weights (`p`),
   * arbitrary `size` shapes (`number | number[]`), multi-dimensional `axis` selection,
   * and `shuffle: false` for unshuffled without-replacement draws.
   *
   * @param a - Positive integer population size or array to sample from.
   * @param size - Optional output shape (`undefined` for scalar/single slice, `number`, or `number[]`).
   * @param options - Optional `{ replace, p, axis, shuffle }`.
   * @returns Sampled element(s) shaped according to `size` and `axis`.
   */
  choice(a: number, size?: RandomSize, options?: ChoiceOptions): unknown;
  choice<T>(a: readonly T[], size?: RandomSize, options?: ChoiceOptions): unknown;
  choice(a: number | readonly unknown[], size?: RandomSize, options?: ChoiceOptions): unknown {
    const replace = options?.replace ?? true;
    const probs = options?.p;
    const shuffleFlag = options?.shuffle ?? true;
    const bg = this.bitGenerator;

    const isIntPop = typeof a === 'number';
    let popSize: number;
    let arrShape: number[] = [];
    let normAxis = 0;

    if (isIntPop) {
      assertRngNonNegInt('choice', 'a', a);
      popSize = a;
    } else if (Array.isArray(a)) {
      arrShape = inferNestedShape('choice', a);
      normAxis = normalizeRngAxis('choice', options?.axis ?? 0, arrShape.length);
      popSize = arrShape[normAxis];
    } else {
      throw new TypeError('choice: a must be a non-negative integer or array');
    }

    let sizeDims: number[] = [];
    let isScalarSize = false;
    if (size === undefined) {
      isScalarSize = true;
      sizeDims = [];
    } else {
      sizeDims = normalizeSize('choice', size);
    }
    const sampleCount = isScalarSize ? 1 : productOfDims(sizeDims);

    if (popSize === 0) {
      if (sampleCount > 0) {
        throw new RangeError('choice: a must be non-empty when sample size > 0');
      }
      return isIntPop ? [] : fillNestedArray(sizeDims, () => 0);
    }

    // Validate probability vector if supplied
    let cdf: Float64Array | null = null;
    if (probs !== undefined) {
      if (!Array.isArray(probs)) {
        throw new TypeError('choice: p must be an array of probabilities');
      }
      if (probs.length !== popSize) {
        throw new RangeError(
          `choice: p length (${probs.length}) must match population size (${popSize})`
        );
      }
      cdf = new Float64Array(popSize);
      let totalP = 0;
      let nonZeroCount = 0;
      for (let i = 0; i < popSize; i++) {
        const pi = probs[i];
        if (typeof pi !== 'number' || !Number.isFinite(pi) || pi < 0) {
          throw new RangeError(`choice: probabilities must be finite non-negative numbers`);
        }
        if (pi > 0) nonZeroCount++;
        totalP += pi;
        cdf[i] = totalP;
      }
      if (Math.abs(totalP - 1) > 1e-8) {
        throw new RangeError(`choice: probabilities do not sum to 1 (sum = ${totalP})`);
      }
      if (!replace && sampleCount > nonZeroCount) {
        throw new RangeError(
          `choice: fewer non-zero entries in p (${nonZeroCount}) than sample size (${sampleCount})`
        );
      }
      // Normalize final CDF entry to 1.0 to guard floating-point overshoot
      cdf[popSize - 1] = 1;
    } else if (!replace && sampleCount > popSize) {
      throw new RangeError(
        `choice: cannot take a larger sample (${sampleCount}) than population (${popSize}) when replace is false`
      );
    }

    // Draw `sampleCount` indices in [0, popSize - 1]
    const indices = new Int32Array(sampleCount);

    if (replace) {
      if (cdf === null) {
        for (let i = 0; i < sampleCount; i++) {
          indices[i] = lemireBoundedUint32(bg, popSize - 1);
        }
      } else {
        for (let i = 0; i < sampleCount; i++) {
          const u = bg.nextDouble();
          // Binary search in CDF (matches NumPy searchsorted)
          let lo = 0;
          let hi = popSize - 1;
          while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (cdf[mid] <= u) lo = mid + 1;
            else hi = mid;
          }
          indices[i] = lo;
        }
      }
    } else if (probs === undefined) {
      // Uniform without replacement: Floyd's O(k) algorithm (matches NumPy Generator.choice)
      const chosen = new Set<number>();
      const start = popSize - sampleCount;
      for (let j = start; j < popSize; j++) {
        const t = lemireBoundedUint32(bg, j);
        const pick = chosen.has(t) ? j : t;
        chosen.add(pick);
      }
      let idx = 0;
      for (const v of chosen) {
        indices[idx++] = v;
      }
      if (shuffleFlag && sampleCount > 1) {
        this.shuffle(indices);
      }
    } else {
      // Weighted without replacement (exact exponential race / Efraimidis-Spirakis via Exp(1)/p_i)
      // Equivalent to exact sequential sampling without replacement proportional to remaining weights
      // for arbitrary population sizes in O(popSize log popSize) or exact sequential O(k * popSize) when small.
      const remaining = Float64Array.from(probs);
      let remSum = 1;
      for (let draw = 0; draw < sampleCount; draw++) {
        const target = bg.nextDouble() * remSum;
        let acc = 0;
        let picked = popSize - 1;
        for (let i = 0; i < popSize; i++) {
          const wi = remaining[i];
          if (wi <= 0) continue;
          acc += wi;
          if (target < acc) {
            picked = i;
            break;
          }
          picked = i;
        }
        indices[draw] = picked;
        remSum -= remaining[picked];
        remaining[picked] = 0;
        if (remSum < 0) remSum = 0;
      }
    }

    // Map drawn indices to output structure
    if (isIntPop) {
      if (isScalarSize) return indices[0];
      if (typeof size === 'number') {
        const out = new Float64Array(sampleCount);
        for (let i = 0; i < sampleCount; i++) out[i] = indices[i];
        return out;
      }
      let pos = 0;
      return fillNestedArray(sizeDims, () => indices[pos++]);
    }

    // Array input: index along normAxis
    if (arrShape.length === 1) {
      if (isScalarSize) return a[indices[0]];
      if (typeof size === 'number') {
        const out = new Array<unknown>(sampleCount);
        for (let i = 0; i < sampleCount; i++) out[i] = a[indices[i]];
        return out;
      }
      let pos = 0;
      return fillNestedArray(sizeDims, () => a[indices[pos++]]);
    }

    // Multi-dimensional array: take along normAxis
    const takeAlongAxis = (node: readonly unknown[], depth: number): unknown => {
      if (depth === normAxis) {
        if (isScalarSize) {
          return deepCloneNested(node[indices[0]]);
        }
        let pos = 0;
        return fillNestedArray(sizeDims, () => deepCloneNested(node[indices[pos++]]));
      }
      const out = new Array<unknown>(node.length);
      for (let i = 0; i < node.length; i++) {
        const child = node[i];
        out[i] = Array.isArray(child) ? takeAlongAxis(child, depth + 1) : child;
      }
      return out;
    };
    return takeAlongAxis(a, 0);
  }

  // -------------------------------------------------------------------------
  // Helper for shaping univariate float & integer samplers
  // -------------------------------------------------------------------------

  private _sampleUnivariate(
    fn: string,
    size: RandomSize | undefined,
    draw: () => number
  ): number | Float64Array | NestedArray<number> {
    if (size === undefined) return draw();
    if (typeof size === 'number') {
      const n = normalizeSize(fn, size)[0];
      const out = new Float64Array(n);
      for (let i = 0; i < n; i++) out[i] = draw();
      return out;
    }
    const dims = normalizeSize(fn, size);
    return fillNestedArray(dims, draw);
  }

  private _sampleVectorDist(
    fn: string,
    size: RandomSize | undefined,
    drawVec: () => number[]
  ): number[] | NestedArray<number> {
    if (size === undefined) return drawVec();
    const dims = normalizeSize(fn, size);
    return fillNestedVectors(dims, drawVec);
  }

  // -------------------------------------------------------------------------
  // Continuous distribution samplers
  // -------------------------------------------------------------------------

  /**
   * Draw samples from a normal (Gaussian) distribution `N(loc, scale^2)`
   * (`numpy.random.Generator.normal`).
   *
   * @param loc - Mean (default `0`).
   * @param scale - Non-negative standard deviation (default `1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples.
   */
  normal(loc = 0, scale = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('normal', 'loc', loc);
    assertFinite('normal', 'scale', scale);
    if (scale < 0) throw new RangeError(`normal: scale must be non-negative (got ${scale})`);
    return this._sampleUnivariate('normal', size, () =>
      scale === 0 ? loc : loc + scale * zigguratNormal(this.bitGenerator)
    );
  }

  /**
   * Draw samples from a standard normal distribution `N(0, 1)`
   * (`numpy.random.Generator.standard_normal`, 256-layer Ziggurat).
   *
   * @param size - Optional output shape (`number | number[]`).
   * @param options - Optional `{ dtype?: 'float64' | 'float32', out?: Float64Array | Float32Array }`.
   * @returns Scalar or shaped samples.
   */
  standardNormal(
    size?: RandomSize,
    options?: RandomOptions
  ): number | FloatArrayOutput | NestedArray<number> {
    const dtype: FloatDtype =
      options?.dtype ?? (options?.out instanceof Float32Array ? 'float32' : 'float64');
    if (dtype !== 'float64' && dtype !== 'float32') {
      throw new TypeError(`standardNormal: dtype must be 'float64' or 'float32'`);
    }
    const draw64 = () => zigguratNormal(this.bitGenerator);
    const draw32 = () => Math.fround(zigguratNormal(this.bitGenerator));
    if (size === undefined) {
      if (options?.out !== undefined) {
        return fillTypedFloat(options.out.length, dtype, draw64, draw32, options.out);
      }
      return dtype === 'float32' ? draw32() : draw64();
    }
    if (typeof size === 'number') {
      const n = normalizeSize('standardNormal', size)[0];
      return fillTypedFloat(n, dtype, draw64, draw32, options?.out);
    }
    if (options?.out !== undefined) {
      throw new TypeError('standardNormal: out buffer requires a 1-D numeric size or omitted size');
    }
    return fillNestedArray(
      normalizeSize('standardNormal', size),
      dtype === 'float32' ? draw32 : draw64
    );
  }

  /**
   * Draw samples from a uniform distribution on `[low, high)` (`numpy.random.Generator.uniform`).
   *
   * @param low - Lower boundary (default `0`).
   * @param high - Upper boundary (default `1`, must satisfy `high >= low`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples.
   */
  uniform(low = 0, high = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('uniform', 'low', low);
    assertFinite('uniform', 'high', high);
    if (high < low) throw new RangeError(`uniform: high (${high}) must be >= low (${low})`);
    const span = high - low;
    return this._sampleUnivariate('uniform', size, () =>
      span === 0 ? low : low + span * this.bitGenerator.nextDouble()
    );
  }

  /**
   * Draw samples from a Beta distribution `Beta(a, b)` (`numpy.random.Generator.beta`).
   *
   * @param a - Alpha shape parameter (`a > 0`).
   * @param b - Beta shape parameter (`b > 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples in `[0, 1]`.
   */
  beta(a: number, b: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('beta', 'a', a);
    assertFinite('beta', 'b', b);
    if (a <= 0 || b <= 0) throw new RangeError('beta: a and b must be positive');
    return this._sampleUnivariate('beta', size, () => sampleBeta(this.bitGenerator, a, b));
  }

  /**
   * Draw samples from a Chi-square distribution with `df` degrees of freedom
   * (`numpy.random.Generator.chisquare`, exact for both integer and non-integer `df > 0`).
   *
   * @param df - Degrees of freedom (`df > 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative samples.
   */
  chisquare(df: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('chisquare', 'df', df);
    if (df <= 0) throw new RangeError(`chisquare: df must be positive (got ${df})`);
    return this._sampleUnivariate('chisquare', size, () => sampleChisquare(this.bitGenerator, df));
  }

  /**
   * Draw samples from an exponential distribution with **scale** parameter `scale = 1 / rate`
   * (mean = `scale`, matching `numpy.random.Generator.exponential`; note `exponentialDist` uses rate).
   *
   * @param scale - Non-negative scale parameter `beta = 1 / lambda` (default `1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative samples.
   */
  exponential(scale = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('exponential', 'scale', scale);
    if (scale < 0) throw new RangeError(`exponential: scale must be non-negative (got ${scale})`);
    return this._sampleUnivariate('exponential', size, () =>
      scale === 0 ? 0 : scale * zigguratExponential(this.bitGenerator)
    );
  }

  /**
   * Draw samples from a standard exponential distribution `Exp(scale = 1)`
   * (`numpy.random.Generator.standard_exponential`).
   *
   * @param size - Optional output shape (`number | number[]`).
   * @param options - Optional `{ dtype, method: 'zig' | 'inv', out }`.
   * @returns Scalar or shaped non-negative samples.
   */
  standardExponential(
    size?: RandomSize,
    options?: StandardExponentialOptions
  ): number | FloatArrayOutput | NestedArray<number> {
    const method = options?.method ?? 'zig';
    if (method !== 'zig' && method !== 'inv') {
      throw new TypeError(`standardExponential: method must be 'zig' or 'inv'`);
    }
    const dtype: FloatDtype =
      options?.dtype ?? (options?.out instanceof Float32Array ? 'float32' : 'float64');
    if (dtype !== 'float64' && dtype !== 'float32') {
      throw new TypeError(`standardExponential: dtype must be 'float64' or 'float32'`);
    }
    const draw64 =
      method === 'inv'
        ? () => -Math.log(1 - this.bitGenerator.nextDouble())
        : () => zigguratExponential(this.bitGenerator);
    const draw32 = () => Math.fround(draw64());
    if (size === undefined) {
      if (options?.out !== undefined) {
        return fillTypedFloat(options.out.length, dtype, draw64, draw32, options.out);
      }
      return dtype === 'float32' ? draw32() : draw64();
    }
    if (typeof size === 'number') {
      const n = normalizeSize('standardExponential', size)[0];
      return fillTypedFloat(n, dtype, draw64, draw32, options?.out);
    }
    if (options?.out !== undefined) {
      throw new TypeError(
        'standardExponential: out buffer requires a 1-D numeric size or omitted size'
      );
    }
    return fillNestedArray(
      normalizeSize('standardExponential', size),
      dtype === 'float32' ? draw32 : draw64
    );
  }

  /**
   * Draw samples from a Gamma distribution with `shape` and **scale** parameters
   * (mean = `shape * scale`, matching `numpy.random.Generator.gamma`).
   *
   * @param shape - Non-negative shape parameter `k`.
   * @param scale - Non-negative scale parameter `theta` (default `1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative samples.
   */
  gamma(shape: number, scale = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('gamma', 'shape', shape);
    assertFinite('gamma', 'scale', scale);
    if (shape < 0) throw new RangeError(`gamma: shape must be non-negative (got ${shape})`);
    if (scale < 0) throw new RangeError(`gamma: scale must be non-negative (got ${scale})`);
    return this._sampleUnivariate('gamma', size, () =>
      shape === 0 || scale === 0 ? 0 : scale * standardGammaScalar(this.bitGenerator, shape)
    );
  }

  /**
   * Draw samples from a standard Gamma distribution `Gamma(shape, scale = 1)`
   * (`numpy.random.Generator.standard_gamma`).
   *
   * @param shape - Non-negative shape parameter `k`.
   * @param size - Optional output shape (`number | number[]`).
   * @param options - Optional `{ dtype, out }`.
   * @returns Scalar or shaped non-negative samples.
   */
  standardGamma(
    shape: number,
    size?: RandomSize,
    options?: RandomOptions
  ): number | FloatArrayOutput | NestedArray<number> {
    assertFinite('standardGamma', 'shape', shape);
    if (shape < 0) throw new RangeError(`standardGamma: shape must be non-negative (got ${shape})`);
    const dtype: FloatDtype =
      options?.dtype ?? (options?.out instanceof Float32Array ? 'float32' : 'float64');
    if (dtype !== 'float64' && dtype !== 'float32') {
      throw new TypeError(`standardGamma: dtype must be 'float64' or 'float32'`);
    }
    const draw64 = () => standardGammaScalar(this.bitGenerator, shape);
    const draw32 = () => Math.fround(standardGammaScalar(this.bitGenerator, shape));
    if (size === undefined) {
      if (options?.out !== undefined) {
        return fillTypedFloat(options.out.length, dtype, draw64, draw32, options.out);
      }
      return dtype === 'float32' ? draw32() : draw64();
    }
    if (typeof size === 'number') {
      const n = normalizeSize('standardGamma', size)[0];
      return fillTypedFloat(n, dtype, draw64, draw32, options?.out);
    }
    if (options?.out !== undefined) {
      throw new TypeError('standardGamma: out buffer requires a 1-D numeric size or omitted size');
    }
    return fillNestedArray(
      normalizeSize('standardGamma', size),
      dtype === 'float32' ? draw32 : draw64
    );
  }

  /**
   * Draw samples from a log-normal distribution (`numpy.random.Generator.lognormal`).
   *
   * @param mean - Mean of the underlying normal distribution (default `0`).
   * @param sigma - Non-negative standard deviation of the underlying normal (default `1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped positive samples.
   */
  lognormal(mean = 0, sigma = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('lognormal', 'mean', mean);
    assertFinite('lognormal', 'sigma', sigma);
    if (sigma < 0) throw new RangeError(`lognormal: sigma must be non-negative (got ${sigma})`);
    return this._sampleUnivariate('lognormal', size, () =>
      sampleLognormal(this.bitGenerator, mean, sigma)
    );
  }

  /**
   * Draw samples from a multivariate normal distribution `N(mean, cov)`
   * (`numpy.random.Generator.multivariate_normal`), supporting positive-semidefinite
   * covariance matrices via `'svd'`/`'eigh'` as well as `'cholesky'`.
   *
   * @param mean - Mean vector of length `d`.
   * @param cov - Symmetric `d × d` covariance matrix.
   * @param size - Optional batch shape (result has shape `[...size, d]`).
   * @param options - Optional `{ checkValid, tol, method }`.
   * @returns Length-`d` vector when `size` is omitted, or nested array of shape `[...size, d]`.
   */
  multivariateNormal(
    mean: readonly number[],
    cov: readonly (readonly number[])[],
    size?: RandomSize,
    options?: MultivariateNormalGenOptions
  ): number[] | NestedArray<number> {
    if (!Array.isArray(mean)) {
      throw new TypeError('multivariateNormal: mean must be an array of finite numbers');
    }
    if (!Array.isArray(cov)) {
      throw new TypeError('multivariateNormal: cov must be a 2-D array');
    }
    for (let i = 0; i < mean.length; i++) {
      assertFinite('multivariateNormal', `mean[${i}]`, mean[i]);
    }
    if (cov.length !== mean.length) {
      throw new RangeError(
        `multivariateNormal: cov dimensions (${cov.length}) must match mean length (${mean.length})`
      );
    }
    const factor = computeMvnFactor(cov, options);
    return this._sampleVectorDist('multivariateNormal', size, () =>
      drawMvnFromFactor(this.bitGenerator, mean, factor)
    );
  }

  /**
   * Draw samples from a Student's t distribution with `df` degrees of freedom
   * (`numpy.random.Generator.standard_t`).
   *
   * @param df - Degrees of freedom (`df > 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples.
   */
  standardT(df: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('standardT', 'df', df);
    if (df <= 0) throw new RangeError(`standardT: df must be positive (got ${df})`);
    return this._sampleUnivariate('standardT', size, () => sampleStandardT(this.bitGenerator, df));
  }

  /**
   * Draw samples on the simplex from a Dirichlet distribution `Dirichlet(alpha)`
   * (`numpy.random.Generator.dirichlet`).
   *
   * @param alpha - Concentration parameters (non-empty array of positive finite numbers).
   * @param size - Optional batch shape (result has shape `[...size, alpha.length]`).
   * @returns Length-`k` simplex vector or nested array of shape `[...size, k]`.
   */
  dirichlet(alpha: readonly number[], size?: RandomSize): number[] | NestedArray<number> {
    if (!Array.isArray(alpha) || alpha.length === 0) {
      throw new RangeError('dirichlet: alpha must be a non-empty array of positive numbers');
    }
    for (let i = 0; i < alpha.length; i++) {
      assertFinite('dirichlet', `alpha[${i}]`, alpha[i]);
      if (alpha[i] <= 0) {
        throw new RangeError(`dirichlet: alpha[${i}] must be positive (got ${alpha[i]})`);
      }
    }
    return this._sampleVectorDist('dirichlet', size, () =>
      sampleDirichlet(this.bitGenerator, alpha)
    );
  }

  /**
   * Draw samples from an F distribution (`numpy.random.Generator.f`).
   *
   * @param dfnum - Numerator degrees of freedom (`dfnum > 0`).
   * @param dfden - Denominator degrees of freedom (`dfden > 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative samples.
   */
  f(dfnum: number, dfden: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('f', 'dfnum', dfnum);
    assertFinite('f', 'dfden', dfden);
    if (dfnum <= 0 || dfden <= 0) {
      throw new RangeError('f: dfnum and dfden must be positive');
    }
    return this._sampleUnivariate('f', size, () => sampleF(this.bitGenerator, dfnum, dfden));
  }

  /**
   * Draw samples from a Gumbel (right-skewed extreme value type I) distribution
   * (`numpy.random.Generator.gumbel`).
   *
   * @param loc - Mode location parameter (default `0`).
   * @param scale - Non-negative scale parameter (default `1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples.
   */
  gumbel(loc = 0, scale = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('gumbel', 'loc', loc);
    assertFinite('gumbel', 'scale', scale);
    if (scale < 0) throw new RangeError(`gumbel: scale must be non-negative (got ${scale})`);
    return this._sampleUnivariate('gumbel', size, () =>
      sampleGumbel(this.bitGenerator, loc, scale)
    );
  }

  /**
   * Draw samples from a Laplace (double exponential) distribution
   * (`numpy.random.Generator.laplace`).
   *
   * @param loc - Position of peak (default `0`).
   * @param scale - Non-negative exponential decay scale (default `1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples.
   */
  laplace(loc = 0, scale = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('laplace', 'loc', loc);
    assertFinite('laplace', 'scale', scale);
    if (scale < 0) throw new RangeError(`laplace: scale must be non-negative (got ${scale})`);
    return this._sampleUnivariate('laplace', size, () =>
      sampleLaplace(this.bitGenerator, loc, scale)
    );
  }

  /**
   * Draw samples from a logistic distribution (`numpy.random.Generator.logistic`).
   *
   * @param loc - Mean location parameter (default `0`).
   * @param scale - Non-negative scale parameter (default `1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples.
   */
  logistic(loc = 0, scale = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('logistic', 'loc', loc);
    assertFinite('logistic', 'scale', scale);
    if (scale < 0) throw new RangeError(`logistic: scale must be non-negative (got ${scale})`);
    return this._sampleUnivariate('logistic', size, () =>
      sampleLogistic(this.bitGenerator, loc, scale)
    );
  }

  /**
   * Draw samples from a noncentral chi-square distribution
   * (`numpy.random.Generator.noncentral_chisquare`).
   *
   * @param df - Degrees of freedom (`df > 0`).
   * @param nonc - Non-centrality parameter (`nonc >= 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative samples.
   */
  noncentralChisquare(
    df: number,
    nonc: number,
    size?: RandomSize
  ): number | Float64Array | NestedArray<number> {
    assertFinite('noncentralChisquare', 'df', df);
    assertFinite('noncentralChisquare', 'nonc', nonc);
    if (df <= 0) throw new RangeError(`noncentralChisquare: df must be positive (got ${df})`);
    if (nonc < 0) {
      throw new RangeError(`noncentralChisquare: nonc must be non-negative (got ${nonc})`);
    }
    return this._sampleUnivariate('noncentralChisquare', size, () =>
      sampleNoncentralChisquare(this.bitGenerator, df, nonc)
    );
  }

  /**
   * Draw samples from a noncentral F distribution (`numpy.random.Generator.noncentral_f`).
   *
   * @param dfnum - Numerator degrees of freedom (`dfnum > 0`).
   * @param dfden - Denominator degrees of freedom (`dfden > 0`).
   * @param nonc - Non-centrality parameter (`nonc >= 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative samples.
   */
  noncentralF(
    dfnum: number,
    dfden: number,
    nonc: number,
    size?: RandomSize
  ): number | Float64Array | NestedArray<number> {
    assertFinite('noncentralF', 'dfnum', dfnum);
    assertFinite('noncentralF', 'dfden', dfden);
    assertFinite('noncentralF', 'nonc', nonc);
    if (dfnum <= 0 || dfden <= 0) {
      throw new RangeError('noncentralF: dfnum and dfden must be positive');
    }
    if (nonc < 0) throw new RangeError(`noncentralF: nonc must be non-negative (got ${nonc})`);
    return this._sampleUnivariate('noncentralF', size, () =>
      sampleNoncentralF(this.bitGenerator, dfnum, dfden, nonc)
    );
  }

  /**
   * Draw samples from a Pareto Type II (Lomax) distribution with shape `a > 0`
   * (`numpy.random.Generator.pareto`, support `[0, Inf)`, shifted by `-1` relative to
   * MathTS's Pareto Type I `paretoDist(a, 1)`).
   *
   * @param a - Shape parameter (`a > 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative samples.
   */
  pareto(a: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('pareto', 'a', a);
    if (a <= 0) throw new RangeError(`pareto: a must be positive (got ${a})`);
    return this._sampleUnivariate('pareto', size, () => samplePareto(this.bitGenerator, a));
  }

  /**
   * Draw samples on `[0, 1]` from a power distribution with positive exponent `a`
   * (`numpy.random.Generator.power`, density `a * x^(a - 1)`).
   *
   * @param a - Shape parameter (`a > 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples in `[0, 1]`.
   */
  power(a: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('power', 'a', a);
    if (a <= 0) throw new RangeError(`power: a must be positive (got ${a})`);
    return this._sampleUnivariate('power', size, () => samplePower(this.bitGenerator, a));
  }

  /**
   * Draw samples from a Rayleigh distribution (`numpy.random.Generator.rayleigh`).
   *
   * @param scale - Non-negative scale parameter (default `1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative samples.
   */
  rayleigh(scale = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('rayleigh', 'scale', scale);
    if (scale < 0) throw new RangeError(`rayleigh: scale must be non-negative (got ${scale})`);
    return this._sampleUnivariate('rayleigh', size, () => sampleRayleigh(this.bitGenerator, scale));
  }

  /**
   * Draw samples from a standard Cauchy distribution with mode 0 (`numpy.random.Generator.standard_cauchy`).
   *
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples.
   */
  standardCauchy(size?: RandomSize): number | Float64Array | NestedArray<number> {
    return this._sampleUnivariate('standardCauchy', size, () =>
      sampleStandardCauchy(this.bitGenerator)
    );
  }

  /**
   * Draw samples from a triangular distribution over `[left, right]` with mode `mode`
   * (`numpy.random.Generator.triangular`).
   *
   * @param left - Lower limit.
   * @param mode - Peak value (`left <= mode <= right`).
   * @param right - Upper limit (`right > left`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped samples in `[left, right]`.
   */
  triangular(
    left: number,
    mode: number,
    right: number,
    size?: RandomSize
  ): number | Float64Array | NestedArray<number> {
    assertFinite('triangular', 'left', left);
    assertFinite('triangular', 'mode', mode);
    assertFinite('triangular', 'right', right);
    if (!(left <= mode && mode <= right && left < right)) {
      throw new RangeError('triangular: require left <= mode <= right and left < right');
    }
    return this._sampleUnivariate('triangular', size, () =>
      sampleTriangular(this.bitGenerator, left, mode, right)
    );
  }

  /**
   * Draw samples from a von Mises circular distribution on `[-pi, pi]`
   * (`numpy.random.Generator.vonmises`).
   *
   * @param mu - Mode angle in radians.
   * @param kappa - Non-negative concentration parameter (`kappa >= 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped angles in `[-pi, pi]`.
   */
  vonmises(
    mu: number,
    kappa: number,
    size?: RandomSize
  ): number | Float64Array | NestedArray<number> {
    assertFinite('vonmises', 'mu', mu);
    assertFinite('vonmises', 'kappa', kappa);
    if (kappa < 0) throw new RangeError(`vonmises: kappa must be non-negative (got ${kappa})`);
    return this._sampleUnivariate('vonmises', size, () =>
      sampleVonmises(this.bitGenerator, mu, kappa)
    );
  }

  /**
   * Draw samples from a Wald (inverse Gaussian) distribution (`numpy.random.Generator.wald`).
   *
   * @param mean - Distribution mean (`mean > 0`).
   * @param scale - Shape/scale parameter (`scale > 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped positive samples.
   */
  wald(
    mean: number,
    scale: number,
    size?: RandomSize
  ): number | Float64Array | NestedArray<number> {
    assertFinite('wald', 'mean', mean);
    assertFinite('wald', 'scale', scale);
    if (mean <= 0 || scale <= 0) {
      throw new RangeError('wald: mean and scale must be positive');
    }
    return this._sampleUnivariate('wald', size, () => sampleWald(this.bitGenerator, mean, scale));
  }

  /**
   * Draw samples from a 1-parameter Weibull distribution (`numpy.random.Generator.weibull`).
   *
   * @param a - Non-negative shape parameter (`a >= 0`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative samples.
   */
  weibull(a: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('weibull', 'a', a);
    if (a < 0) throw new RangeError(`weibull: a must be non-negative (got ${a})`);
    return this._sampleUnivariate('weibull', size, () => sampleWeibull(this.bitGenerator, a));
  }

  // -------------------------------------------------------------------------
  // Discrete distribution samplers
  // -------------------------------------------------------------------------

  /**
   * Draw samples from a binomial distribution `Binomial(n, p)`
   * (`numpy.random.Generator.binomial`, O(1) expected time via BTPE for large `n`).
   *
   * @param n - Number of trials (non-negative integer).
   * @param p - Success probability in `[0, 1]`.
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped integer counts in `[0, n]`.
   */
  binomial(n: number, p: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertRngNonNegInt('binomial', 'n', n);
    assertFinite('binomial', 'p', p);
    if (p < 0 || p > 1) throw new RangeError(`binomial: p must be in [0, 1] (got ${p})`);
    return this._sampleUnivariate('binomial', size, () => sampleBinomial(this.bitGenerator, n, p));
  }

  /**
   * Draw samples from a Poisson distribution `Poisson(lam)`
   * (`numpy.random.Generator.poisson`, O(1) expected time via PTRS for `lam >= 10`).
   *
   * @param lam - Non-negative expected interval rate (default `1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative integer counts.
   */
  poisson(lam = 1, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('poisson', 'lam', lam);
    if (lam < 0) throw new RangeError(`poisson: lam must be non-negative (got ${lam})`);
    return this._sampleUnivariate('poisson', size, () => samplePoisson(this.bitGenerator, lam));
  }

  /**
   * Draw samples from a geometric distribution on `{1, 2, ...}` (`numpy.random.Generator.geometric`).
   *
   * @param p - Success probability per trial in `(0, 1]`.
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped positive integer trial counts.
   */
  geometric(p: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('geometric', 'p', p);
    if (p <= 0 || p > 1) throw new RangeError(`geometric: p must be in (0, 1] (got ${p})`);
    return this._sampleUnivariate('geometric', size, () => sampleGeometric(this.bitGenerator, p));
  }

  /**
   * Draw samples from a hypergeometric distribution using NumPy's `(ngood, nbad, nsample)`
   * parameter convention (`numpy.random.Generator.hypergeometric`).
   *
   * @param ngood - Number of good items in the urn (`>= 0`).
   * @param nbad - Number of bad items in the urn (`>= 0`).
   * @param nsample - Number of items sampled without replacement (`0 <= nsample <= ngood + nbad`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped integer counts of good items drawn.
   */
  hypergeometric(
    ngood: number,
    nbad: number,
    nsample: number,
    size?: RandomSize
  ): number | Float64Array | NestedArray<number> {
    assertRngNonNegInt('hypergeometric', 'ngood', ngood);
    assertRngNonNegInt('hypergeometric', 'nbad', nbad);
    assertRngNonNegInt('hypergeometric', 'nsample', nsample);
    if (ngood + nbad < 1) {
      throw new RangeError('hypergeometric: ngood + nbad must be at least 1');
    }
    if (nsample > ngood + nbad) {
      throw new RangeError('hypergeometric: nsample cannot exceed ngood + nbad');
    }
    return this._sampleUnivariate('hypergeometric', size, () =>
      sampleHypergeometric(this.bitGenerator, ngood, nbad, nsample)
    );
  }

  /**
   * Draw samples from a logarithmic series distribution on `{1, 2, ...}`
   * (`numpy.random.Generator.logseries`).
   *
   * @param p - Shape parameter strictly in `(0, 1)`.
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped positive integer samples.
   */
  logseries(p: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('logseries', 'p', p);
    if (p <= 0 || p >= 1) throw new RangeError(`logseries: p must be in (0, 1) (got ${p})`);
    return this._sampleUnivariate('logseries', size, () => sampleLogseries(this.bitGenerator, p));
  }

  /**
   * Draw samples from a multinomial distribution (`numpy.random.Generator.multinomial`).
   *
   * @param n - Number of experiments (non-negative integer).
   * @param pvals - Category probabilities (non-negative; sum of all but last must be <= 1).
   * @param size - Optional batch shape (result has shape `[...size, pvals.length]`).
   * @returns Length-`k` integer count vector or nested array of shape `[...size, k]`.
   */
  multinomial(
    n: number,
    pvals: readonly number[],
    size?: RandomSize
  ): number[] | NestedArray<number> {
    assertRngNonNegInt('multinomial', 'n', n);
    if (!Array.isArray(pvals) || pvals.length === 0) {
      throw new RangeError('multinomial: pvals must be a non-empty array of probabilities');
    }
    let sumInit = 0;
    for (let i = 0; i < pvals.length; i++) {
      const pi = pvals[i];
      assertFinite('multinomial', `pvals[${i}]`, pi);
      if (pi < 0 || pi > 1) {
        throw new RangeError(`multinomial: pvals[${i}] must be in [0, 1] (got ${pi})`);
      }
      if (i < pvals.length - 1) sumInit += pi;
    }
    if (sumInit > 1 + 1e-12) {
      throw new RangeError(`multinomial: sum(pvals[:-1]) > 1 (${sumInit})`);
    }
    return this._sampleVectorDist('multinomial', size, () =>
      sampleMultinomial(this.bitGenerator, n, pvals)
    );
  }

  /**
   * Draw samples from a multivariate hypergeometric distribution
   * (`numpy.random.Generator.multivariate_hypergeometric`).
   *
   * @param colors - Non-empty array of non-negative integer counts per color in the urn.
   * @param nsample - Number of items drawn without replacement (`0 <= nsample <= sum(colors)`).
   * @param size - Optional batch shape (result has shape `[...size, colors.length]`).
   * @param method - Sampling method: `'marginals'` (default) or `'count'`.
   * @returns Length-`k` count vector or nested array of shape `[...size, k]`.
   */
  multivariateHypergeometric(
    colors: readonly number[],
    nsample: number,
    size?: RandomSize,
    method: MultivariateHypergeometricMethod = 'marginals'
  ): number[] | NestedArray<number> {
    if (!Array.isArray(colors) || colors.length === 0) {
      throw new RangeError('multivariateHypergeometric: colors must be a non-empty integer array');
    }
    if (method !== 'marginals' && method !== 'count') {
      throw new TypeError(`multivariateHypergeometric: method must be 'marginals' or 'count'`);
    }
    let total = 0;
    for (let i = 0; i < colors.length; i++) {
      assertRngNonNegInt('multivariateHypergeometric', `colors[${i}]`, colors[i]);
      total += colors[i];
    }
    assertRngNonNegInt('multivariateHypergeometric', 'nsample', nsample);
    if (nsample > total) {
      throw new RangeError(
        `multivariateHypergeometric: nsample (${nsample}) exceeds total colors (${total})`
      );
    }
    return this._sampleVectorDist('multivariateHypergeometric', size, () =>
      sampleMultivariateHypergeometric(this.bitGenerator, colors, nsample, total, method)
    );
  }

  /**
   * Draw samples from a negative binomial distribution (`numpy.random.Generator.negative_binomial`),
   * returning the number of failures before `n` successes (supports arbitrary real `n > 0`).
   *
   * @param n - Number of successes (positive real number `n > 0`).
   * @param p - Success probability in `(0, 1]`.
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped non-negative integer failure counts.
   */
  negativeBinomial(
    n: number,
    p: number,
    size?: RandomSize
  ): number | Float64Array | NestedArray<number> {
    assertFinite('negativeBinomial', 'n', n);
    assertFinite('negativeBinomial', 'p', p);
    if (n <= 0) throw new RangeError(`negativeBinomial: n must be positive (got ${n})`);
    if (p <= 0 || p > 1) {
      throw new RangeError(`negativeBinomial: p must be in (0, 1] (got ${p})`);
    }
    return this._sampleUnivariate('negativeBinomial', size, () =>
      sampleNegativeBinomial(this.bitGenerator, n, p)
    );
  }

  /**
   * Draw samples from a Zipf (zeta) distribution on `{1, 2, ...}` (`numpy.random.Generator.zipf`).
   *
   * @param a - Distribution exponent (`a > 1`).
   * @param size - Optional output shape (`number | number[]`).
   * @returns Scalar or shaped positive integer samples.
   */
  zipf(a: number, size?: RandomSize): number | Float64Array | NestedArray<number> {
    assertFinite('zipf', 'a', a);
    if (a <= 1) throw new RangeError(`zipf: a must be > 1 (got ${a})`);
    return this._sampleUnivariate('zipf', size, () => sampleZipf(this.bitGenerator, a));
  }
}

/**
 * Construct a new {@link Generator} with the default {@link BitGenerator} ({@link PCG64}),
 * matching `numpy.random.default_rng(seed)` (NumPy 2.5.5, bit-exact).
 *
 * - If `seed` is already a {@link Generator}, returns it directly.
 * - If `seed` is a {@link BitGenerator}, wraps it in a new {@link Generator}.
 * - Otherwise seeds a new {@link PCG64} via {@link SeedSequence} and wraps it in a {@link Generator}.
 *
 * @param seed - Optional integer, bigint, array, `Uint32Array`, `SeedSequence`, `BitGenerator`, `Generator`, or `null`.
 * @returns A {@link Generator} instance.
 *
 * @example
 * ```ts
 * const rng = defaultRng(0);
 * rng.random(3); // Float64Array [0.6369616873214543, 0.2697867137638703, 0.04097352393619469]
 * ```
 */
export function defaultRng(seed?: DefaultRngInput): Generator {
  if (seed instanceof Generator) {
    return seed;
  }
  if (seed instanceof BitGenerator) {
    return new Generator(seed);
  }
  return new Generator(new PCG64(seed));
}
