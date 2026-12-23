import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { type f64 } from '../families/types.js';
import { normalDist } from '../families/normal.js';
import { tDist } from '../families/student-t.js';
import { multivariateNormal } from '../families/multivariate-normal.js';
import { normalRectangle } from '../families/multivariate-families/normal-orthant.js';
import {
  multivariateTDist,
  studentRectangle,
} from '../families/multivariate-families/multivariate-t.js';
import { type CopulaFunctions } from './copula-kernel.js';

/** Read a correlation matrix, or the correlation of two coordinates. */
export function correlationMatrix(fn: string, rho: unknown): f64[][] {
  if (typeof rho === 'number') {
    if (!(rho > -1 && rho < 1)) throw new RangeError(`${fn}: rho must be in (-1, 1)`);
    return [
      [1, rho],
      [rho, 1],
    ];
  }
  if (!Array.isArray(rho)) {
    throw new TypeError(`${fn}: rho must be a number or a correlation matrix`);
  }
  const n = rho.length;
  const matrix = rho.map((row: unknown) => {
    if (!Array.isArray(row) || row.length !== n) {
      throw notSquareError(`${fn}: rho must be a square matrix`);
    }
    return row.map((v: unknown) => {
      if (typeof v !== 'number') throw new TypeError(`${fn}: rho must hold numbers`);
      return v;
    });
  });
  if (n < 2) throw new RangeError(`${fn}: a copula has at least 2 coordinates`);
  matrix.forEach((row, i) =>
    row.forEach((v, j) => {
      const wanted = i === j ? 1 : matrix[j][i];
      if (!(Math.abs(v - wanted) <= 1e-10)) {
        throw new RangeError(`${fn}: rho must be symmetric with a unit diagonal`);
      }
    })
  );
  return matrix;
}

const subMatrix = (m: readonly (readonly f64[])[], i: number, j: number): f64[][] => [
  [1, m[i][j]],
  [m[i][j], 1],
];

/** The copula of an elliptical law with the common marginal law `margin`. */
function ellipticalCopula(
  joint: {
    logpdf: (x: f64[]) => f64;
    sampleWith?: { (rng: () => number): f64[] };
  },
  margin: { quantile: (p: f64) => f64; cdf: (x: f64) => f64; logpdf: (x: f64) => f64 },
  dimension: number,
  rectangle: CopulaFunctions['cdf'],
  pair: CopulaFunctions['pair']
): CopulaFunctions {
  return {
    dimension,
    cdf: rectangle,
    logpdf: (u) => {
      const x = u.map(margin.quantile);
      return joint.logpdf(x) - x.reduce((acc, v) => acc + margin.logpdf(v), 0);
    },
    draw: (rng) => (joint.sampleWith?.(rng) ?? []).map(margin.cdf),
    pair,
  };
}

/** Gaussian copula with the correlation matrix `corr`. */
export function gaussianCopula(corr: f64[][]): CopulaFunctions {
  const n = corr.length;
  const zero = new Array<f64>(n).fill(0);
  const low = new Array<f64>(n).fill(-Infinity);
  const margin = normalDist(0, 1);
  return ellipticalCopula(
    multivariateNormal(zero, corr),
    margin,
    n,
    (u, options) => normalRectangle(zero, corr, low, u.map(margin.quantile), options).value,
    (i, j) => gaussianCopula(subMatrix(corr, i, j))
  );
}

/** Student t copula with the correlation matrix `corr` and `nu` degrees of freedom. */
export function studentCopula(corr: f64[][], nu: f64): CopulaFunctions {
  if (nu === Infinity) return gaussianCopula(corr);
  const n = corr.length;
  const zero = new Array<f64>(n).fill(0);
  const low = new Array<f64>(n).fill(-Infinity);
  const margin = tDist(nu);
  return ellipticalCopula(
    multivariateTDist(zero, corr, nu),
    margin,
    n,
    (u, options) => studentRectangle(zero, corr, nu, low, u.map(margin.quantile), options).value,
    (i, j) => studentCopula(subMatrix(corr, i, j), nu)
  );
}
