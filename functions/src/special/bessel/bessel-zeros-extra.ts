/**
 * Zeros of the integer-order Bessel functions and of their derivatives
 * (`scipy.special` `jnp_zeros`, `jnyn_zeros`, `jnjnp_zeros`).
 *
 * All four functions `J_n`, `J'_n`, `Y_n`, `Y'_n` have their first positive zero above `n`, and
 * two zeros of one function are more than 3 apart (DLMF 10.21). So a scan with step 1 from
 * `x = n` finds every zero, for each order, without an asymptotic guess.
 *
 * @packageDocumentation
 */

import { besselJScalar, besselYScalar } from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { integerArgument } from '../elementwise-args.js';
import { scanZeros } from '../zero-scan.js';

/** Largest number of zeros per call (each zero costs about 10 Bessel evaluations). */
const MAX_ZEROS = 100_000;
/** Largest number of zeros of a `jnjnpZeros` call, which scans about `2 sqrt(nt)` orders. */
const MAX_MIXED_ZEROS = 20_000;
/** Largest order. */
const MAX_ORDER = 1_000_000;

/** Start of the scan for order 0, below the first zero 0.8936 (of `Y_0`) of all four functions. */
const SCAN_START = 0.1;

/** `J'_n(x)` for an integer `n >= 0`. */
function jPrime(n: number, x: number): number {
  if (n === 0) return -besselJScalar(1, x);
  return 0.5 * (besselJScalar(n - 1, x) - besselJScalar(n + 1, x));
}

/** `Y'_n(x)` for an integer `n >= 0`. */
function yPrime(n: number, x: number): number {
  if (n === 0) return -besselYScalar(1, x);
  return 0.5 * (besselYScalar(n - 1, x) - besselYScalar(n + 1, x));
}

/** The first `nt` zeros of `f` above the order `n`. */
function firstZeros(f: (x: number) => number, n: number, nt: number): number[] {
  return scanZeros(f, Math.max(n, SCAN_START), 1, (zeros) => zeros.length >= nt);
}

/** Validate `(n, nt)`; a negative integer order has the zeros of its absolute value. */
function zeroArgs(fn: string, n: unknown, nt: unknown): [number, number] {
  const order = Math.abs(integerArgument(fn, 'n', n, -MAX_ORDER));
  const count = integerArgument(fn, 'nt', nt, 1);
  assertLoopOrder(fn, 'n', order, MAX_ORDER);
  assertLoopOrder(fn, 'nt', count, MAX_ZEROS);
  return [order, count];
}

/**
 * First `nt` positive zeros of the derivative `J'_n(x)` (`scipy.special.jnp_zeros`).
 * The zero of `J'_0` at `x = 0` is not included.
 *
 * @param n - Integer order
 * @param nt - Number of zeros, an integer >= 1
 * @returns The zeros in increasing order
 * @example
 * jnpZeros(1, 2) // [1.8411837813406593, 5.331442773525033]
 */
export function jnpZeros(n: number, nt: number): number[] {
  const [order, count] = zeroArgs('jnpZeros', n, nt);
  return firstZeros((x) => jPrime(order, x), order, count);
}

/** The zeros that {@link jnynZeros} returns. */
export interface JnynZeros {
  /** Zeros of `J_n`. */
  readonly jn: number[];
  /** Zeros of `J'_n`. */
  readonly jnp: number[];
  /** Zeros of `Y_n`. */
  readonly yn: number[];
  /** Zeros of `Y'_n`. */
  readonly ynp: number[];
}

/**
 * First `nt` positive zeros of `J_n`, `J'_n`, `Y_n` and `Y'_n` (`scipy.special.jnyn_zeros`).
 *
 * @param n - Integer order
 * @param nt - Number of zeros of each function, an integer >= 1
 * @returns The four lists; scipy returns the tuple `(jn, jnp, yn, ynp)`
 */
export function jnynZeros(n: number, nt: number): JnynZeros {
  const [order, count] = zeroArgs('jnynZeros', n, nt);
  return {
    jn: firstZeros((x) => besselJScalar(order, x), order, count),
    jnp: firstZeros((x) => jPrime(order, x), order, count),
    yn: firstZeros((x) => besselYScalar(order, x), order, count),
    ynp: firstZeros((x) => yPrime(order, x), order, count),
  };
}

/** One zero of the merged list of {@link jnjnpZeros}. */
export interface JnjnpZeros {
  /** The zeros in increasing order. */
  readonly zo: number[];
  /** Order `n` of the function of each zero. */
  readonly n: number[];
  /** Serial number of each zero for its function (0 for the zero of `J'_0` at the origin). */
  readonly m: number[];
  /** 0 for a zero of `J_n` (TM mode), 1 for a zero of `J'_n` (TE mode). */
  readonly t: number[];
}

/**
 * The first `nt` zeros of all the functions `J_n` and `J'_n`, `n = 0, 1, 2, ...`, merged in
 * increasing order (`scipy.special.jnjnp_zeros`). These are the cutoff wave numbers of the
 * modes of a circular waveguide.
 *
 * The zero of `J'_0` at the origin counts as the first entry with serial number 0, as in scipy.
 * The equal zeros of `J_1` and `J'_0` are both listed, the `J_1` one (`t` = 0) after the other.
 *
 * @param nt - Number of zeros, an integer >= 1
 * @returns Four lists of length `nt`
 */
export function jnjnpZeros(nt: number): JnjnpZeros {
  const count = integerArgument('jnjnpZeros', 'nt', nt, 1);
  assertLoopOrder('jnjnpZeros', 'nt', count, MAX_MIXED_ZEROS);
  interface Entry {
    x: number;
    n: number;
    m: number;
    t: number;
  }
  // About x^2 / 4 zeros lie below x, so this bound is reached after at most a few enlargements.
  let bound = 2 * Math.sqrt(count) + 2;
  for (;;) {
    const entries: Entry[] = [{ x: 0, n: 0, m: 0, t: 1 }];
    for (let n = 0; n <= bound; n++) {
      const kinds = [(x: number) => besselJScalar(n, x), (x: number) => jPrime(n, x)];
      kinds.forEach((f, t) => {
        // J'_0 = -J_1 starts at 1 like J_1, so both scans give the shared zeros bit for bit.
        const start = n > 0 || t === 1 ? Math.max(n, 1) : SCAN_START;
        const zeros = scanZeros(f, start, 1, (_, x) => x >= bound);
        zeros.forEach((x, i) => {
          if (x <= bound) entries.push({ x, n, m: i + 1, t });
        });
      });
    }
    if (entries.length >= count) {
      entries.sort((a, b) => a.x - b.x || a.t - b.t);
      const first = entries.slice(0, count);
      return {
        zo: first.map((e) => e.x),
        n: first.map((e) => e.n),
        m: first.map((e) => e.m),
        t: first.map((e) => e.t),
      };
    }
    bound *= 1.3;
  }
}
