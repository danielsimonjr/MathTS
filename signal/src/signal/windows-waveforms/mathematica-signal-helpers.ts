/**
 * Mathematica-parity signal, detection, missing-value, padding, binary decoding,
 * pitch estimation, catalog search, and transfer-function transformation helpers:
 * `binaryReadList`, `contourDetect`, `crossingDetect`, `deleteAnomalies`,
 * `deleteMissing`, `findAnomalies`, `findFaces`, `maxDetect`, `minDetect`,
 * `missing`, `padding`, `pitchRecognize`, `resourceSearch`,
 * `synthesizeMissingValues`, `transferFunctionTransform`.
 *
 * All implementations are pure, deterministic, and 100% browser-safe.
 *
 * @packageDocumentation
 */

import { assertAllocSize, numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertLoopOrder } from '../../shared/limits.js';

type RealSeq = readonly number[] | Float64Array;

function assertFinite(fn: string, name: string, value: number): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite, got ${value}`);
  }
}

function validate2DMatrix(
  fn: string,
  data: readonly (readonly number[])[]
): {
  rows: number;
  cols: number;
} {
  if (!Array.isArray(data)) {
    throw new TypeError(`${fn}: expected a 2-D numeric array`);
  }
  const rows = data.length;
  if (rows === 0) return { rows: 0, cols: 0 };
  if (!Array.isArray(data[0])) {
    throw new TypeError(`${fn}: expected a 2-D numeric array`);
  }
  const cols = data[0].length;
  for (let r = 0; r < rows; r++) {
    if (!Array.isArray(data[r]) || data[r].length !== cols) {
      throw new RangeError(`${fn}: 2-D input must be rectangular`);
    }
    for (let c = 0; c < cols; c++) {
      if (typeof data[r][c] !== 'number') {
        throw new TypeError(`${fn}: all entries must be numbers`);
      }
    }
  }
  return { rows, cols };
}

// =============================================================================
// BinaryReadList (Row 35)
// =============================================================================

/** Binary element type specifier matching Mathematica `BinaryReadList`. */
export type BinaryDataType =
  | 'Byte'
  | 'UnsignedInteger8'
  | 'Integer8'
  | 'Integer16'
  | 'UnsignedInteger16'
  | 'Integer32'
  | 'UnsignedInteger32'
  | 'Real32'
  | 'Real64'
  | 'Character8';

/** Options for {@link binaryReadList}. */
export interface BinaryReadOptions {
  /** Byte order: `'little'` / `-1` (default) or `'big'` / `1`. */
  byteOrdering?: 'little' | 'big' | -1 | 1;
  /** Maximum number of records to decode (non-negative integer; defaults to all complete records). */
  count?: number;
}

/**
 * Decode binary bytes into typed numbers or characters, matching Mathematica
 * `BinaryReadList[bytes, type, count]`.
 *
 * Operates purely in memory on `Uint8Array`, `ArrayBuffer`, or byte-valued arrays
 * (100% browser-safe, zero filesystem access).
 *
 * @param bytes - Binary source (`Uint8Array`, `ArrayBuffer`, or array of byte values `0..255`)
 * @param type - Binary record type (default `'Byte'`)
 * @param opts - Optional `{ byteOrdering?, count? }`
 * @returns Array of decoded numbers (or single-character strings when `type === 'Character8'`)
 */
export function binaryReadList(
  bytes: Uint8Array | ArrayBuffer | readonly number[],
  type: 'Character8',
  opts?: BinaryReadOptions
): string[];
export function binaryReadList(
  bytes: Uint8Array | ArrayBuffer | readonly number[],
  type?: Exclude<BinaryDataType, 'Character8'>,
  opts?: BinaryReadOptions
): number[];
export function binaryReadList(
  bytes: Uint8Array | ArrayBuffer | readonly number[],
  type: BinaryDataType = 'Byte',
  opts?: BinaryReadOptions
): number[] | string[] {
  let u8: Uint8Array;
  if (bytes instanceof Uint8Array) {
    u8 = bytes;
  } else if (bytes instanceof ArrayBuffer) {
    u8 = new Uint8Array(bytes);
  } else if (Array.isArray(bytes)) {
    u8 = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if (typeof b !== 'number' || !Number.isInteger(b) || b < 0 || b > 255) {
        throw new RangeError(`binaryReadList: byte at index ${i} must be an integer in [0, 255]`);
      }
      u8[i] = b;
    }
  } else {
    throw new TypeError('binaryReadList: bytes must be Uint8Array, ArrayBuffer, or byte array');
  }

  const orderRaw = opts?.byteOrdering ?? 'little';
  if (orderRaw !== 'little' && orderRaw !== 'big' && orderRaw !== -1 && orderRaw !== 1) {
    throw new RangeError(`binaryReadList: invalid byteOrdering '${String(orderRaw)}'`);
  }
  const littleEndian = orderRaw === 'little' || orderRaw === -1;

  let stride: number;
  switch (type) {
    case 'Byte':
    case 'UnsignedInteger8':
    case 'Integer8':
    case 'Character8':
      stride = 1;
      break;
    case 'Integer16':
    case 'UnsignedInteger16':
      stride = 2;
      break;
    case 'Integer32':
    case 'UnsignedInteger32':
    case 'Real32':
      stride = 4;
      break;
    case 'Real64':
      stride = 8;
      break;
    default:
      throw new RangeError(`binaryReadList: unsupported binary type '${String(type)}'`);
  }

  const maxRecords = Math.floor(u8.byteLength / stride);
  let count = maxRecords;
  if (opts?.count !== undefined) {
    if (typeof opts.count !== 'number' || !Number.isInteger(opts.count) || opts.count < 0) {
      throw new RangeError(`binaryReadList: count must be a non-negative integer`);
    }
    count = Math.min(maxRecords, opts.count);
  }

  const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  if (type === 'Character8') {
    const chars = new Array<string>(count);
    for (let i = 0; i < count; i++) chars[i] = String.fromCharCode(view.getUint8(i));
    return chars;
  }

  const out = new Array<number>(count);
  for (let i = 0; i < count; i++) {
    const off = i * stride;
    switch (type) {
      case 'Byte':
      case 'UnsignedInteger8':
        out[i] = view.getUint8(off);
        break;
      case 'Integer8':
        out[i] = view.getInt8(off);
        break;
      case 'Integer16':
        out[i] = view.getInt16(off, littleEndian);
        break;
      case 'UnsignedInteger16':
        out[i] = view.getUint16(off, littleEndian);
        break;
      case 'Integer32':
        out[i] = view.getInt32(off, littleEndian);
        break;
      case 'UnsignedInteger32':
        out[i] = view.getUint32(off, littleEndian);
        break;
      case 'Real32':
        out[i] = view.getFloat32(off, littleEndian);
        break;
      case 'Real64':
        out[i] = view.getFloat64(off, littleEndian);
        break;
    }
  }
  return out;
}

// =============================================================================
// CrossingDetect (Row 44) & ContourDetect (Row 42)
// =============================================================================

/** Options for {@link crossingDetect} and {@link contourDetect}. */
export interface CrossingDetectOptions {
  /** For 2-D inputs, also inspect diagonal (8-connected) neighbors (default `false`, 4-connected). */
  cornerNeighbors?: boolean;
}

function detectCrossings2D(
  data: readonly (readonly number[])[],
  delta: number,
  cornerNeighbors: boolean,
  fn: string
): number[][] {
  const { rows, cols } = validate2DMatrix(fn, data);
  if (rows === 0 || cols === 0) return Array.from({ length: rows }, () => []);
  const dirs: readonly (readonly [number, number])[] = cornerNeighbors
    ? [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ]
    : [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];

  const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = data[r][c];
      if (Number.isNaN(v)) continue;
      let crossed = false;
      if (v === 0) {
        let hasPos = false;
        let hasNeg = false;
        let maxPos = 0;
        let minNeg = 0;
        for (const [dr, dc] of dirs) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
          const nb = data[rr][cc];
          if (nb > 0) {
            hasPos = true;
            if (nb > maxPos) maxPos = nb;
          } else if (nb < 0) {
            hasNeg = true;
            if (nb < minNeg) minNeg = nb;
          }
        }
        if (hasPos && hasNeg && maxPos - minNeg >= delta) crossed = true;
      } else {
        for (const [dr, dc] of dirs) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
          const nb = data[rr][cc];
          if (v * nb < 0 && Math.abs(v - nb) >= delta) {
            // Mark the side closer to zero (or non-negative side on tie) for thin 1-pixel contours
            if (Math.abs(v) < Math.abs(nb) || (Math.abs(v) === Math.abs(nb) && v > 0)) {
              crossed = true;
              break;
            }
          }
        }
      }
      out[r][c] = crossed ? 1 : 0;
    }
  }
  return out;
}

/**
 * Detect zero crossings in a 1-D signal or 2-D array, matching Mathematica
 * `CrossingDetect[data, delta]`.
 *
 * Returns a binary `0 | 1` array of the same shape marking samples where the signal
 * changes sign across zero with jump magnitude `>= delta`.
 *
 * @param data - 1-D real vector or 2-D rectangular matrix
 * @param delta - Minimum jump threshold (`>= 0`, default `0`)
 * @param opts - Optional `{ cornerNeighbors?: boolean }` for 2-D inputs
 * @returns Binary `0 | 1` mask matching input shape
 */
export function crossingDetect(
  data: RealSeq,
  delta?: number,
  opts?: CrossingDetectOptions
): number[];
export function crossingDetect(
  data: readonly (readonly number[])[],
  delta?: number,
  opts?: CrossingDetectOptions
): number[][];
export function crossingDetect(
  data: RealSeq | readonly (readonly number[])[],
  delta: number = 0,
  opts?: CrossingDetectOptions
): number[] | number[][] {
  assertFinite('crossingDetect', 'delta', delta);
  if (delta < 0) throw new RangeError(`crossingDetect: delta must be >= 0, got ${delta}`);

  if (Array.isArray(data) && data.length > 0 && Array.isArray(data[0])) {
    return detectCrossings2D(
      data as readonly (readonly number[])[],
      delta,
      opts?.cornerNeighbors ?? false,
      'crossingDetect'
    );
  }

  const x = numberVector('crossingDetect', data as RealSeq);
  const n = x.length;
  const out = new Array<number>(n).fill(0);
  if (n < 2) return out;

  for (let i = 0; i < n; i++) {
    const v = x[i];
    if (Number.isNaN(v)) continue;
    if (v === 0) {
      // Exact zero flanked by opposite signs
      let prev = i - 1;
      while (prev >= 0 && x[prev] === 0) prev--;
      let next = i + 1;
      while (next < n && x[next] === 0) next++;
      if (prev >= 0 && next < n && x[prev] * x[next] < 0 && Math.abs(x[next] - x[prev]) >= delta) {
        if (i === prev + 1) out[i] = 1;
      }
    } else if (i > 0 && x[i - 1] !== 0 && v * x[i - 1] < 0 && Math.abs(v - x[i - 1]) >= delta) {
      out[i] = 1;
    }
  }
  return out;
}

/**
 * Detect zero-crossing contours in a 2-D array, matching Mathematica
 * `ContourDetect[array, delta]`.
 *
 * @param data - 2-D rectangular numeric matrix
 * @param delta - Minimum crossing jump threshold (`>= 0`, default `0`)
 * @param opts - Optional `{ cornerNeighbors?: boolean }` (default `false`)
 * @returns Binary `0 | 1` contour matrix matching `data` shape
 */
export function contourDetect(
  data: readonly (readonly number[])[],
  delta: number = 0,
  opts?: CrossingDetectOptions
): number[][] {
  assertFinite('contourDetect', 'delta', delta);
  if (delta < 0) throw new RangeError(`contourDetect: delta must be >= 0, got ${delta}`);
  return detectCrossings2D(data, delta, opts?.cornerNeighbors ?? false, 'contourDetect');
}

// =============================================================================
// FindAnomalies (Row 49) & DeleteAnomalies (Row 45)
// =============================================================================

/** Detection method for {@link findAnomalies} and {@link deleteAnomalies}. */
export type AnomalyMethod = 'mad' | 'zscore' | 'iqr';

/** Options for {@link findAnomalies} and {@link deleteAnomalies}. */
export interface AnomalyOptions {
  /** Detection method: `'mad'` (modified Z-score, default), `'zscore'`, or `'iqr'`. */
  method?: AnomalyMethod;
  /** Cutoff threshold (default `3.5` for `'mad'`, `3.0` for `'zscore'`, `1.5` for `'iqr'`). */
  threshold?: number;
  /** Tail probability `p ∈ (0, 1)` (Mathematica `AcceptanceThreshold`), overriding `threshold` for Gaussian methods. */
  acceptanceThreshold?: number;
}

/** Result of {@link findAnomalies}. */
export interface AnomalyResult {
  /** Anomalous sample values in order of appearance. */
  values: number[];
  /** Zero-based indices of anomalous samples. */
  indices: number[];
  /** Non-negative anomaly score per input element. */
  scores: number[];
  /** Applied cutoff threshold. */
  threshold: number;
}

function sortedQuantile(sorted: readonly number[], p: number): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1) return sorted[0];
  const idx = p * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

/** Acklam rational approximation to the inverse standard normal CDF `Phi^(-1)(p)`. */
function normalInvCdf(p: number): number {
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

/**
 * Detect anomalous samples in a 1-D dataset, matching Mathematica `FindAnomalies[data]`.
 *
 * Supports robust modified Z-score (`'mad'`, default), standard Z-score (`'zscore'`),
 * and Tukey fence (`'iqr'`), plus `acceptanceThreshold` tail probability.
 *
 * @param data - Input 1-D real sequence
 * @param opts - Optional {@link AnomalyOptions}
 * @returns `{ values, indices, scores, threshold }`
 */
export function findAnomalies(data: RealSeq, opts?: AnomalyOptions): AnomalyResult {
  const x = numberVector('findAnomalies', data);
  const method: AnomalyMethod = opts?.method ?? 'mad';
  if (method !== 'mad' && method !== 'zscore' && method !== 'iqr') {
    throw new RangeError(`findAnomalies: method must be 'mad', 'zscore', or 'iqr'`);
  }

  let threshold = opts?.threshold ?? (method === 'mad' ? 3.5 : method === 'zscore' ? 3.0 : 1.5);
  if (opts?.acceptanceThreshold !== undefined) {
    const p = opts.acceptanceThreshold;
    assertFinite('findAnomalies', 'acceptanceThreshold', p);
    if (!(p > 0 && p < 1)) {
      throw new RangeError(`findAnomalies: acceptanceThreshold must be in (0, 1), got ${p}`);
    }
    threshold = normalInvCdf(1 - p / 2);
  }
  assertFinite('findAnomalies', 'threshold', threshold);
  if (threshold < 0)
    throw new RangeError(`findAnomalies: threshold must be >= 0, got ${threshold}`);

  const n = x.length;
  if (n === 0) return { values: [], indices: [], scores: [], threshold };

  const finite = x.filter((v) => Number.isFinite(v));
  const scores = new Array<number>(n).fill(0);
  if (finite.length < 2) {
    return { values: [], indices: [], scores, threshold };
  }

  if (method === 'zscore') {
    const mean = finite.reduce((a, b) => a + b, 0) / finite.length;
    const varSum = finite.reduce((a, b) => a + (b - mean) * (b - mean), 0);
    const sd = Math.sqrt(varSum / (finite.length - 1));
    for (let i = 0; i < n; i++) {
      scores[i] = sd > 0 ? Math.abs(x[i] - mean) / sd : 0;
    }
  } else if (method === 'iqr') {
    const sorted = finite.slice().sort((a, b) => a - b);
    const q1 = sortedQuantile(sorted, 0.25);
    const q3 = sortedQuantile(sorted, 0.75);
    const iqr = q3 - q1;
    for (let i = 0; i < n; i++) {
      if (iqr > 0) {
        if (x[i] < q1) scores[i] = (q1 - x[i]) / iqr;
        else if (x[i] > q3) scores[i] = (x[i] - q3) / iqr;
        else scores[i] = 0;
      } else {
        scores[i] = x[i] === q1 ? 0 : Infinity;
      }
    }
  } else {
    // Robust modified Z-score (Iglewicz & Hoaglin 1993): 0.67448975 * |x - med| / MAD
    const sorted = finite.slice().sort((a, b) => a - b);
    const med = sortedQuantile(sorted, 0.5);
    const absDevs = sorted.map((v) => Math.abs(v - med)).sort((a, b) => a - b);
    const mad = sortedQuantile(absDevs, 0.5);
    const scale = mad > 0 ? mad / 0.6744897501960817 : 0;
    for (let i = 0; i < n; i++) {
      if (scale > 0) {
        scores[i] = Math.abs(x[i] - med) / scale;
      } else {
        // Zero MAD fallback: check mean absolute deviation
        const meanAD = absDevs.reduce((a, b) => a + b, 0) / absDevs.length;
        scores[i] = meanAD > 0 ? Math.abs(x[i] - med) / (1.253314 * meanAD) : 0;
      }
    }
  }

  const values: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(x[i]) || scores[i] > threshold) {
      values.push(x[i]);
      indices.push(i);
    }
  }
  return { values, indices, scores, threshold };
}

/**
 * Remove anomalous samples from a 1-D dataset, matching Mathematica `DeleteAnomalies[data]`.
 *
 * @param data - Input 1-D real sequence
 * @param opts - Optional {@link AnomalyOptions}
 * @returns Filtered array with detected anomalies removed
 */
export function deleteAnomalies(data: RealSeq, opts?: AnomalyOptions): number[] {
  const x = numberVector('deleteAnomalies', data);
  const { indices } = findAnomalies(x, opts);
  const bad = new Set(indices);
  return x.filter((_, i) => !bad.has(i));
}

// =============================================================================
// Missing (Row 65), DeleteMissing (Row 46), SynthesizeMissingValues (Row 79)
// =============================================================================

/** Sentinel object representing a missing data entry, matching Mathematica `Missing[reason]`. */
export interface MissingValue {
  /** Discriminator tag (`'Missing'`). */
  readonly _type: 'Missing';
  /** Reason string (e.g. `'NotAvailable'`, `'Unknown'`, `'NotApplicable'`). */
  readonly reason: string;
  /** Optional supplementary tag or metadata. */
  readonly tag?: unknown;
}

/**
 * Create a typed missing-value sentinel, matching Mathematica `Missing[reason, tag]`.
 *
 * @param reason - Missingness reason (default `'NotAvailable'`)
 * @param tag - Optional metadata tag
 * @returns Frozen {@link MissingValue} sentinel
 */
export function missing(reason: string = 'NotAvailable', tag?: unknown): MissingValue {
  if (typeof reason !== 'string') {
    throw new TypeError(`missing: reason must be a string, got ${typeof reason}`);
  }
  const obj: MissingValue =
    tag === undefined ? { _type: 'Missing', reason } : { _type: 'Missing', reason, tag };
  return Object.freeze(obj);
}

function isMissingEntry(v: unknown, treatNaNAsMissing: boolean): boolean {
  if (v === null || v === undefined) return true;
  if (treatNaNAsMissing && typeof v === 'number' && Number.isNaN(v)) return true;
  if (typeof v === 'object' && v !== null && '_type' in v) {
    return (v as { _type: unknown })._type === 'Missing';
  }
  return false;
}

/** Options for {@link deleteMissing}. */
export interface DeleteMissingOptions {
  /** Treat `NaN` numbers as missing entries (default `true`). */
  treatNaNAsMissing?: boolean;
  /** Maximum nesting depth to clean (`1` for flat list, `Infinity` for recursive; default `1`). */
  level?: number;
}

/**
 * Remove missing entries (`Missing`, `null`, `undefined`, and by default `NaN`) from an array,
 * matching Mathematica `DeleteMissing[list]`.
 *
 * @param data - Input array (1-D or nested)
 * @param opts - Optional `{ treatNaNAsMissing?, level? }`
 * @returns Array with missing entries dropped
 */
export function deleteMissing<T>(
  data: readonly (T | MissingValue | null | undefined)[],
  opts?: DeleteMissingOptions
): T[] {
  if (!Array.isArray(data)) {
    throw new TypeError('deleteMissing: data must be an array');
  }
  const treatNaN = opts?.treatNaNAsMissing ?? true;
  const level = opts?.level ?? 1;
  if (
    typeof level !== 'number' ||
    (level !== Infinity && (!Number.isInteger(level) || level < 1))
  ) {
    throw new RangeError(`deleteMissing: level must be a positive integer or Infinity`);
  }

  const walk = (arr: readonly unknown[], depth: number): unknown[] => {
    const out: unknown[] = [];
    for (let i = 0; i < arr.length; i++) {
      const item = arr[i];
      if (isMissingEntry(item, treatNaN)) continue;
      if (depth < level && Array.isArray(item)) {
        out.push(walk(item, depth + 1));
      } else {
        out.push(item);
      }
    }
    return out;
  };

  return walk(data, 1) as T[];
}

/** Imputation method for {@link synthesizeMissingValues}. */
export type ImputeMethod = 'linear' | 'nearest' | 'mean' | 'median' | 'spline';

/** Options for {@link synthesizeMissingValues}. */
export interface SynthesizeMissingOptions {
  /** Imputation method (default `'linear'`). */
  method?: ImputeMethod;
}

/** Natural cubic spline evaluation through sorted `(xs, ys)` knots. */
function buildNaturalCubicSpline(
  xs: readonly number[],
  ys: readonly number[]
): (x: number) => number {
  const m = xs.length;
  if (m === 1) return () => ys[0];
  if (m === 2) {
    const slope = (ys[1] - ys[0]) / (xs[1] - xs[0]);
    return (x) => ys[0] + slope * (x - xs[0]);
  }
  const h = new Float64Array(m - 1);
  for (let i = 0; i < m - 1; i++) h[i] = xs[i + 1] - xs[i];

  // Solve tridiagonal system for second derivatives c[0..m-1] with c[0] = c[m-1] = 0.
  const nInt = m - 2;
  const dl = new Float64Array(nInt);
  const dm = new Float64Array(nInt);
  const du = new Float64Array(nInt);
  const rhs = new Float64Array(nInt);
  for (let i = 0; i < nInt; i++) {
    dl[i] = h[i];
    dm[i] = 2 * (h[i] + h[i + 1]);
    du[i] = h[i + 1];
    rhs[i] = 3 * ((ys[i + 2] - ys[i + 1]) / h[i + 1] - (ys[i + 1] - ys[i]) / h[i]);
  }
  // Thomas algorithm
  for (let i = 1; i < nInt; i++) {
    const w = dl[i] / dm[i - 1];
    dm[i] -= w * du[i - 1];
    rhs[i] -= w * rhs[i - 1];
  }
  const c = new Float64Array(m);
  c[m - 2] = rhs[nInt - 1] / dm[nInt - 1];
  for (let i = nInt - 2; i >= 0; i--) {
    c[i + 1] = (rhs[i] - du[i] * c[i + 2]) / dm[i];
  }
  const b = new Float64Array(m - 1);
  const d = new Float64Array(m - 1);
  for (let i = 0; i < m - 1; i++) {
    b[i] = (ys[i + 1] - ys[i]) / h[i] - (h[i] * (2 * c[i] + c[i + 1])) / 3;
    d[i] = (c[i + 1] - c[i]) / (3 * h[i]);
  }

  return (x: number): number => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[m - 1]) return ys[m - 1];
    let lo = 0;
    let hi = m - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (xs[mid] <= x) lo = mid;
      else hi = mid - 1;
    }
    const dx = x - xs[lo];
    return ys[lo] + b[lo] * dx + c[lo] * dx * dx + d[lo] * dx * dx * dx;
  };
}

/**
 * Impute missing entries (`Missing`, `null`, `undefined`, `NaN`) in a 1-D numerical
 * sequence, matching Mathematica `SynthesizeMissingValues[data]`.
 *
 * @param data - Array containing numbers and/or missing entries
 * @param opts - Optional `{ method?: 'linear' | 'nearest' | 'mean' | 'median' | 'spline' }`
 * @returns Complete numeric array of the same length with missing entries imputed
 */
export function synthesizeMissingValues(
  data: readonly (number | MissingValue | null | undefined)[],
  opts?: SynthesizeMissingOptions
): number[] {
  if (!Array.isArray(data)) {
    throw new TypeError('synthesizeMissingValues: data must be an array');
  }
  const method: ImputeMethod = opts?.method ?? 'linear';
  if (
    method !== 'linear' &&
    method !== 'nearest' &&
    method !== 'mean' &&
    method !== 'median' &&
    method !== 'spline'
  ) {
    throw new RangeError(
      `synthesizeMissingValues: method must be 'linear', 'nearest', 'mean', 'median', or 'spline'`
    );
  }
  const n = data.length;
  if (n === 0) return [];

  const obsIdx: number[] = [];
  const obsVal: number[] = [];
  const isMiss = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const v = data[i];
    if (isMissingEntry(v, true)) {
      isMiss[i] = 1;
    } else if (typeof v === 'number') {
      obsIdx.push(i);
      obsVal.push(v);
    } else {
      throw new TypeError(
        `synthesizeMissingValues: entry at index ${i} must be a number or Missing`
      );
    }
  }

  if (obsIdx.length === 0) {
    return new Array<number>(n).fill(NaN);
  }

  const out = new Array<number>(n);
  if (method === 'mean' || method === 'median') {
    const fill =
      method === 'mean'
        ? obsVal.reduce((a, b) => a + b, 0) / obsVal.length
        : sortedQuantile(
            obsVal.slice().sort((a, b) => a - b),
            0.5
          );
    for (let i = 0; i < n; i++) {
      out[i] = isMiss[i] ? fill : (data[i] as number);
    }
    return out;
  }

  if (method === 'spline') {
    const spline = buildNaturalCubicSpline(obsIdx, obsVal);
    for (let i = 0; i < n; i++) {
      out[i] = isMiss[i] ? spline(i) : (data[i] as number);
    }
    return out;
  }

  // Linear or nearest-neighbor interpolation with edge clamping.
  let ptr = 0;
  for (let i = 0; i < n; i++) {
    if (!isMiss[i]) {
      out[i] = data[i] as number;
      continue;
    }
    while (ptr + 1 < obsIdx.length && obsIdx[ptr + 1] < i) ptr++;
    if (i <= obsIdx[0]) {
      out[i] = obsVal[0];
    } else if (i >= obsIdx[obsIdx.length - 1]) {
      out[i] = obsVal[obsVal.length - 1];
    } else {
      const i0 = obsIdx[ptr];
      const i1 = obsIdx[ptr + 1];
      if (method === 'nearest') {
        out[i] = i - i0 <= i1 - i ? obsVal[ptr] : obsVal[ptr + 1];
      } else {
        const t = (i - i0) / (i1 - i0);
        out[i] = obsVal[ptr] * (1 - t) + obsVal[ptr + 1] * t;
      }
    }
  }
  return out;
}

// =============================================================================
// MaxDetect (Row 62) & MinDetect (Row 64)
// =============================================================================

/** Options for {@link maxDetect} and {@link minDetect}. */
export interface ExtremaDetectOptions {
  /** For 2-D inputs, use 8-connected diagonal neighbors (default `true`, matching Mathematica). */
  cornerNeighbors?: boolean;
}

/**
 * Geodesic morphological reconstruction by dilation of `marker` under `mask` (`marker <= mask`),
 * iterating forward and backward raster scans until idempotent.
 */
function reconstruct1D(mask: readonly number[], h: number): Float64Array {
  const n = mask.length;
  const marker = new Float64Array(n);
  for (let i = 0; i < n; i++) marker[i] = mask[i] - h;
  let changed = true;
  for (let iter = 0; iter < n + 2 && changed; iter++) {
    changed = false;
    for (let i = 1; i < n; i++) {
      const v = Math.min(mask[i], Math.max(marker[i], marker[i - 1]));
      if (v > marker[i]) {
        marker[i] = v;
        changed = true;
      }
    }
    for (let i = n - 2; i >= 0; i--) {
      const v = Math.min(mask[i], Math.max(marker[i], marker[i + 1]));
      if (v > marker[i]) {
        marker[i] = v;
        changed = true;
      }
    }
  }
  return marker;
}

function regionalMaxima1D(vals: ArrayLike<number>): number[] {
  const n = vals.length;
  const out = new Array<number>(n).fill(0);
  if (n === 0) return out;
  let i = 0;
  while (i < n) {
    if (Number.isNaN(vals[i])) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < n && vals[j + 1] === vals[i]) j++;
    const leftOk = i === 0 || vals[i - 1] < vals[i];
    const rightOk = j === n - 1 || vals[j + 1] < vals[i];
    if (leftOk && rightOk) {
      for (let k = i; k <= j; k++) out[k] = 1;
    }
    i = j + 1;
  }
  return out;
}

function regionalMaxima2D(
  grid: readonly (readonly number[])[],
  rows: number,
  cols: number,
  h: number,
  cornerNeighbors: boolean
): number[][] {
  // Reconstruct marker = grid - h under mask = grid when h > 0
  const surf: number[][] = Array.from({ length: rows }, (_, r) => grid[r].slice());
  if (h > 0) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) surf[r][c] = grid[r][c] - h;
    }
    const fwdDirs: readonly (readonly [number, number])[] = cornerNeighbors
      ? [
          [-1, -1],
          [-1, 0],
          [-1, 1],
          [0, -1],
        ]
      : [
          [-1, 0],
          [0, -1],
        ];
    const bwdDirs: readonly (readonly [number, number])[] = cornerNeighbors
      ? [
          [1, 1],
          [1, 0],
          [1, -1],
          [0, 1],
        ]
      : [
          [1, 0],
          [0, 1],
        ];
    let changed = true;
    const maxIter = Math.min(2000, rows * cols + 2);
    for (let iter = 0; iter < maxIter && changed; iter++) {
      changed = false;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let best = surf[r][c];
          for (const [dr, dc] of fwdDirs) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && surf[rr][cc] > best) {
              best = surf[rr][cc];
            }
          }
          const clamped = Math.min(grid[r][c], best);
          if (clamped > surf[r][c]) {
            surf[r][c] = clamped;
            changed = true;
          }
        }
      }
      for (let r = rows - 1; r >= 0; r--) {
        for (let c = cols - 1; c >= 0; c--) {
          let best = surf[r][c];
          for (const [dr, dc] of bwdDirs) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr >= 0 && rr < rows && cc >= 0 && cc < cols && surf[rr][cc] > best) {
              best = surf[rr][cc];
            }
          }
          const clamped = Math.min(grid[r][c], best);
          if (clamped > surf[r][c]) {
            surf[r][c] = clamped;
            changed = true;
          }
        }
      }
    }
  }

  // Connected-component plateau regional maxima check
  const dirs: readonly (readonly [number, number])[] = cornerNeighbors
    ? [
        [-1, -1],
        [-1, 0],
        [-1, 1],
        [0, -1],
        [0, 1],
        [1, -1],
        [1, 0],
        [1, 1],
      ]
    : [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
  const visited = Array.from({ length: rows }, () => new Uint8Array(cols));
  const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (visited[r][c] || Number.isNaN(surf[r][c])) continue;
      const val = surf[r][c];
      const queue: [number, number][] = [[r, c]];
      visited[r][c] = 1;
      let isMax = true;
      let head = 0;
      while (head < queue.length) {
        const [cr, cc] = queue[head++];
        for (const [dr, dc] of dirs) {
          const rr = cr + dr;
          const cc2 = cc + dc;
          if (rr < 0 || rr >= rows || cc2 < 0 || cc2 >= cols) continue;
          const nb = surf[rr][cc2];
          if (nb > val) {
            isMax = false;
          } else if (nb === val && !visited[rr][cc2]) {
            visited[rr][cc2] = 1;
            queue.push([rr, cc2]);
          }
        }
      }
      if (isMax) {
        for (const [pr, pc] of queue) out[pr][pc] = 1;
      }
    }
  }
  return out;
}

/**
 * Detect regional maxima (or h-maxima of height `>= h`) in a 1-D or 2-D array,
 * matching Mathematica `MaxDetect[data, h]`.
 *
 * @param data - 1-D real vector or 2-D rectangular matrix
 * @param h - Prominence height parameter (`>= 0`, default `0`)
 * @param opts - Optional `{ cornerNeighbors?: boolean }` for 2-D inputs (default `true`)
 * @returns Binary `0 | 1` mask marking extended regional maxima
 */
export function maxDetect(data: RealSeq, h?: number, opts?: ExtremaDetectOptions): number[];
export function maxDetect(
  data: readonly (readonly number[])[],
  h?: number,
  opts?: ExtremaDetectOptions
): number[][];
export function maxDetect(
  data: RealSeq | readonly (readonly number[])[],
  h: number = 0,
  opts?: ExtremaDetectOptions
): number[] | number[][] {
  assertFinite('maxDetect', 'h', h);
  if (h < 0) throw new RangeError(`maxDetect: h must be >= 0, got ${h}`);

  if (Array.isArray(data) && data.length > 0 && Array.isArray(data[0])) {
    const grid = data as readonly (readonly number[])[];
    const { rows, cols } = validate2DMatrix('maxDetect', grid);
    if (rows === 0 || cols === 0) return Array.from({ length: rows }, () => []);
    return regionalMaxima2D(grid, rows, cols, h, opts?.cornerNeighbors ?? true);
  }

  const x = numberVector('maxDetect', data as RealSeq);
  if (x.length === 0) return [];
  const surf = h > 0 ? reconstruct1D(x, h) : x;
  return regionalMaxima1D(surf);
}

/**
 * Detect regional minima (or h-minima of depth `>= h`) in a 1-D or 2-D array,
 * matching Mathematica `MinDetect[data, h]`.
 *
 * Dual of {@link maxDetect}: `minDetect(data, h) = maxDetect(-data, h)`.
 *
 * @param data - 1-D real vector or 2-D rectangular matrix
 * @param h - Prominence depth parameter (`>= 0`, default `0`)
 * @param opts - Optional `{ cornerNeighbors?: boolean }` for 2-D inputs (default `true`)
 * @returns Binary `0 | 1` mask marking extended regional minima
 */
export function minDetect(data: RealSeq, h?: number, opts?: ExtremaDetectOptions): number[];
export function minDetect(
  data: readonly (readonly number[])[],
  h?: number,
  opts?: ExtremaDetectOptions
): number[][];
export function minDetect(
  data: RealSeq | readonly (readonly number[])[],
  h: number = 0,
  opts?: ExtremaDetectOptions
): number[] | number[][] {
  assertFinite('minDetect', 'h', h);
  if (h < 0) throw new RangeError(`minDetect: h must be >= 0, got ${h}`);

  if (Array.isArray(data) && data.length > 0 && Array.isArray(data[0])) {
    const grid = data as readonly (readonly number[])[];
    validate2DMatrix('minDetect', grid);
    const negated = grid.map((row) => row.map((v) => -v));
    return maxDetect(negated, h, opts);
  }
  const x = numberVector('minDetect', data as RealSeq);
  return maxDetect(
    x.map((v) => -v),
    h,
    opts
  );
}

// =============================================================================
// Padding (Row 68 — Mathematica Padding / ArrayPad)
// =============================================================================

/** Padding strategy matching Mathematica `Padding`. */
export type PaddingMode =
  number | 'fixed' | 'periodic' | 'reflected' | 'reversed' | 'reversedNegated' | 'extrapolated';

function pad1D(x: readonly number[], left: number, right: number, mode: PaddingMode): number[] {
  const n = x.length;
  const outLen = n + left + right;
  assertAllocSize('padding', [outLen]);
  if (outLen === 0) return [];
  const out = new Array<number>(outLen);

  const fetch = (idx: number): number => {
    if (idx >= 0 && idx < n) return x[idx];
    if (typeof mode === 'number') return mode;
    if (n === 0) return 0;
    if (n === 1) return mode === 'reversedNegated' ? -x[0] : x[0];
    switch (mode) {
      case 'fixed':
        return idx < 0 ? x[0] : x[n - 1];
      case 'periodic': {
        const m = ((idx % n) + n) % n;
        return x[m];
      }
      case 'reflected': {
        const period = 2 * (n - 1);
        let m = ((idx % period) + period) % period;
        if (m >= n) m = period - m;
        return x[m];
      }
      case 'reversed': {
        const period = 2 * n;
        const m = ((idx % period) + period) % period;
        return m < n ? x[m] : x[period - 1 - m];
      }
      case 'reversedNegated': {
        const period = 2 * n;
        const m = ((idx % period) + period) % period;
        return m < n ? x[m] : -x[period - 1 - m];
      }
      case 'extrapolated': {
        if (idx < 0) return x[0] + idx * (x[1] - x[0]);
        return x[n - 1] + (idx - (n - 1)) * (x[n - 1] - x[n - 2]);
      }
    }
  };

  for (let i = 0; i < outLen; i++) {
    out[i] = fetch(i - left);
  }
  return out;
}

/**
 * Pad a 1-D vector or 2-D matrix according to Mathematica `Padding` conventions.
 *
 * Supports constant values (`0`, `c`), `'fixed'`, `'periodic'`, `'reflected'`,
 * `'reversed'`, `'reversedNegated'`, and `'extrapolated'`.
 *
 * @param data - 1-D real vector or 2-D rectangular matrix
 * @param padWidth - Non-negative integer `k`, `[before, after]`, or `[[top, bottom], [left, right]]`
 * @param mode - Constant fill value or padding mode string (default `0`)
 * @returns Padded 1-D or 2-D array
 */
export function padding(
  data: RealSeq,
  padWidth: number | readonly [number, number],
  mode?: PaddingMode
): number[];
export function padding(
  data: readonly (readonly number[])[],
  padWidth:
    | number
    | readonly [number, number]
    | readonly [readonly [number, number], readonly [number, number]],
  mode?: PaddingMode
): number[][];
export function padding(
  data: RealSeq | readonly (readonly number[])[],
  padWidth:
    | number
    | readonly [number, number]
    | readonly [readonly [number, number], readonly [number, number]],
  mode: PaddingMode = 0
): number[] | number[][] {
  const validModes = new Set([
    'fixed',
    'periodic',
    'reflected',
    'reversed',
    'reversedNegated',
    'extrapolated',
  ]);
  if (typeof mode === 'number') {
    assertFinite('padding', 'mode', mode);
  } else if (typeof mode !== 'string' || !validModes.has(mode)) {
    throw new RangeError(`padding: invalid padding mode '${String(mode)}'`);
  }

  const checkPadInt = (v: number): number => {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) {
      throw new RangeError(`padding: pad widths must be non-negative integers, got ${String(v)}`);
    }
    return v;
  };

  if (Array.isArray(data) && data.length > 0 && Array.isArray(data[0])) {
    const grid = data as readonly (readonly number[])[];
    validate2DMatrix('padding', grid);
    let top: number;
    let bottom: number;
    let left: number;
    let right: number;
    if (typeof padWidth === 'number') {
      top = bottom = left = right = checkPadInt(padWidth);
    } else if (Array.isArray(padWidth) && padWidth.length === 2) {
      if (Array.isArray(padWidth[0]) && Array.isArray(padWidth[1])) {
        const [rPair, cPair] = padWidth as readonly [
          readonly [number, number],
          readonly [number, number],
        ];
        top = checkPadInt(rPair[0]);
        bottom = checkPadInt(rPair[1]);
        left = checkPadInt(cPair[0]);
        right = checkPadInt(cPair[1]);
      } else {
        const [a, b] = padWidth as readonly [number, number];
        top = left = checkPadInt(a);
        bottom = right = checkPadInt(b);
      }
    } else {
      throw new TypeError('padding: invalid padWidth specification');
    }
    // Pad horizontally first, then vertically column-by-column.
    const hPadded = grid.map((row) => pad1D(row, left, right, mode));
    const nRows = hPadded.length;
    const nCols = hPadded[0].length;
    const outRows = nRows + top + bottom;
    const out: number[][] = Array.from({ length: outRows }, () => new Array<number>(nCols));
    for (let c = 0; c < nCols; c++) {
      const col = new Array<number>(nRows);
      for (let r = 0; r < nRows; r++) col[r] = hPadded[r][c];
      const pCol = pad1D(col, top, bottom, mode);
      for (let r = 0; r < outRows; r++) out[r][c] = pCol[r];
    }
    return out;
  }

  const x = numberVector('padding', data as RealSeq);
  let left: number;
  let right: number;
  if (typeof padWidth === 'number') {
    left = right = checkPadInt(padWidth);
  } else if (Array.isArray(padWidth) && padWidth.length === 2 && typeof padWidth[0] === 'number') {
    left = checkPadInt(padWidth[0] as number);
    right = checkPadInt(padWidth[1] as number);
  } else {
    throw new TypeError('padding: padWidth for 1-D input must be an integer or [before, after]');
  }
  return pad1D(x, left, right, mode);
}

// =============================================================================
// PitchRecognize (Row 71 — YIN Fundamental Frequency Estimator)
// =============================================================================

/** Options for {@link pitchRecognize}. */
export interface PitchRecognizeOptions {
  /** Analysis frame length in samples (default `min(1024, signal.length)`). */
  frameLength?: number;
  /** Hop length in samples (default `max(1, floor(frameLength / 2))`). */
  hopLength?: number;
  /** Minimum detectable fundamental frequency in Hz (default `50`). */
  minFreq?: number;
  /** Maximum detectable fundamental frequency in Hz (default `min(2000, sampleRate / 2)`). */
  maxFreq?: number;
  /** YIN cumulative mean normalized difference threshold in `(0, 1)` (default `0.15`). */
  threshold?: number;
}

/** Result of {@link pitchRecognize}. */
export interface PitchRecognizeResult {
  /** Estimated fundamental frequency `F0` in Hz per frame (`NaN` for unvoiced/silent frames). */
  frequencies: number[];
  /** Center time of each frame in seconds. */
  times: number[];
  /** Voicing confidence in `[0, 1]` per frame (`1 - cmndf(tau)`). */
  confidences: number[];
}

/**
 * Estimate fundamental frequency (`F0`) pitch contour of a 1-D signal using the YIN
 * algorithm with parabolic lag interpolation, matching Mathematica `PitchRecognize`.
 *
 * @param signal - 1-D real audio / periodic signal
 * @param sampleRate - Sampling frequency in Hz (`> 0`, default `44100`)
 * @param opts - Optional {@link PitchRecognizeOptions}
 * @returns `{ frequencies, times, confidences }`
 */
export function pitchRecognize(
  signal: RealSeq,
  sampleRate: number = 44100,
  opts?: PitchRecognizeOptions
): PitchRecognizeResult {
  const x = numberVector('pitchRecognize', signal);
  assertFinite('pitchRecognize', 'sampleRate', sampleRate);
  if (!(sampleRate > 0)) {
    throw new RangeError(`pitchRecognize: sampleRate must be > 0, got ${sampleRate}`);
  }
  const n = x.length;
  if (n === 0) return { frequencies: [], times: [], confidences: [] };

  const frameLen = opts?.frameLength ?? Math.min(1024, n);
  const hop = opts?.hopLength ?? Math.max(1, Math.floor(frameLen / 2));
  const minFreq = opts?.minFreq ?? 50;
  const maxFreq = opts?.maxFreq ?? Math.min(2000, sampleRate / 2);
  const threshold = opts?.threshold ?? 0.15;

  if (!Number.isInteger(frameLen) || frameLen < 4) {
    throw new RangeError(`pitchRecognize: frameLength must be an integer >= 4, got ${frameLen}`);
  }
  if (!Number.isInteger(hop) || hop < 1) {
    throw new RangeError(`pitchRecognize: hopLength must be a positive integer, got ${hop}`);
  }
  assertFinite('pitchRecognize', 'minFreq', minFreq);
  assertFinite('pitchRecognize', 'maxFreq', maxFreq);
  assertFinite('pitchRecognize', 'threshold', threshold);
  if (!(minFreq > 0 && minFreq < maxFreq && maxFreq <= sampleRate / 2)) {
    throw new RangeError('pitchRecognize: require 0 < minFreq < maxFreq <= sampleRate / 2');
  }
  if (!(threshold > 0 && threshold < 1)) {
    throw new RangeError(`pitchRecognize: threshold must be in (0, 1), got ${threshold}`);
  }

  const maxLag = Math.min(Math.floor(frameLen / 2), Math.floor(sampleRate / minFreq));
  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));

  const frequencies: number[] = [];
  const times: number[] = [];
  const confidences: number[] = [];

  const lastStart = Math.max(0, n - frameLen);
  for (let start = 0; start <= lastStart; start += hop) {
    const winLen = Math.min(frameLen, n - start);
    const tauMax = Math.min(maxLag, Math.floor(winLen / 2));
    times.push((start + winLen / 2) / sampleRate);

    if (tauMax <= minLag) {
      frequencies.push(NaN);
      confidences.push(0);
      if (start === lastStart) break;
      continue;
    }

    // Check silence / constant frame
    let energy = 0;
    for (let i = 0; i < winLen; i++) {
      const v = x[start + i];
      energy += v * v;
    }
    if (!(energy > 1e-24)) {
      frequencies.push(NaN);
      confidences.push(0);
      if (start === lastStart) break;
      continue;
    }

    // YIN difference function d(tau) and cumulative mean normalized difference d'(tau)
    const diff = new Float64Array(tauMax + 1);
    const cmndf = new Float64Array(tauMax + 1);
    cmndf[0] = 1;
    let runningSum = 0;
    const wSize = winLen - tauMax;
    for (let tau = 1; tau <= tauMax; tau++) {
      let s = 0;
      for (let j = 0; j < wSize; j++) {
        const delta = x[start + j] - x[start + j + tau];
        s += delta * delta;
      }
      diff[tau] = s;
      runningSum += s;
      cmndf[tau] = runningSum > 0 ? (s * tau) / runningSum : 1;
    }

    // Find first dip below threshold in [minLag, tauMax]
    let bestTau = -1;
    for (let tau = minLag; tau <= tauMax; tau++) {
      if (cmndf[tau] < threshold) {
        while (tau + 1 <= tauMax && cmndf[tau + 1] < cmndf[tau]) tau++;
        bestTau = tau;
        break;
      }
    }

    if (bestTau === -1) {
      frequencies.push(NaN);
      confidences.push(0);
    } else {
      // Parabolic interpolation around bestTau
      let refinedTau = bestTau;
      if (bestTau > minLag && bestTau < tauMax) {
        const s0 = cmndf[bestTau - 1];
        const s1 = cmndf[bestTau];
        const s2 = cmndf[bestTau + 1];
        const denom = 2 * (s0 - 2 * s1 + s2);
        if (Math.abs(denom) > 1e-15) {
          refinedTau = bestTau + (s0 - s2) / denom;
        }
      }
      frequencies.push(sampleRate / refinedTau);
      confidences.push(Math.max(0, Math.min(1, 1 - cmndf[bestTau])));
    }

    if (start === lastStart) break;
  }

  return { frequencies, times, confidences };
}

// =============================================================================
// FindFaces (Row 50 — Integral-Image Viola-Jones Haar-Like Face Detector)
// =============================================================================

/** Bounding box returned by {@link findFaces}. */
export interface FaceBoundingBox {
  /** Left column index (`0`-based). */
  x: number;
  /** Top row index (`0`-based). */
  y: number;
  /** Box width in pixels. */
  width: number;
  /** Box height in pixels. */
  height: number;
  /** Normalized Haar-feature response score in `[0, 1]`. */
  score: number;
}

/** Options for {@link findFaces}. */
export interface FindFacesOptions {
  /** Minimum square face window size in pixels (default `12`). */
  minSize?: number;
  /** Maximum square face window size in pixels (default `min(rows, cols)`). */
  maxSize?: number;
  /** Scale step multiplier between pyramid levels (`> 1`, default `1.25`). */
  scaleFactor?: number;
  /** Minimum normalized score threshold in `(0, 1]` (default `0.45`). */
  threshold?: number;
}

function buildIntegralImage(
  img: readonly (readonly number[])[],
  rows: number,
  cols: number
): Float64Array {
  const w = cols + 1;
  const sat = new Float64Array((rows + 1) * w);
  for (let r = 0; r < rows; r++) {
    let rowSum = 0;
    for (let c = 0; c < cols; c++) {
      rowSum += img[r][c];
      sat[(r + 1) * w + (c + 1)] = sat[r * w + (c + 1)] + rowSum;
    }
  }
  return sat;
}

function rectMean(
  sat: Float64Array,
  stride: number,
  y0: number,
  x0: number,
  y1: number,
  x1: number
): number {
  const area = (y1 - y0) * (x1 - x0);
  if (area <= 0) return 0;
  const s =
    sat[y1 * stride + x1] - sat[y0 * stride + x1] - sat[y1 * stride + x0] + sat[y0 * stride + x0];
  return s / area;
}

function boxIoU(a: FaceBoundingBox, b: FaceBoundingBox): number {
  const ix0 = Math.max(a.x, b.x);
  const iy0 = Math.max(a.y, b.y);
  const ix1 = Math.min(a.x + a.width, b.x + b.width);
  const iy1 = Math.min(a.y + a.height, b.y + b.height);
  const iw = Math.max(0, ix1 - ix0);
  const ih = Math.max(0, iy1 - iy0);
  const inter = iw * ih;
  if (inter === 0) return 0;
  return inter / (a.width * a.height + b.width * b.height - inter);
}

/**
 * Multi-scale integral-image Haar-like facial feature detector on a 2-D grayscale
 * intensity matrix, matching Mathematica `FindFaces[img]`.
 *
 * Evaluates classic Viola–Jones forehead/eye-band, eye/nose-bridge, and cheek/mouth
 * Haar contrast features across scales and applies non-maximum suppression.
 *
 * @param image - 2-D rectangular grayscale intensity matrix
 * @param opts - Optional {@link FindFacesOptions}
 * @returns Ranked array of detected {@link FaceBoundingBox} regions
 */
export function findFaces(
  image: readonly (readonly number[])[],
  opts?: FindFacesOptions
): FaceBoundingBox[] {
  const { rows, cols } = validate2DMatrix('findFaces', image);
  if (rows === 0 || cols === 0) return [];
  const minDim = Math.min(rows, cols);
  const minSize = opts?.minSize ?? Math.min(12, minDim);
  const maxSize = opts?.maxSize ?? minDim;
  const scaleFactor = opts?.scaleFactor ?? 1.25;
  const threshold = opts?.threshold ?? 0.45;

  if (!Number.isInteger(minSize) || minSize < 6) {
    throw new RangeError(`findFaces: minSize must be an integer >= 6, got ${minSize}`);
  }
  if (!Number.isInteger(maxSize) || maxSize < minSize) {
    throw new RangeError(`findFaces: maxSize must be an integer >= minSize`);
  }
  assertFinite('findFaces', 'scaleFactor', scaleFactor);
  assertFinite('findFaces', 'threshold', threshold);
  if (!(scaleFactor > 1)) throw new RangeError('findFaces: scaleFactor must be > 1');
  if (!(threshold > 0 && threshold <= 1)) {
    throw new RangeError('findFaces: threshold must be in (0, 1]');
  }
  if (minDim < minSize) return [];

  // Global intensity range for contrast normalization
  let lo = Infinity;
  let hi = -Infinity;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const v = image[r][c];
      if (Number.isNaN(v)) return [];
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  }
  const range = hi - lo;
  if (!(range > 0)) return []; // uniform image has no faces

  const sat = buildIntegralImage(image, rows, cols);
  const stride = cols + 1;
  const candidates: FaceBoundingBox[] = [];

  for (
    let sz = minSize;
    sz <= Math.min(maxSize, minDim);
    sz = Math.max(sz + 1, Math.round(sz * scaleFactor))
  ) {
    const step = Math.max(1, Math.floor(sz / 6));
    assertLoopOrder(
      'findFaces',
      'grid',
      Math.ceil(rows / step) * Math.ceil(cols / step),
      1_000_000
    );
    for (let y = 0; y <= rows - sz; y += step) {
      for (let x = 0; x <= cols - sz; x += step) {
        // Classic Viola-Jones facial layout proportions inside [y..y+sz, x..x+sz]:
        // Forehead [0.08..0.24], Eyes [0.26..0.42], Cheeks/Nose [0.46..0.64], Mouth [0.68..0.82]
        const yF0 = y + Math.floor(0.08 * sz);
        const yF1 = y + Math.max(Math.floor(0.08 * sz) + 1, Math.floor(0.24 * sz));
        const yE0 = y + Math.floor(0.26 * sz);
        const yE1 = y + Math.max(Math.floor(0.26 * sz) + 1, Math.floor(0.42 * sz));
        const yC0 = y + Math.floor(0.46 * sz);
        const yC1 = y + Math.max(Math.floor(0.46 * sz) + 1, Math.floor(0.64 * sz));
        const yM0 = y + Math.floor(0.68 * sz);
        const yM1 = y + Math.max(Math.floor(0.68 * sz) + 1, Math.floor(0.82 * sz));

        const xL0 = x + Math.floor(0.15 * sz);
        const xL1 = x + Math.floor(0.4 * sz);
        const xB0 = x + Math.floor(0.42 * sz);
        const xB1 = x + Math.floor(0.58 * sz);
        const xR0 = x + Math.floor(0.6 * sz);
        const xR1 = x + Math.floor(0.85 * sz);
        const xM0 = x + Math.floor(0.28 * sz);
        const xM1 = x + Math.floor(0.72 * sz);

        const forehead = rectMean(sat, stride, yF0, xL0, yF1, xR1);
        const leftEye = rectMean(sat, stride, yE0, xL0, yE1, xL1);
        const rightEye = rectMean(sat, stride, yE0, xR0, yE1, xR1);
        const bridge = rectMean(sat, stride, yE0, xB0, yE1, xB1);
        const cheeks = rectMean(sat, stride, yC0, xL0, yC1, xR1);
        const mouth = rectMean(sat, stride, yM0, xM0, yM1, xM1);

        const eyeAvg = 0.5 * (leftEye + rightEye);
        // Feature 1: forehead & cheeks brighter than eye sockets
        const f1 = (0.5 * (forehead + cheeks) - eyeAvg) / range;
        // Feature 2: nose bridge brighter than both eye sockets
        const f2 = (bridge - eyeAvg) / range;
        // Feature 3: cheeks brighter than mouth region
        const f3 = (cheeks - mouth) / range;
        // Feature 4: left-right eye symmetry penalty
        const symPenalty = Math.abs(leftEye - rightEye) / range;

        if (f1 > 0.12 && f2 > 0.08 && f3 > 0.08) {
          const rawScore = 0.45 * f1 + 0.3 * f2 + 0.25 * f3 - 0.5 * symPenalty;
          const score = Math.max(0, Math.min(1, rawScore * 1.6));
          if (score >= threshold) {
            candidates.push({ x, y, width: sz, height: sz, score });
          }
        }
      }
    }
  }

  // Non-maximum suppression
  candidates.sort((a, b) => b.score - a.score);
  const kept: FaceBoundingBox[] = [];
  for (const box of candidates) {
    if (kept.every((k) => boxIoU(k, box) < 0.35)) {
      kept.push(box);
    }
  }
  return kept;
}

// =============================================================================
// ResourceSearch (Row 75 — Pure Local Signal Function Catalog Search)
// =============================================================================

/** Entry in a searchable resource catalog for {@link resourceSearch}. */
export interface ResourceEntry {
  /** Resource or function name. */
  name: string;
  /** Category label (e.g. `'windows'`, `'waveforms'`, `'smoothing'`). */
  category: string;
  /** Concise description. */
  description: string;
  /** Optional keyword tags. */
  tags?: readonly string[];
}

/** Ranked search match returned by {@link resourceSearch}. */
export interface ResourceSearchResult extends ResourceEntry {
  /** Relevance score (higher is more relevant). */
  score: number;
}

/** Options for {@link resourceSearch}. */
export interface ResourceSearchOptions {
  /** Custom catalog to search instead of the built-in MathTS signal catalog. */
  catalog?: readonly ResourceEntry[];
  /** Restrict matches to a specific category. */
  category?: string;
  /** Maximum number of results to return (default `20`). */
  maxItems?: number;
}

const BUILTIN_SIGNAL_CATALOG: readonly ResourceEntry[] = [
  {
    name: 'getWindow',
    category: 'windows',
    description: 'Window dispatcher supporting periodic/fftbins and tuple specs',
    tags: ['scipy', 'window', 'periodic'],
  },
  {
    name: 'barthann',
    category: 'windows',
    description: 'Modified Bartlett-Hann window',
    tags: ['scipy', 'matlab', 'mathematica'],
  },
  {
    name: 'chebwin',
    category: 'windows',
    description: 'Dolph-Chebyshev equiripple window',
    tags: ['scipy', 'matlab', 'chebyshev'],
  },
  {
    name: 'dpss',
    category: 'windows',
    description: 'Discrete prolate spheroidal sequences (Slepian tapers)',
    tags: ['scipy', 'matlab', 'multitaper'],
  },
  {
    name: 'gausswin',
    category: 'windows',
    description: 'MATLAB alpha-parameterized Gaussian window',
    tags: ['matlab', 'gaussian'],
  },
  {
    name: 'taylorWindow',
    category: 'windows',
    description: 'Taylor sidelobe-controlled window',
    tags: ['scipy', 'matlab', 'radar'],
  },
  {
    name: 'triang',
    category: 'windows',
    description: 'Triangular window with non-zero endpoints',
    tags: ['scipy', 'matlab'],
  },
  {
    name: 'lanczos',
    category: 'windows',
    description: 'Lanczos sinc window',
    tags: ['scipy', 'mathematica', 'sinc'],
  },
  {
    name: 'kaiserBesselDerived',
    category: 'windows',
    description: 'Kaiser-Bessel derived (KBD) MDCT window',
    tags: ['scipy', 'audio', 'mdct'],
  },
  {
    name: 'chirp',
    category: 'waveforms',
    description: 'Frequency-swept cosine generator (linear, quadratic, log, hyperbolic)',
    tags: ['scipy', 'matlab', 'sweep'],
  },
  {
    name: 'gauspuls',
    category: 'waveforms',
    description: 'Gaussian-modulated sinusoidal RF pulse with quadrature and envelope',
    tags: ['scipy', 'matlab', 'pulse'],
  },
  {
    name: 'gmonopuls',
    category: 'waveforms',
    description: 'Unit-amplitude Gaussian monopulse',
    tags: ['matlab', 'pulse'],
  },
  {
    name: 'diric',
    category: 'waveforms',
    description: 'Dirichlet periodic sinc function',
    tags: ['matlab', 'sinc'],
  },
  {
    name: 'marcumq',
    category: 'waveforms',
    description: 'Generalized Marcum Q-function',
    tags: ['matlab', 'radar', 'detection'],
  },
  {
    name: 'rectpuls',
    category: 'waveforms',
    description: 'Sampled aperiodic rectangle pulse',
    tags: ['matlab', 'pulse'],
  },
  {
    name: 'tripuls',
    category: 'waveforms',
    description: 'Sampled aperiodic skewed triangle pulse',
    tags: ['matlab', 'pulse'],
  },
  {
    name: 'pulstran',
    category: 'waveforms',
    description: 'Pulse train generator from function or sampled prototype',
    tags: ['matlab', 'pulse'],
  },
  {
    name: 'modulate',
    category: 'modulation',
    description: 'Analog modulation (AM, DSB-TC, SSB, FM, PM, QAM, PWM, PPM)',
    tags: ['matlab', 'rf'],
  },
  {
    name: 'demod',
    category: 'modulation',
    description: 'Analog demodulation inverting modulate',
    tags: ['matlab', 'rf'],
  },
  {
    name: 'vco',
    category: 'modulation',
    description: 'Voltage-controlled oscillator',
    tags: ['matlab', 'fm'],
  },
  {
    name: 'savgolFilter',
    category: 'smoothing',
    description: 'Savitzky-Golay smoothing and differentiation filter',
    tags: ['scipy', 'polynomial'],
  },
  {
    name: 'savgolCoeffs',
    category: 'smoothing',
    description: 'Savitzky-Golay FIR filter coefficients',
    tags: ['scipy', 'polynomial'],
  },
  {
    name: 'sgolay',
    category: 'smoothing',
    description: 'MATLAB Savitzky-Golay projection and differentiation matrices',
    tags: ['matlab', 'polynomial'],
  },
  {
    name: 'hampel',
    category: 'smoothing',
    description: 'Hampel MAD outlier detection and replacement filter',
    tags: ['matlab', 'robust', 'outlier'],
  },
  {
    name: 'medfilt1',
    category: 'smoothing',
    description: '1-D median filter with truncate and omitnan policies',
    tags: ['matlab', 'median'],
  },
  {
    name: 'medfilt2d',
    category: 'smoothing',
    description: '2-D zero-padded median filter',
    tags: ['scipy', 'image', 'median'],
  },
  {
    name: 'symiirorder1',
    category: 'smoothing',
    description: 'First-order mirror-symmetric smoothing IIR spline filter',
    tags: ['scipy', 'iir', 'spline'],
  },
  {
    name: 'symiirorder2',
    category: 'smoothing',
    description: 'Second-order mirror-symmetric smoothing IIR spline filter',
    tags: ['scipy', 'iir', 'spline'],
  },
  {
    name: 'resamplePoly',
    category: 'resampling',
    description: 'Polyphase rational anti-aliased FIR resampler',
    tags: ['scipy', 'multirate'],
  },
  {
    name: 'upsample',
    category: 'resampling',
    description: 'Zero-insertion or FFT bandlimited upsampler',
    tags: ['matlab', 'mathcad'],
  },
  {
    name: 'multirate',
    category: 'resampling',
    description: 'Mathcad polyphase multirate resampler',
    tags: ['mathcad', 'polyphase'],
  },
  {
    name: 'cepstrum',
    category: 'cepstrum',
    description: 'Real cepstrum and complex cepstrum analysis',
    tags: ['mathcad', 'matlab', 'mathematica'],
  },
  {
    name: 'walsh',
    category: 'transforms',
    description: 'Walsh basis functions and Fast Walsh-Hadamard transform',
    tags: ['mathcad', 'hadamard'],
  },
  {
    name: 'standardize',
    category: 'statistics',
    description: 'Mathematica sample-SD standardization with custom location/scale',
    tags: ['mathematica', 'zscore'],
  },
  {
    name: 'pitchRecognize',
    category: 'detection',
    description: 'YIN fundamental frequency (F0) pitch contour estimator',
    tags: ['mathematica', 'audio', 'pitch'],
  },
  {
    name: 'transferFunctionTransform',
    category: 'systems',
    description:
      'Analog/digital transfer function frequency transformations (lp2lp/hp/bp/bs, bilinear)',
    tags: ['mathematica', 'scipy', 'filter'],
  },
];

/**
 * Search a local structured catalog of signal-processing resources by keyword query,
 * matching Mathematica `ResourceSearch[query]`.
 *
 * Pure and offline (no network requests). Defaults to searching the built-in MathTS
 * signal catalog, or accepts a custom `opts.catalog`.
 *
 * @param query - Non-empty search string (whitespace-separated terms)
 * @param opts - Optional {@link ResourceSearchOptions}
 * @returns Ranked matching {@link ResourceSearchResult} items
 */
export function resourceSearch(
  query: string,
  opts?: ResourceSearchOptions
): ResourceSearchResult[] {
  if (typeof query !== 'string') {
    throw new TypeError(`resourceSearch: query must be a string, got ${typeof query}`);
  }
  const catalog = opts?.catalog ?? BUILTIN_SIGNAL_CATALOG;
  const maxItems = opts?.maxItems ?? 20;
  if (!Number.isInteger(maxItems) || maxItems < 0) {
    throw new RangeError(`resourceSearch: maxItems must be a non-negative integer`);
  }
  const catFilter = opts?.category?.toLowerCase();
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length > 0);
  if (tokens.length === 0 || maxItems === 0) return [];

  const matches: ResourceSearchResult[] = [];
  for (const entry of catalog) {
    if (catFilter && entry.category.toLowerCase() !== catFilter) continue;
    const nameL = entry.name.toLowerCase();
    const catL = entry.category.toLowerCase();
    const descL = entry.description.toLowerCase();
    const tagsL = (entry.tags ?? []).map((t) => t.toLowerCase());

    let score = 0;
    for (const tok of tokens) {
      if (nameL === tok) score += 10;
      else if (nameL.includes(tok)) score += 5;
      if (catL === tok) score += 4;
      else if (catL.includes(tok)) score += 2;
      if (tagsL.some((t) => t === tok)) score += 4;
      else if (tagsL.some((t) => t.includes(tok))) score += 2;
      if (descL.includes(tok)) score += 1.5;
    }
    if (score > 0) {
      matches.push({ ...entry, score });
    }
  }
  matches.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return matches.slice(0, maxItems);
}

// =============================================================================
// TransferFunctionTransform (Row 83 — Analog/Digital Frequency Transformations)
// =============================================================================

/** Frequency transformation type for {@link transferFunctionTransform}. */
export type TransferTransformType =
  'lowpass' | 'highpass' | 'bandpass' | 'bandstop' | 'bilinear' | 'scale';

/** Rational transfer function `{ b, a }` in descending powers of `s` (or `z`). */
export interface RationalTransferFunction {
  /** Numerator polynomial coefficients (highest power first). */
  b: number[];
  /** Denominator polynomial coefficients (highest power first). */
  a: number[];
}

/** Parameters for {@link transferFunctionTransform}. */
export interface TransferTransformParams {
  /** Cutoff or center angular frequency `wo` in rad/s (default `1`). */
  wo?: number;
  /** Passband/stopband width `bw` in rad/s for `'bandpass'` and `'bandstop'` (default `1`). */
  bw?: number;
  /** Sampling rate `fs` in Hz for `'bilinear'` transformation (default `1`). */
  fs?: number;
  /** Linear scale factor `alpha` for `'scale'` (`s -> alpha * s + beta`, default `1`). */
  alpha?: number;
  /** Linear shift `beta` for `'scale'` (`s -> alpha * s + beta`, default `0`). */
  beta?: number;
}

/** Multiply two descending-power polynomials. */
function polyMulDesc(p: readonly number[], q: readonly number[]): number[] {
  if (p.length === 0 || q.length === 0) return [0];
  const out = new Array<number>(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      out[i + j] += p[i] * q[j];
    }
  }
  return out;
}

/** Raise a descending-power polynomial to a non-negative integer power `k`. */
function polyPowDesc(base: readonly number[], k: number): number[] {
  let result = [1];
  let factor = base.slice();
  let exp = k;
  while (exp > 0) {
    if ((exp & 1) === 1) result = polyMulDesc(result, factor);
    exp >>= 1;
    if (exp > 0) factor = polyMulDesc(factor, factor);
  }
  return result;
}

/** Add two descending-power polynomials (right-aligned at constant term). */
function polyAddDesc(p: readonly number[], q: readonly number[]): number[] {
  const len = Math.max(p.length, q.length);
  const out = new Array<number>(len).fill(0);
  const offP = len - p.length;
  const offQ = len - q.length;
  for (let i = 0; i < p.length; i++) out[offP + i] += p[i];
  for (let i = 0; i < q.length; i++) out[offQ + i] += q[i];
  return out;
}

function stripLeadingZeros(p: readonly number[]): number[] {
  let i = 0;
  while (i < p.length - 1 && p[i] === 0) i++;
  return p.slice(i);
}

/**
 * Substitute rational map `s -> numMap(u) / denMap(u)` into `B(s) / A(s)`, clearing
 * denominators by `denMap(u)^D` where `D = max(deg(B), deg(A))`.
 */
function substituteRational(
  b: readonly number[],
  a: readonly number[],
  numMap: readonly number[],
  denMap: readonly number[]
): RationalTransferFunction {
  const bClean = stripLeadingZeros(b);
  const aClean = stripLeadingZeros(a);
  const degB = bClean.length - 1;
  const degA = aClean.length - 1;
  const D = Math.max(degB, degA);

  let numAcc = [0];
  for (let i = 0; i <= degB; i++) {
    const power = degB - i;
    const term = polyMulDesc(polyPowDesc(numMap, power), polyPowDesc(denMap, D - power));
    numAcc = polyAddDesc(
      numAcc,
      term.map((v) => v * bClean[i])
    );
  }

  let denAcc = [0];
  for (let i = 0; i <= degA; i++) {
    const power = degA - i;
    const term = polyMulDesc(polyPowDesc(numMap, power), polyPowDesc(denMap, D - power));
    denAcc = polyAddDesc(
      denAcc,
      term.map((v) => v * aClean[i])
    );
  }

  const denOut = stripLeadingZeros(denAcc);
  const lead = denOut[0];
  if (lead === 0) {
    throw new RangeError('transferFunctionTransform: transformed denominator is identically zero');
  }
  const numOut = stripLeadingZeros(numAcc).map((v) => v / lead);
  const denNorm = denOut.map((v) => v / lead);
  return { b: numOut, a: denNorm };
}

/**
 * Transform a rational transfer function `H(s) = B(s) / A(s)`, matching Mathematica
 * `TransferFunctionTransform` and `scipy.signal.lp2lp` / `lp2hp` / `lp2bp` / `lp2bs` / `bilinear`.
 *
 * Supported transforms:
 * - `'lowpass'`: `s -> s / wo` (`scipy.signal.lp2lp`)
 * - `'highpass'`: `s -> wo / s` (`scipy.signal.lp2hp`)
 * - `'bandpass'`: `s -> (s^2 + wo^2) / (bw * s)` (`scipy.signal.lp2bp`)
 * - `'bandstop'`: `s -> (bw * s) / (s^2 + wo^2)` (`scipy.signal.lp2bs`)
 * - `'bilinear'`: `s -> 2 * fs * (z - 1) / (z + 1)` (`scipy.signal.bilinear`)
 * - `'scale'`: `s -> alpha * s + beta`
 *
 * @param tf - Input transfer function `{ b, a }` (highest power first)
 * @param transform - Transformation type
 * @param params - Frequency / scaling parameters `{ wo?, bw?, fs?, alpha?, beta? }`
 * @returns Transformed normalized `{ b, a }` transfer function
 */
export function transferFunctionTransform(
  tf: RationalTransferFunction,
  transform: TransferTransformType,
  params?: TransferTransformParams
): RationalTransferFunction {
  if (typeof tf !== 'object' || tf === null || !Array.isArray(tf.b) || !Array.isArray(tf.a)) {
    throw new TypeError(
      'transferFunctionTransform: tf must be an object { b: number[], a: number[] }'
    );
  }
  const b = numberVector('transferFunctionTransform', tf.b);
  const a = numberVector('transferFunctionTransform', tf.a);
  if (b.length === 0 || a.length === 0) {
    throw new RangeError(
      'transferFunctionTransform: numerator b and denominator a must be non-empty'
    );
  }

  switch (transform) {
    case 'lowpass': {
      const wo = params?.wo ?? 1;
      assertFinite('transferFunctionTransform', 'wo', wo);
      if (!(wo > 0)) throw new RangeError(`transferFunctionTransform: wo must be > 0, got ${wo}`);
      return substituteRational(b, a, [1, 0], [wo]);
    }
    case 'highpass': {
      const wo = params?.wo ?? 1;
      assertFinite('transferFunctionTransform', 'wo', wo);
      if (!(wo > 0)) throw new RangeError(`transferFunctionTransform: wo must be > 0, got ${wo}`);
      return substituteRational(b, a, [wo], [1, 0]);
    }
    case 'bandpass': {
      const wo = params?.wo ?? 1;
      const bw = params?.bw ?? 1;
      assertFinite('transferFunctionTransform', 'wo', wo);
      assertFinite('transferFunctionTransform', 'bw', bw);
      if (!(wo > 0) || !(bw > 0)) {
        throw new RangeError('transferFunctionTransform: wo and bw must be > 0');
      }
      return substituteRational(b, a, [1, 0, wo * wo], [bw, 0]);
    }
    case 'bandstop': {
      const wo = params?.wo ?? 1;
      const bw = params?.bw ?? 1;
      assertFinite('transferFunctionTransform', 'wo', wo);
      assertFinite('transferFunctionTransform', 'bw', bw);
      if (!(wo > 0) || !(bw > 0)) {
        throw new RangeError('transferFunctionTransform: wo and bw must be > 0');
      }
      return substituteRational(b, a, [bw, 0], [1, 0, wo * wo]);
    }
    case 'bilinear': {
      const fs = params?.fs ?? 1;
      assertFinite('transferFunctionTransform', 'fs', fs);
      if (!(fs > 0)) throw new RangeError(`transferFunctionTransform: fs must be > 0, got ${fs}`);
      return substituteRational(b, a, [2 * fs, -2 * fs], [1, 1]);
    }
    case 'scale': {
      const alpha = params?.alpha ?? 1;
      const beta = params?.beta ?? 0;
      assertFinite('transferFunctionTransform', 'alpha', alpha);
      assertFinite('transferFunctionTransform', 'beta', beta);
      if (alpha === 0) throw new RangeError('transferFunctionTransform: alpha must be non-zero');
      return substituteRational(b, a, [alpha, beta], [1]);
    }
    default:
      throw new RangeError(`transferFunctionTransform: unknown transform '${String(transform)}'`);
  }
}
