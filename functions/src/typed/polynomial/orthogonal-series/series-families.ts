/**
 * The polynomial families of the series kernel. A family is data: its three-term recurrence and
 * the antiderivative of a basis polynomial in the same basis. `series-kernel.ts` derives every
 * operation from these two.
 *
 * @packageDocumentation
 */

/**
 * Coefficients of the three-term recurrence `d·P_{k+1}(x) = (a·x + b)·P_k(x) - c·P_{k-1}(x)`
 * with `P_{-1} = 0` and `P_0 = 1`.
 */
export interface SeriesRecurrence {
  /** Factor of `x·P_k`. */
  readonly a: number;
  /** Factor of `P_k`. */
  readonly b: number;
  /** Factor of `P_{k-1}`. */
  readonly c: number;
  /** Factor of `P_{k+1}`. */
  readonly d: number;
}

/**
 * Antiderivative of `P_k`, up to a constant:
 * `∫P_k = P_{k+1}/up + same·P_k + P_{k-1}/down`. An infinite `down` means that the term is
 * absent. For `k = 1` the term is a constant and also absent.
 */
export interface SeriesAntiderivative {
  /** Divisor of the `P_{k+1}` term. */
  readonly up: number;
  /** Factor of the `P_k` term. */
  readonly same: number;
  /** Divisor of the `P_{k-1}` term. */
  readonly down: number;
}

/** A polynomial family `P_0, P_1, ...` with `P_0 = 1` and `deg P_k = k`. */
export interface SeriesFamily {
  /** Symbol of the basis polynomials in the text form of a series; empty for powers of `x`. */
  readonly symbol: string;
  /** Default domain and window of a series, as in `numpy.polynomial`. */
  readonly domain: readonly [number, number];
  /** Recurrence coefficients of step `k >= 0`. */
  recurrence(k: number): SeriesRecurrence;
  /** Antiderivative of `P_k` for `k >= 0`. */
  antiderivative(k: number): SeriesAntiderivative;
  /** Product of two real series, for a family with a direct product formula. */
  product?(p: readonly number[], q: readonly number[]): number[];
}

/** Powers `x^k`. */
export const POWER_FAMILY: SeriesFamily = {
  symbol: '',
  domain: [-1, 1],
  recurrence: () => ({ a: 1, b: 0, c: 0, d: 1 }),
  antiderivative: (k) => ({ up: k + 1, same: 0, down: Infinity }),
};

/** Chebyshev polynomials of the first kind: `T_{k+1} = 2x·T_k - T_{k-1}`. */
export const CHEBYSHEV_FAMILY: SeriesFamily = {
  symbol: 'T',
  domain: [-1, 1],
  recurrence: (k) => (k === 0 ? { a: 1, b: 0, c: 0, d: 1 } : { a: 2, b: 0, c: 1, d: 1 }),
  antiderivative: (k) => ({
    up: k === 0 ? 1 : 2 * (k + 1),
    same: 0,
    down: k < 2 ? Infinity : -2 * (k - 1),
  }),
  // T_m·T_n = (T_{m+n} + T_{|m-n|}) / 2
  product: (p, q) => {
    const out = new Array<number>(p.length + q.length - 1).fill(0);
    for (let m = 0; m < p.length; m++) {
      for (let n = 0; n < q.length; n++) {
        const half = (p[m] * q[n]) / 2;
        out[m + n] += half;
        out[Math.abs(m - n)] += half;
      }
    }
    return out;
  },
};

/** Legendre polynomials: `(k+1)·P_{k+1} = (2k+1)x·P_k - k·P_{k-1}`. */
export const LEGENDRE_FAMILY: SeriesFamily = {
  symbol: 'P',
  domain: [-1, 1],
  recurrence: (k) => ({ a: 2 * k + 1, b: 0, c: k, d: k + 1 }),
  antiderivative: (k) => ({
    up: 2 * k + 1,
    same: 0,
    down: k < 2 ? Infinity : -(2 * k + 1),
  }),
};

/** Laguerre polynomials: `(k+1)·L_{k+1} = (2k+1-x)·L_k - k·L_{k-1}`. */
export const LAGUERRE_FAMILY: SeriesFamily = {
  symbol: 'L',
  domain: [0, 1],
  recurrence: (k) => ({ a: -1, b: 2 * k + 1, c: k, d: k + 1 }),
  antiderivative: () => ({ up: -1, same: 1, down: Infinity }),
};

/** Physicists' Hermite polynomials: `H_{k+1} = 2x·H_k - 2k·H_{k-1}`. */
export const HERMITE_FAMILY: SeriesFamily = {
  symbol: 'H',
  domain: [-1, 1],
  recurrence: (k) => ({ a: 2, b: 0, c: 2 * k, d: 1 }),
  antiderivative: (k) => ({ up: 2 * (k + 1), same: 0, down: Infinity }),
};

/** Probabilists' Hermite polynomials: `He_{k+1} = x·He_k - k·He_{k-1}`. */
export const HERMITE_E_FAMILY: SeriesFamily = {
  symbol: 'He',
  domain: [-1, 1],
  recurrence: (k) => ({ a: 1, b: 0, c: k, d: 1 }),
  antiderivative: (k) => ({ up: k + 1, same: 0, down: Infinity }),
};
