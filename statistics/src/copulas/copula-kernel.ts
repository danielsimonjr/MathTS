import { type f64 } from '../families/types.js';
import { type MvnCdfOptions } from '../families/multivariate-families/normal-orthant.js';

/** A copula: a distribution on the unit cube with uniform coordinates. */
export interface CopulaFunctions {
  /** Number of coordinates. */
  readonly dimension: number;
  /** `P(U_1 <= u_1, ..., U_d <= u_d)` for `u` in the closed unit cube. */
  cdf: (u: readonly f64[], options?: MvnCdfOptions) => f64;
  /** Log density in the open unit cube; absent for a copula without a density. */
  logpdf?: (u: readonly f64[]) => f64;
  /** One draw. */
  draw: (rng: () => number) => f64[];
  /** The copula of the coordinates `i` and `j`. */
  pair: (i: number, j: number) => CopulaFunctions;
}

/** Whether the point is in the open unit cube. */
export const isInOpenCube = (u: readonly f64[]): boolean => u.every((v) => v > 0 && v < 1);

/** The independence copula. */
export function productCopula(dimension: number): CopulaFunctions {
  return {
    dimension,
    cdf: (u) => u.reduce((acc, v) => acc * v, 1),
    logpdf: () => 0,
    draw: (rng) => Array.from({ length: dimension }, rng),
    pair: () => productCopula(2),
  };
}

/** The upper Frechet-Hoeffding bound: all coordinates are equal. It has no density. */
export function maximalCopula(dimension: number): CopulaFunctions {
  return {
    dimension,
    cdf: (u) => Math.min(...u),
    draw: (rng) => new Array<f64>(dimension).fill(rng()),
    pair: () => maximalCopula(2),
  };
}

/** The lower Frechet-Hoeffding bound of two coordinates: `U_2 = 1 - U_1`. It has no density. */
export function minimalCopula(): CopulaFunctions {
  const copula: CopulaFunctions = {
    dimension: 2,
    cdf: ([u, v]) => Math.max(0, u + v - 1),
    draw: (rng) => {
      const u = rng();
      return [u, 1 - u];
    },
    pair: () => copula,
  };
  return copula;
}
