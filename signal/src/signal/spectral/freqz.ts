import { factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import type { Matrix, Complex } from '../../shared/types.js';
import { assertAllocSize, collectionSize } from '@danielsimonjr/mathts-matrix/internal';

interface FreqzDependencies {
  typed: TypedFunction;
  add: TypedFunction;
  multiply: TypedFunction;
  Complex: new (re: number, im: number) => Complex;
  divide: TypedFunction;
  matrix: (data: unknown) => Matrix;
}

const name = 'freqz';

const dependencies = ['typed', 'add', 'multiply', 'Complex', 'divide', 'matrix'];

/**
 * Frequency response result.
 */
export interface FrequencyResponse {
  /** Complex frequency response values. */
  h: Complex[] | Matrix;
  /** Frequencies at which `h` was computed (rad/sample, or Hz when `fs` is provided). */
  w: number[] | Matrix;
}

/** Options for {@link freqz}, matching `scipy.signal.freqz` and MATLAB `freqz`. */
export interface FreqzOptions {
  /** Number of frequency points (default `512`) or explicit frequency vector. */
  worN?: number | FrequencyVector;
  /** When `true` (or `'whole'`), compute from `0` to `2*pi` (or `fs`); default `false` (`0` to `pi`). */
  whole?: boolean | 'whole' | 'half';
  /** Sampling frequency in Hz (default `2*pi`, returning rad/sample). */
  fs?: number;
  /** Include the endpoint `pi` (or `2*pi` when `whole`) in the generated grid (default `false`). */
  includeNyquist?: boolean;
}

type FrequencyVector = number[] | Float64Array | Matrix | { toArray(): unknown[] };

/** Call signatures of `freqz`. */
interface FreqzOverloads {
  (b: FrequencyVector, a?: FrequencyVector): FrequencyResponse;
  (
    b: FrequencyVector,
    a: FrequencyVector,
    wOrOpts?: FrequencyVector | number | FreqzOptions | 'whole' | 'half',
    wholeOrFsOrOpts?: boolean | 'whole' | 'half' | number | FreqzOptions,
    fs?: number
  ): FrequencyResponse;
}

/** `freqz` with its precise call signatures; still a `TypedFunction`. */
export type FreqzFunction = FreqzOverloads & TypedFunction;

export const createFreqz = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, add, multiply, Complex, divide, matrix }: FreqzDependencies): FreqzFunction => {
    /**
     * Calculates the frequency response of a digital filter `H(e^{jw}) = B(e^{jw}) / A(e^{jw})`.
     *
     * Supports MathJS / SciPy / MATLAB call forms:
     * - `freqz(b, a)` — 512 points in `[0, pi)`
     * - `freqz(b, a, n)` — `n` points in `[0, pi)`
     * - `freqz(b, a, w)` — evaluate at explicit angular frequencies `w` (rad/sample)
     * - `freqz(b, a, n, 'whole')` — `n` points in `[0, 2*pi)`
     * - `freqz(b, a, n, fs)` / `freqz(b, a, w, fs)` — frequencies in Hz for sample rate `fs`
     * - `freqz(b, a, n, 'whole', fs)` — full-circle response in Hz
     * - `freqz(b, a, { worN?, whole?, fs?, includeNyquist? })` — options object
     */
    const mkComplex = (re: number, im: number): Complex => new Complex(re, im) as Complex;

    const vector = 'Array | Matrix';
    const freqz = typed(name, {
      [`${vector}, ${vector}`]: (b: FrequencyVector, a: FrequencyVector) => response(b, a),
      [`${vector}, ${vector}, number`]: (b: FrequencyVector, a: FrequencyVector, count: number) =>
        response(b, a, Number(count)),
      [`${vector}, ${vector}, ${vector}`]: (
        b: FrequencyVector,
        a: FrequencyVector,
        w: FrequencyVector
      ) => response(b, a, w),
      [`${vector}, ${vector}, string`]: (b: FrequencyVector, a: FrequencyVector, range: string) =>
        responseExtended(b, a, undefined, range),
      [`${vector}, ${vector}, Object`]: (
        b: FrequencyVector,
        a: FrequencyVector,
        opts: FreqzOptions
      ) => responseExtended(b, a, undefined, opts),
      [`${vector}, ${vector}, number | ${vector}, string | number | boolean | Object`]: (
        b: FrequencyVector,
        a: FrequencyVector,
        worN: number | FrequencyVector,
        arg4: string | number | boolean | FreqzOptions
      ) => responseExtended(b, a, worN, arg4),
      [`${vector}, ${vector}, number | ${vector}, string | boolean, number`]: (
        b: FrequencyVector,
        a: FrequencyVector,
        worN: number | FrequencyVector,
        wholeArg: string | boolean,
        fs: number
      ) => responseExtended(b, a, worN, wholeArg, fs),
    }) as FreqzFunction;
    return freqz;

    function parseWholeFlag(value: unknown): boolean {
      if (value === true || value === 'whole') return true;
      if (value === false || value === 'half' || value === undefined) return false;
      throw new TypeError(
        `freqz: whole must be boolean, 'whole', or 'half' (got ${JSON.stringify(value)})`
      );
    }

    function responseExtended(
      b: FrequencyVector,
      a: FrequencyVector,
      worNIn?: number | FrequencyVector,
      arg4?: string | number | boolean | FreqzOptions,
      fsArg?: number
    ): FrequencyResponse {
      let worN = worNIn;
      let whole = false;
      let fs = fsArg;
      let includeNyquist = false;

      if (typeof arg4 === 'object' && arg4 !== null) {
        if (arg4.worN !== undefined) worN = arg4.worN;
        if (arg4.whole !== undefined) whole = parseWholeFlag(arg4.whole);
        if (arg4.fs !== undefined) fs = arg4.fs;
        if (arg4.includeNyquist !== undefined) includeNyquist = arg4.includeNyquist;
      } else if (typeof arg4 === 'number') {
        fs = arg4;
      } else if (arg4 !== undefined) {
        whole = parseWholeFlag(arg4);
      }

      if (fs !== undefined && (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0))) {
        throw new RangeError(`freqz: fs must be a positive finite number (got ${fs})`);
      }

      const bArr = vectorEntries('b', b);
      const aArr = vectorEntries('a', a);
      const last = whole ? 2 * Math.PI : Math.PI;

      let omega: number[];
      let wOut: number[];
      if (worN === undefined) {
        omega = createBins(512, last, includeNyquist);
        wOut = fs === undefined ? omega : omega.map((v) => (v * fs) / (2 * Math.PI));
      } else if (typeof worN === 'number') {
        if (!Number.isInteger(worN) || worN < 0) {
          throw new RangeError('w must be a positive number');
        }
        assertAllocSize('freqz', [worN, 8]);
        omega = createBins(worN, last, includeNyquist);
        wOut = fs === undefined ? omega : omega.map((v) => (v * fs) / (2 * Math.PI));
      } else {
        const rawW = vectorEntries('w', worN);
        wOut = rawW;
        omega = fs === undefined ? rawW : rawW.map((f) => (2 * Math.PI * f) / fs);
      }

      const { h } = _freqz(bArr, aArr, omega);
      const hasMatrix =
        !Array.isArray(b) ||
        !Array.isArray(a) ||
        (worN !== undefined && typeof worN !== 'number' && !Array.isArray(worN));
      if (!hasMatrix) return { h, w: wOut };
      return { h: matrix(h), w: matrix(wOut) };
    }

    function response(
      b: FrequencyVector,
      a: FrequencyVector,
      frequencies?: number | FrequencyVector
    ): FrequencyResponse {
      let bins: number[];
      if (frequencies === undefined) {
        bins = createBins(512, Math.PI, false);
      } else if (typeof frequencies === 'number') {
        if (frequencies < 0) throw new Error('w must be a positive number');
        assertAllocSize('freqz', [frequencies, 8]);
        bins = createBins(frequencies, Math.PI, false);
      } else {
        bins = vectorEntries('w', frequencies);
      }
      const { h, w } = _freqz(vectorEntries('b', b), vectorEntries('a', a), bins);
      const hasMatrix =
        !Array.isArray(b) ||
        !Array.isArray(a) ||
        (frequencies !== undefined &&
          typeof frequencies !== 'number' &&
          !Array.isArray(frequencies));
      if (!hasMatrix) return { h, w };
      // Preserve field order for consumers that format or serialize the default-grid response.
      return frequencies === undefined
        ? { w: matrix(w), h: matrix(h) }
        : { h: matrix(h), w: matrix(w) };
    }

    function assertVector(label: string, x: unknown): void {
      const size = collectionSize(x);
      if (size.length !== 1) {
        throw new RangeError(`freqz: ${label} must be a vector (size: [${size.join(', ')}])`);
      }
    }

    function vectorEntries(label: string, x: FrequencyVector): number[] {
      assertVector(label, x);
      if (Array.isArray(x)) return x;
      if (x instanceof Float64Array) return Array.from(x);
      return x.toArray() as number[];
    }

    function _freqz(b: number[], a: number[], w: number[]): { h: Complex[]; w: number[] } {
      const num: Complex[] = [];
      const den: Complex[] = [];

      for (let i = 0; i < w.length; i++) {
        let sumNum: Complex = mkComplex(0, 0) as Complex;
        let sumDen: Complex = mkComplex(0, 0) as Complex;

        for (let j = 0; j < b.length; j++) {
          sumNum = add(
            sumNum,
            multiply(b[j], mkComplex(Math.cos(-j * w[i]), Math.sin(-j * w[i])))
          ) as Complex;
        }

        for (let j = 0; j < a.length; j++) {
          sumDen = add(
            sumDen,
            multiply(a[j], mkComplex(Math.cos(-j * w[i]), Math.sin(-j * w[i])))
          ) as Complex;
        }

        num.push(sumNum);
        den.push(sumDen);
      }

      const h: Complex[] = [];
      for (let i = 0; i < num.length; i++) {
        h.push(divide(num[i], den[i]) as Complex);
      }

      return { h, w };
    }

    function createBins(n: number, last: number, includeEndpoint: boolean): number[] {
      if (n === 0) return [];
      const denom = includeEndpoint && n > 1 ? n - 1 : n;
      const bins: number[] = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        bins[i] = (i / denom) * last;
      }
      return bins;
    }
  }
);
