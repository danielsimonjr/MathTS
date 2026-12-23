/**
 * SciPy names of the Kelvin functions `ker`, `kei` and their derivatives, and the zeros of the
 * Kelvin functions (`scipy.special` `ker_zeros`, `kei_zeros`, `kerp_zeros`, `keip_zeros`,
 * `kelvin_zeros`).
 *
 * @packageDocumentation
 */

import { besselJeCx, besselKeCx, cxMul, type Cx } from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { mapReal, integerArgument, type RealInput, type RealResult } from '../elementwise-args.js';
import { scanZeros } from '../zero-scan.js';
import { kelvinKei, kelvinKeip, kelvinKer, kelvinKerp } from './polylog-struve-kelvin-barnes.js';

/** Largest number of zeros per call. */
const MAX_KELVIN_ZEROS = 100_000;

/** Zeros of one Kelvin function are about √2 π apart; the least distance is above 4. */
const SCAN_STEP = 1;
/** Below the least positive zero (1.7185, of `ker`) of all eight functions. */
const SCAN_START = 0.5;

/**
 * Kelvin function `ker(x)` of order 0 (`scipy.special.ker`); {@link kelvinKer} has an order
 * argument.
 *
 * @param x - Real argument, or an array of them (`Infinity` at 0, NaN below 0)
 * @returns `ker(x)` in the shape of `x`
 * @example
 * ker(1) // 0.2867062087283162
 */
export function ker<T extends RealInput>(x: T): RealResult<T> {
  return mapReal('ker', x, (v) => kelvinKer(v));
}

/**
 * Kelvin function `kei(x)` of order 0 (`scipy.special.kei`); {@link kelvinKei} has an order
 * argument.
 *
 * @param x - Real argument, or an array of them (`-π/4` at 0, NaN below 0)
 * @returns `kei(x)` in the shape of `x`
 * @example
 * kei(1) // -0.4949946365187199
 */
export function kei<T extends RealInput>(x: T): RealResult<T> {
  return mapReal('kei', x, (v) => kelvinKei(v));
}

/**
 * Derivative `ker'(x)` of the Kelvin function of order 0 (`scipy.special.kerp`).
 *
 * @param x - Real argument, or an array of them (`-Infinity` at 0, NaN below 0)
 * @returns `ker'(x)` in the shape of `x`
 */
export function kerp<T extends RealInput>(x: T): RealResult<T> {
  return mapReal('kerp', x, (v) => kelvinKerp(v));
}

/**
 * Derivative `kei'(x)` of the Kelvin function of order 0 (`scipy.special.keip`).
 *
 * @param x - Real argument, or an array of them (0 at 0, NaN below 0)
 * @returns `kei'(x)` in the shape of `x`
 */
export function keip<T extends RealInput>(x: T): RealResult<T> {
  return mapReal('keip', x, (v) => kelvinKeip(v));
}

/**
 * `exp(-x/√2) (ber + i bei)` for `n` 0, or of the derivatives for `n` 1. The scale keeps the
 * value in the double range at every `x` and does not move the zeros.
 */
function scaledBe(n: 0 | 1, x: number): Cx {
  const u = x * Math.SQRT1_2;
  const j = besselJeCx({ re: n, im: 0 }, { re: -u, im: u });
  // J'_0 = -J_1, and d/dx brings down e^{3πi/4}.
  return n === 0 ? j : cxMul({ re: Math.SQRT1_2, im: -Math.SQRT1_2 }, j);
}

/** `exp(x/√2) (ker + i kei)` for `n` 0, or of the derivatives for `n` 1. */
function scaledKe(n: 0 | 1, x: number): Cx {
  const u = x * Math.SQRT1_2;
  const k = besselKeCx({ re: n, im: 0 }, { re: u, im: u });
  // Remove the phase e^{iu} of the scale e^{z}; K'_0 = -K_1, and d/dx brings down e^{πi/4}.
  const phase = n === 0 ? -u : -u + (5 * Math.PI) / 4;
  return cxMul({ re: Math.cos(phase), im: Math.sin(phase) }, k);
}

/** The eight Kelvin functions of order 0, each with a positive scale factor. */
const SCALED_KELVIN = {
  ber: (x: number): number => scaledBe(0, x).re,
  bei: (x: number): number => scaledBe(0, x).im,
  ker: (x: number): number => scaledKe(0, x).re,
  kei: (x: number): number => scaledKe(0, x).im,
  berp: (x: number): number => scaledBe(1, x).re,
  beip: (x: number): number => scaledBe(1, x).im,
  kerp: (x: number): number => scaledKe(1, x).re,
  keip: (x: number): number => scaledKe(1, x).im,
} as const;

/** The first `nt` positive zeros of one Kelvin function. */
function kelvinZeroList(kind: keyof typeof SCALED_KELVIN, nt: number): number[] {
  return scanZeros(SCALED_KELVIN[kind], SCAN_START, SCAN_STEP, (zeros) => zeros.length >= nt);
}

/** Validate a zero count. */
function zeroCount(fn: string, nt: unknown): number {
  const count = integerArgument(fn, 'nt', nt, 1);
  assertLoopOrder(fn, 'nt', count, MAX_KELVIN_ZEROS);
  return count;
}

/**
 * First `nt` positive zeros of the Kelvin function `ker` (`scipy.special.ker_zeros`).
 *
 * @param nt - Number of zeros, an integer >= 1
 * @returns The zeros in increasing order
 * @example
 * kerZeros(2) // [1.718542959623232, 6.127279134969614]
 */
export function kerZeros(nt: number): number[] {
  return kelvinZeroList('ker', zeroCount('kerZeros', nt));
}

/**
 * First `nt` positive zeros of the Kelvin function `kei` (`scipy.special.kei_zeros`).
 *
 * @param nt - Number of zeros, an integer >= 1
 * @returns The zeros in increasing order
 */
export function keiZeros(nt: number): number[] {
  return kelvinZeroList('kei', zeroCount('keiZeros', nt));
}

/**
 * First `nt` positive zeros of the derivative `ker'` (`scipy.special.kerp_zeros`).
 *
 * @param nt - Number of zeros, an integer >= 1
 * @returns The zeros in increasing order
 */
export function kerpZeros(nt: number): number[] {
  return kelvinZeroList('kerp', zeroCount('kerpZeros', nt));
}

/**
 * First `nt` positive zeros of the derivative `kei'` (`scipy.special.keip_zeros`).
 * The zero of `kei'` at the origin is not included.
 *
 * @param nt - Number of zeros, an integer >= 1
 * @returns The zeros in increasing order
 */
export function keipZeros(nt: number): number[] {
  return kelvinZeroList('keip', zeroCount('keipZeros', nt));
}

/** The zeros of the eight Kelvin functions of order 0, in the order of the scipy tuple. */
export interface KelvinZeros {
  /** Zeros of `ber`. */
  readonly ber: number[];
  /** Zeros of `bei`. */
  readonly bei: number[];
  /** Zeros of `ker`. */
  readonly ker: number[];
  /** Zeros of `kei`. */
  readonly kei: number[];
  /** Zeros of `ber'`. */
  readonly berp: number[];
  /** Zeros of `bei'`. */
  readonly beip: number[];
  /** Zeros of `ker'`. */
  readonly kerp: number[];
  /** Zeros of `kei'`. */
  readonly keip: number[];
}

/**
 * First `nt` positive zeros of all eight Kelvin functions of order 0
 * (`scipy.special.kelvin_zeros`, which returns the lists as a tuple in the same order).
 *
 * @param nt - Number of zeros of each function, an integer >= 1
 * @returns One list per function
 */
export function kelvinZeros(nt: number): KelvinZeros {
  const count = zeroCount('kelvinZeros', nt);
  return {
    ber: kelvinZeroList('ber', count),
    bei: kelvinZeroList('bei', count),
    ker: kelvinZeroList('ker', count),
    kei: kelvinZeroList('kei', count),
    berp: kelvinZeroList('berp', count),
    beip: kelvinZeroList('beip', count),
    kerp: kelvinZeroList('kerp', count),
    keip: kelvinZeroList('keip', count),
  };
}
