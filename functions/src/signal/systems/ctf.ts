/**
 * Cascaded transfer functions (CTF): a digital filter as `L` sections of any order, one row of
 * numerator and one row of denominator coefficients per section, plus optional scale values.
 *
 * Matches the MATLAB Signal Processing Toolbox functions `ctf`, `ctffilt`, `ctf2zp`, `zp2ctf`,
 * `sos2ctf` and `cascade`. Coefficients are in ascending powers of `z^-1`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { DigitalFilter } from '../filters/filter-objects.js';
import { lfilter, type Vec } from '../filters/filter-design.js';
import {
  coerceZpk,
  polyRootsAberth,
  realPolyMul,
  zpk2sosNearest,
  type ComplexRootInput,
  type RealVec,
  type ZpkFilter,
} from '../filters/filter-transforms.js';

/** Section scale values: one overall gain, or `L + 1` values (one per section, then the output). */
export type CtfScale = number | readonly number[];

/** Cascaded transfer function given to the CTF functions. */
export interface CtfInput {
  /** Numerator coefficients, one row per section. */
  B: NativeMatrixInput<readonly (readonly number[])[]>;
  /** Denominator coefficients, one row per section. */
  A: NativeMatrixInput<readonly (readonly number[])[]>;
  /** Optional scale values (default `1`). */
  g?: CtfScale;
}

/** Cascaded transfer function returned by the CTF functions. */
export interface CtfSections {
  /** Numerator coefficients, one row per section. */
  B: number[][];
  /** Denominator coefficients, one row per section. */
  A: number[][];
}

/** Cascaded transfer function whose scale values are kept apart from the coefficients. */
export interface ScaledCtfSections<G extends CtfScale = CtfScale> extends CtfSections {
  /** Scale values. */
  g: G;
}

/** Options for {@link ctf}. */
export interface CtfOptions {
  /** Return `L + 1` scale values and numerators with a leading coefficient of 1 (default `false`). */
  separateScaleValues?: boolean;
}

/** Options for {@link zp2ctf}. */
export interface Zp2CtfOptions {
  /** Order of each section: `2` (default), `4`, or another positive even integer. */
  sectionOrder?: number;
  /** Return the overall gain as `g` and unscaled numerators (default `false`). */
  separateGain?: boolean;
}

/** Options for {@link ctffilt}. */
export interface CtffiltOptions {
  /** Initial state of each section, in the form that `lfilter` takes. */
  zi?: readonly (readonly number[])[];
  /** Axis along which to filter a 2-D signal (default `-1`, the last axis). */
  axis?: number;
}

/** Filtered signal and final section states, returned by {@link ctffilt} when `zi` is given. */
export interface CtffiltStateResult {
  /** Filtered signal. */
  y: number[];
  /** Final state of each section. */
  zf: number[][];
}

/** Options for {@link cascade}. */
export interface CascadeOptions {
  /**
   * Sample rate of the result: `'auto'` (default) keeps the rate that all filters share,
   * `'normalized'` gives no rate, and a number sets it in Hz.
   */
  sampleRate?: number | 'auto' | 'normalized';
}

function checkRows(fn: string, name: string, rows: readonly (readonly number[])[]): number[][] {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new RangeError(`${fn}: ${name} must have at least one section`);
  }
  return rows.map((row) => {
    const r = numberVector(fn, row);
    if (r.length === 0 || r.length !== rows[0].length) {
      throw new RangeError(`${fn}: the rows of ${name} must have the same non-zero length`);
    }
    if (!r.every(Number.isFinite)) {
      throw new RangeError(`${fn}: ${name} must contain finite coefficients`);
    }
    return r;
  });
}

/** Multiply the scale values into copies of the numerators. */
function applyScale(fn: string, B: number[][], g: CtfScale | undefined): number[][] {
  if (g === undefined) return B;
  const L = B.length;
  let perSection: number[];
  if (typeof g === 'number') {
    if (!Number.isFinite(g)) throw new RangeError(`${fn}: scale value g must be finite (got ${g})`);
    // Spread the magnitude over the sections; the first section carries the sign.
    const each = Math.pow(Math.abs(g), 1 / L);
    perSection = Array.from({ length: L }, (_, i) => (i === 0 && g < 0 ? -each : each));
  } else {
    const values = numberVector(fn, g);
    if (values.length !== L + 1) {
      throw new RangeError(
        `${fn}: scale values g must be a scalar or have ${L + 1} elements (got ${values.length})`
      );
    }
    if (!values.every(Number.isFinite)) throw new RangeError(`${fn}: scale values must be finite`);
    perSection = values.slice(0, L);
    perSection[L - 1] *= values[L];
  }
  return B.map((row, i) => row.map((v) => v * perSection[i]));
}

/** Validate a cascade and multiply its scale values into the numerators (internal). */
export function readCtf(fn: string, sys: CtfInput): CtfSections {
  const B = checkRows(fn, 'B', nativeMatrixRows(sys.B));
  const A = checkRows(fn, 'A', nativeMatrixRows(sys.A));
  if (A.length !== B.length) {
    throw new RangeError(
      `${fn}: B and A must have the same number of sections (got ${B.length} and ${A.length})`
    );
  }
  if (A.some((row) => row[0] === 0)) {
    throw new RangeError(`${fn}: the first denominator coefficient of a section must be nonzero`);
  }
  return { B: applyScale(fn, B, sys.g), A };
}

/** Whether `x` is a `{ B, A }` cascade (internal). */
export function isCtfInput(x: unknown): x is CtfInput {
  return typeof x === 'object' && x !== null && 'B' in x && 'A' in x;
}

/**
 * Convert second-order sections to a cascaded transfer function, matching MATLAB
 * `[B, A] = sos2ctf(sos)`.
 *
 * @param sosInput - `L x 6` rows `[b0, b1, b2, a0, a1, a2]`
 * @param g - Optional overall gain, or `L + 1` scale values, multiplied into `B`
 * @returns `{ B, A }`, each `L x 3`
 * @example
 * sos2ctf([[1, 2, 1, 1, -0.5, 0.25]]); // { B: [[1, 2, 1]], A: [[1, -0.5, 0.25]] }
 */
export function sos2ctf(
  sosInput: NativeMatrixInput<readonly (readonly number[])[]>,
  g?: CtfScale
): CtfSections {
  const sos = checkRows('sos2ctf', 'sos', nativeMatrixRows(sosInput));
  if (sos[0].length !== 6) {
    throw new RangeError('sos2ctf: each section must have 6 coefficients [b0,b1,b2,a0,a1,a2]');
  }
  return readCtf('sos2ctf', {
    B: sos.map((row) => row.slice(0, 3)),
    A: sos.map((row) => row.slice(3)),
    g,
  });
}

/**
 * Cascaded transfer function of a {@link DigitalFilter}, matching MATLAB `[B, A] = ctf(d)` and
 * `[B, A, sv] = ctf(d)`.
 *
 * A filter that is stored as second-order sections gives one row per section. A filter that is
 * stored as `(b, a)` gives one section.
 *
 * @param d - Digital filter object (from `digitalFilter`, `designfilt` or {@link cascade})
 * @param opts - `{ separateScaleValues: true }` for the three-output form
 * @returns `{ B, A }`, or `{ B, A, g }` with `L + 1` scale values
 */
export function ctf(
  d: DigitalFilter,
  opts: CtfOptions & { separateScaleValues: true }
): ScaledCtfSections<number[]>;
export function ctf(d: DigitalFilter, opts?: CtfOptions): CtfSections;
export function ctf(
  d: DigitalFilter,
  opts: CtfOptions = {}
): CtfSections | ScaledCtfSections<number[]> {
  if (!(d instanceof DigitalFilter)) {
    throw new TypeError('ctf: expected a DigitalFilter object');
  }
  const sections: CtfSections =
    d.sos !== undefined ? sos2ctf(d.sos) : { B: [d.b.slice()], A: [d.a.slice()] };
  if (opts.separateScaleValues !== true) return sections;
  const g: number[] = [];
  const B = sections.B.map((row) => {
    const lead = row.find((v) => v !== 0) ?? 1;
    g.push(lead);
    return row.map((v) => v / lead);
  });
  g.push(1);
  return { B, A: sections.A, g };
}

/**
 * Zeros, poles and gain of a cascaded transfer function, matching MATLAB
 * `[z, p, k] = ctf2zp(B, A)`.
 *
 * Zeros and poles that a section has at the origin only because of trailing zero coefficients
 * cancel, so `[1, 2, 0] / [1, 0.5, 0]` gives one zero and one pole.
 *
 * @param first - Numerator coefficients, one row per section, or a `{ B, A, g }` cascade
 * @param A - Denominator coefficients, one row per section
 * @param g - Optional overall gain, or `L + 1` scale values
 * @returns `{ z, p, k }`
 */
export function ctf2zp(sys: CtfInput): ZpkFilter;
export function ctf2zp(B: CtfInput['B'], A: CtfInput['A'], g?: CtfScale): ZpkFilter;
export function ctf2zp(
  first: CtfInput | CtfInput['B'],
  A?: CtfInput['A'],
  g?: CtfScale
): ZpkFilter {
  const sys = readCtf('ctf2zp', ctfArgs('ctf2zp', first, A, g));
  const z: Complex[] = [];
  const p: Complex[] = [];
  let k = 1;
  sys.B.forEach((b, i) => {
    const lengthOf = (c: readonly number[]): number => {
      let n = c.length;
      while (n > 1 && c[n - 1] === 0) n--;
      return n;
    };
    // Equal lengths turn the polynomials in z^-1 into polynomials in z.
    const n = Math.max(lengthOf(b), lengthOf(sys.A[i]));
    const pad = (c: readonly number[]): number[] => Array.from({ length: n }, (_, j) => c[j] ?? 0);
    z.push(...polyRootsAberth(pad(b)));
    p.push(...polyRootsAberth(pad(sys.A[i])));
    k *= (b.find((v) => v !== 0) ?? 0) / sys.A[i][0];
  });
  return { z, p, k };
}

function ctfArgs(
  fn: string,
  first: CtfInput | CtfInput['B'],
  A: CtfInput['A'] | undefined,
  g?: CtfScale
): CtfInput {
  if (isCtfInput(first)) return first;
  if (A === undefined) throw new TypeError(`${fn}: provide B and A, or a { B, A, g } object`);
  return { B: first, A, g };
}

/**
 * Convert zeros, poles and gain to a cascaded transfer function, matching MATLAB
 * `[B, A] = zp2ctf(z, p, k)` and its `SectionOrder` option.
 *
 * The zeros and poles are paired as in `zpk2sos`, and `sectionOrder / 2` consecutive
 * second-order sections form one section. By default the gain is spread evenly over the
 * sections; `{ separateGain: true }` returns it as `g`.
 *
 * @param z - Zeros, complex zeros in conjugate pairs (at most as many as poles)
 * @param p - Poles, complex poles in conjugate pairs
 * @param k - Gain (default `1`)
 * @param opts - `{ sectionOrder?, separateGain? }`
 * @returns `{ B, A }` with `sectionOrder + 1` columns, or `{ B, A, g }`
 */
export function zp2ctf(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number | undefined,
  opts: Zp2CtfOptions & { separateGain: true }
): ScaledCtfSections<number>;
export function zp2ctf(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k?: number,
  opts?: Zp2CtfOptions
): CtfSections;
export function zp2ctf(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k = 1,
  opts: Zp2CtfOptions = {}
): CtfSections | ScaledCtfSections<number> {
  const sys = coerceZpk('zp2ctf', z, p, k);
  const order = opts.sectionOrder ?? 2;
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 2 || order % 2 !== 0) {
    throw new RangeError(
      `zp2ctf: sectionOrder must be a positive even integer (got ${String(order)})`
    );
  }
  if (sys.z.length > sys.p.length) {
    throw new RangeError('zp2ctf: more zeros than poles (improper transfer function)');
  }
  const sos = sys.p.length === 0 ? [[1, 0, 0, 1, 0, 0]] : zpk2sosNearest(sys.z, sys.p, 1, false);
  const per = order / 2;
  const B: number[][] = [];
  const A: number[][] = [];
  for (let i = 0; i < sos.length; i += per) {
    let b = [1];
    let a = [1];
    for (const row of sos.slice(i, i + per)) {
      b = realPolyMul(b, row.slice(0, 3));
      a = realPolyMul(a, row.slice(3));
    }
    const pad = (c: number[]): number[] =>
      Array.from({ length: order + 1 }, (_, j) => (j < c.length ? c[j] : 0));
    B.push(pad(b));
    A.push(pad(a));
  }
  if (opts.separateGain === true) return { B, A, g: sys.k };
  return { B: applyScale('zp2ctf', B, sys.k), A };
}

/**
 * Filter a signal with a cascaded transfer function, matching MATLAB `y = ctffilt(B, A, x)`,
 * `y = ctffilt({B, A, g}, x)` and `[y, zf] = ctffilt(___, zi)`.
 *
 * Each section is a direct-form II transposed filter, and the output of one section is the input
 * of the next. The default `axis` is the last one, as in {@link lfilter}; MATLAB filters a matrix
 * along its columns, which is `{ axis: 0 }`.
 *
 * @param first - Numerator coefficients `B`, one row per section, or a `{ B, A, g }` cascade
 * @param second - Denominator coefficients `A`, one row per section; the signal for a cascade
 * @param third - Real signal `x`, 1-D or 2-D; the options for a cascade
 * @param fourth - `{ zi?, axis? }`; a `zi` (one state per section) needs a 1-D signal
 * @returns The filtered signal, or `{ y, zf }` when `zi` is given
 */
export function ctffilt(
  sys: CtfInput,
  x: Vec,
  opts: CtffiltOptions & { zi: readonly (readonly number[])[] }
): CtffiltStateResult;
export function ctffilt(sys: CtfInput, x: Vec, opts?: CtffiltOptions): number[];
export function ctffilt(sys: CtfInput, x: number[][], opts?: CtffiltOptions): number[][];
export function ctffilt(
  B: number[][],
  A: number[][],
  x: Vec,
  opts: CtffiltOptions & { zi: readonly (readonly number[])[] }
): CtffiltStateResult;
export function ctffilt(B: number[][], A: number[][], x: Vec, opts?: CtffiltOptions): number[];
export function ctffilt(
  B: number[][],
  A: number[][],
  x: number[][],
  opts?: CtffiltOptions
): number[][];
export function ctffilt(
  first: CtfInput | number[][],
  second: number[][] | Vec,
  third?: Vec | number[][] | CtffiltOptions,
  fourth?: CtffiltOptions
): number[] | number[][] | CtffiltStateResult {
  let input: CtfInput;
  let x: unknown;
  let opts: CtffiltOptions;
  if (isCtfInput(first)) {
    input = first;
    x = second;
    opts = (third ?? {}) as CtffiltOptions;
  } else {
    input = { B: first, A: second as number[][] };
    x = third;
    opts = fourth ?? {};
  }
  const sys = readCtf('ctffilt', input);
  if (Array.isArray(x) && Array.isArray(x[0])) {
    if (opts.zi !== undefined) {
      throw new RangeError('ctffilt: zi is supported for a 1-D signal only');
    }
    let y = x as number[][];
    for (let i = 0; i < sys.B.length; i++) {
      y = lfilter(sys.B[i], sys.A[i], y, { axis: opts.axis ?? -1 });
    }
    return y;
  }
  if (opts.axis !== undefined && opts.axis !== 0 && opts.axis !== -1) {
    throw new RangeError(`ctffilt: axis ${opts.axis} is out of range for a 1-D signal`);
  }
  let y = numberVector('ctffilt', x);
  if (opts.zi === undefined) {
    for (let i = 0; i < sys.B.length; i++) y = lfilter(sys.B[i], sys.A[i], y);
    return y;
  }
  if (!Array.isArray(opts.zi) || opts.zi.length !== sys.B.length) {
    throw new RangeError(`ctffilt: zi must have one state per section (${sys.B.length})`);
  }
  const zf: number[][] = [];
  for (let i = 0; i < sys.B.length; i++) {
    const res = lfilter(sys.B[i], sys.A[i], y, { zi: numberVector('ctffilt', opts.zi[i]) });
    y = res.y;
    zf.push(res.zf);
  }
  return { y, zf };
}

/**
 * Connect digital filters in series, matching MATLAB `dc = cascade(d1, ..., dn)`.
 *
 * The result is a {@link DigitalFilter}. It keeps second-order sections when every filter has
 * sections or is of order two or less. Otherwise the `(b, a)` polynomials are multiplied.
 *
 * @param args - Two or more filters, then optionally `{ sampleRate? }`
 * @returns The cascade as one digital filter
 * @throws RangeError if the filters have different sample rates and `sampleRate` is `'auto'`
 * @example
 * cascade(digitalFilter({ b: [1, 1] }), digitalFilter({ b: [1, -1] })).filter([1, 0, 0]); // [1, 0, -1]
 */
export function cascade(
  ...args: [...DigitalFilter[], DigitalFilter | CascadeOptions]
): DigitalFilter {
  const last = args[args.length - 1];
  const hasOptions = args.length > 0 && !(last instanceof DigitalFilter);
  const opts: CascadeOptions = last instanceof DigitalFilter ? {} : (last ?? {});
  if (hasOptions && (typeof last !== 'object' || last === null)) {
    throw new TypeError('cascade: expected DigitalFilter objects');
  }
  const filters: DigitalFilter[] = [];
  for (const f of hasOptions ? args.slice(0, -1) : args) {
    if (!(f instanceof DigitalFilter)) {
      throw new TypeError('cascade: expected DigitalFilter objects');
    }
    filters.push(f);
  }
  if (filters.length < 2) throw new RangeError('cascade: at least two filters are required');

  const rate = opts.sampleRate ?? 'auto';
  let sampleRate: number | undefined;
  if (rate === 'auto') {
    sampleRate = filters[0].sampleRate;
    if (filters.some((f) => f.sampleRate !== sampleRate)) {
      throw new RangeError(
        "cascade: the filters have different sample rates; set sampleRate to a number or 'normalized'"
      );
    }
  } else if (typeof rate === 'number') {
    if (!Number.isFinite(rate) || rate <= 0) {
      throw new RangeError(`cascade: sampleRate must be positive and finite (got ${rate})`);
    }
    sampleRate = rate;
  } else if (rate !== 'normalized') {
    const message = `cascade: sampleRate must be a number, 'auto' or 'normalized' (got ${String(rate)})`;
    throw typeof rate === 'string' ? new RangeError(message) : new TypeError(message);
  }

  const asRow = (c: readonly number[]): number[] => [c[0] ?? 0, c[1] ?? 0, c[2] ?? 0];
  const labels = { sampleRate, responseType: 'cascade', designMethod: 'cascade' };
  if (filters.every((f) => f.sos !== undefined || (f.b.length <= 3 && f.a.length <= 3))) {
    const sos = filters.flatMap((f) => f.sos ?? [[...asRow(f.b), ...asRow(f.a)]]);
    return new DigitalFilter({ sos, ...labels });
  }
  const product = (pick: (f: DigitalFilter) => RealVec): number[] =>
    filters.reduce<number[]>((acc, f) => realPolyMul(acc, Array.from(pick(f))), [1]);
  return new DigitalFilter({ b: product((f) => f.b), a: product((f) => f.a), ...labels });
}
