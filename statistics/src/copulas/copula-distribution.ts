import { type Distribution, type MultivariateDistribution, type f64 } from '../families/types.js';
import { _noIgnoredOptions } from '../families/arguments.js';
import { quadGK } from '../families/family-core/quadrature.js';
import { vectorSampler } from '../families/multivariate-families/vector-sampler.js';
import {
  amhCopula,
  claytonCopula,
  fgmCopula,
  frankCopula,
  gumbelCopula,
} from './archimedean-copulas.js';
import {
  isInOpenCube,
  maximalCopula,
  minimalCopula,
  productCopula,
  type CopulaFunctions,
} from './copula-kernel.js';
import { correlationMatrix, gaussianCopula, studentCopula } from './elliptical-copulas.js';

/**
 * Kernel of {@link copulaDist}: `'Product'` (independence), `'Maximal'` and `'Minimal'` (the
 * Frechet-Hoeffding bounds; `'Minimal'` for two marginals), `['Frank', a]`, `['Clayton', c]` with
 * `c > 0`, `['GumbelHougaard', a]` with `a >= 1`, `['FGM', a]` and `['AMH', a]` with `a` in [-1, 1]
 * for two marginals, `['Binormal', rho]`, `['Multinormal', matrix]` and
 * `['MultivariateT', matrix, nu]`. A covariance or scale matrix is reduced to its correlations.
 */
export type CopulaKernelSpec =
  | 'Product'
  | 'Maximal'
  | 'Minimal'
  | readonly ['Frank' | 'Clayton' | 'GumbelHougaard' | 'FGM' | 'AMH' | 'Binormal', number]
  | readonly ['Multinormal', readonly (readonly number[])[]]
  | readonly ['MultivariateT', readonly (readonly number[])[], number];

/** A multivariate distribution made of marginal laws and a copula. */
export interface CopulaDistribution {
  /** The marginal laws. */
  readonly marginals: readonly Distribution[];
  /** `'continuous'` or `'discrete'`, the kind of all marginals. */
  readonly kind: Distribution['kind'];
  /** Mean vector. */
  readonly mean: readonly f64[];
  /** Variance of each coordinate. */
  readonly variance: readonly f64[];
  /** Covariance matrix (Hoeffding's formula by quadrature; found on the first access). */
  readonly cov: readonly (readonly f64[])[];
  /** `P(X_1 <= x_1, ..., X_d <= x_d)`. */
  cdf: (x: ArrayLike<number>) => f64;
  /** Density for continuous marginals, probability of the point for integer marginals. */
  pdf: (x: ArrayLike<number>) => f64;
  /** Log density or log probability. */
  logpdf: (x: ArrayLike<number>) => f64;
  /** Marginal law of coordinate `i`. */
  marginal: (i: number) => Distribution;
  /** Synchronous sampling. */
  sampleWith: NonNullable<MultivariateDistribution['sampleWith']>;
}

/** Largest number of integer marginals: a probability is a sum of `2^d` corners. */
const MAX_INTEGER_MARGINALS = 12;

/** Correlations of a covariance or scale matrix. */
function toCorrelation(fn: string, matrix: unknown): f64[][] {
  if (!Array.isArray(matrix) || !matrix.every((row) => Array.isArray(row))) {
    throw new TypeError(`${fn}: the kernel needs a matrix`);
  }
  const rows = matrix as unknown[][];
  const sd = rows.map((row, i) => Math.sqrt(Number(row[i])));
  if (!sd.every((s) => s > 0 && s < Infinity)) {
    throw new RangeError(`${fn}: the diagonal of the kernel matrix must be positive`);
  }
  return correlationMatrix(
    fn,
    rows.map((row, i) => row.map((v, j) => (i === j ? 1 : Number(v) / (sd[i] * sd[j]))))
  );
}

/** Build the kernel for `d` marginals. */
function kernelOf(fn: string, spec: unknown, d: number): CopulaFunctions {
  const [name, parameter, nu] = Array.isArray(spec) ? (spec as unknown[]) : [spec];
  const count = Array.isArray(spec) ? spec.length - 1 : 0;
  const expectCount = (n: number): void => {
    if (count !== n)
      throw new TypeError(`${fn}: the kernel ${String(name)} takes ${n} parameter(s)`);
  };
  const twoOnly = (): void => {
    if (d !== 2) throw new RangeError(`${fn}: the kernel ${String(name)} needs 2 marginals`);
  };
  const number = (lo: f64, hi: f64): f64 => {
    expectCount(1);
    if (typeof parameter !== 'number') {
      throw new TypeError(`${fn}: the parameter of the kernel must be a number`);
    }
    if (!(parameter >= lo && parameter <= hi && Math.abs(parameter) < Infinity)) {
      throw new RangeError(`${fn}: the parameter of the kernel must be in [${lo}, ${hi}]`);
    }
    return parameter;
  };
  const matrix = (): f64[][] => {
    const corr = toCorrelation(fn, parameter);
    if (corr.length !== d) throw new RangeError(`${fn}: the kernel matrix must have order ${d}`);
    return corr;
  };
  switch (name) {
    case 'Product':
      expectCount(0);
      return productCopula(d);
    case 'Maximal':
      expectCount(0);
      return maximalCopula(d);
    case 'Minimal':
      expectCount(0);
      twoOnly();
      return minimalCopula();
    case 'Frank':
      return frankCopula(d, number(d > 2 ? 0 : -Infinity, Infinity));
    case 'Clayton':
      return claytonCopula(d, number(0, Infinity));
    case 'GumbelHougaard':
      return gumbelCopula(d, number(1, Infinity));
    case 'FGM':
      twoOnly();
      return fgmCopula(number(-1, 1));
    case 'AMH':
      twoOnly();
      return amhCopula(number(-1, 1));
    case 'Binormal':
      twoOnly();
      return gaussianCopula(correlationMatrix(fn, number(-1, 1)));
    case 'Multinormal':
      expectCount(1);
      return gaussianCopula(matrix());
    case 'MultivariateT':
      expectCount(2);
      if (typeof nu !== 'number') throw new TypeError(`${fn}: nu must be a number`);
      if (!(nu > 0)) throw new RangeError(`${fn}: nu must be positive`);
      return studentCopula(matrix(), nu);
    default:
      throw new TypeError(`${fn}: unknown kernel ${String(name)}`);
  }
}

/** Covariance `int int (H(x, y) - F(x) G(y)) dx dy` (Hoeffding). */
function hoeffding(copula: CopulaFunctions, x: Distribution, y: Distribution): f64 {
  const excess = (u: f64, v: f64): f64 =>
    u <= 0 || v <= 0 || u >= 1 || v >= 1 ? 0 : copula.cdf([u, v]) - u * v;
  if (x.kind === 'discrete') {
    const range = (d: Distribution): f64[] => {
      const [lo, hi] = [d.quantile(1e-13), d.isf(1e-13)];
      return Array.from({ length: hi - lo + 1 }, (_, i) => d.cdf(lo + i));
    };
    const [fx, fy] = [range(x), range(y)];
    return fx.reduce((acc, u) => acc + fy.reduce((row, v) => row + excess(u, v), 0), 0);
  }
  const cuts = (d: Distribution): f64[] => {
    const points = [0, 1e-12, 1e-6, 1e-2, 0.25, 0.5].map((p) => d.quantile(p));
    points.push(...[0.25, 1e-2, 1e-6, 1e-12, 0].map((q) => d.isf(q)));
    return points.filter((v, i) => i === 0 || v > points[i - 1]);
  };
  const [cx, cy] = [cuts(x), cuts(y)];
  const over = (points: readonly f64[], f: (t: f64) => f64, tol: f64): f64 => {
    let sum = 0;
    for (let i = 0; i + 1 < points.length; i++) {
      if (points[i] === points[i + 1]) continue;
      sum += quadGK(f, points[i], points[i + 1], { absTol: tol, relTol: tol, maxSubdivisions: 40 });
    }
    return sum;
  };
  const scale = x.std * y.std;
  return (
    scale *
    over(
      cx,
      (s) => {
        const u = x.cdf(s);
        // Strong dependence has a ridge at v = u or at v = 1 - u.
        const ridge = u > 0 && u < 1 ? [y.quantile(u), y.isf(u)] : [];
        const points = [...cy, ...ridge].sort((a, b) => a - b);
        return over(points, (t) => excess(u, y.cdf(t)) / scale, 1e-10);
      },
      1e-9
    )
  );
}

/**
 * Create the distribution with the given marginal laws whose dependence is a copula:
 * `P(X <= x) = C(F_1(x_1), ..., F_d(x_d))`.
 *
 * Wolfram: `CopulaDistribution[ker, {dist1, dist2, ...}]`.
 *
 * The marginals are all continuous or all on the integers. The kernels `'Maximal'` and `'Minimal'`
 * have no density: `pdf` and `logpdf` throw a `RangeError` for them with continuous marginals.
 *
 * @param kernel - The dependence (see {@link CopulaKernelSpec})
 * @param marginals - Two or more marginal laws (at most 12 on the integers)
 * @returns A {@link CopulaDistribution}
 *
 * @example
 * ```ts
 * const d = copulaDist(['Clayton', 1], [uniformDist(0, 1), uniformDist(0, 1)]);
 * d.cdf([0.5, 0.5]); // 0.33333333333...
 * ```
 */
export function copulaDist(
  kernel: CopulaKernelSpec,
  marginals: readonly Distribution[]
): CopulaDistribution {
  const fn = 'copulaDist';
  _noIgnoredOptions(fn, arguments, 2);
  if (!Array.isArray(marginals) || !marginals.every((m) => typeof m?.cdf === 'function')) {
    throw new TypeError(`${fn}: marginals must be an array of Distribution objects`);
  }
  const laws: readonly Distribution[] = [...marginals];
  const d = laws.length;
  if (d < 2 || d > 100)
    throw new RangeError(`${fn}: the number of marginals must be from 2 to 100`);
  const { kind } = laws[0];
  if (laws.some((m) => m.kind !== kind)) {
    throw new RangeError(`${fn}: the marginals must be all continuous or all discrete`);
  }
  if (kind === 'discrete' && d > MAX_INTEGER_MARGINALS) {
    throw new RangeError(`${fn}: at most ${MAX_INTEGER_MARGINALS} discrete marginals`);
  }
  const copula = kernelOf(fn, kernel, d);
  const point = (x: ArrayLike<number>): f64[] => {
    const values = Array.from(x);
    if (values.length !== d) throw new RangeError(`${fn}: a point must have ${d} coordinates`);
    if (values.some((v) => typeof v !== 'number')) {
      throw new TypeError(`${fn}: a point must hold numbers`);
    }
    return values;
  };
  const joint = (u: readonly f64[]): f64 => (u.some((v) => v <= 0) ? 0 : copula.cdf(u));
  const mass = (x: readonly f64[]): f64 => {
    if (!x.every(Number.isInteger)) return 0;
    // Inclusion and exclusion over the corners of the cube below x.
    const high = x.map((v, i) => laws[i].cdf(v));
    const low = x.map((v, i) => laws[i].cdf(v - 1));
    let sum = 0;
    for (let corner = 0; corner < 2 ** d; corner++) {
      let sign = 1;
      const u = high.map((h, i) => {
        if (!((corner >> i) & 1)) return h;
        sign = -sign;
        return low[i];
      });
      sum += sign * joint(u);
    }
    return Math.max(0, sum);
  };
  const logpdf = (x: ArrayLike<number>): f64 => {
    const values = point(x);
    if (values.some(Number.isNaN)) return NaN;
    if (kind === 'discrete') return Math.log(mass(values));
    if (!copula.logpdf) throw new RangeError(`${fn}: this kernel has no density`);
    const logs = values.reduce((acc, v, i) => acc + laws[i].logpdf(v), 0);
    if (logs === -Infinity) return -Infinity;
    const u = values.map((v, i) => laws[i].cdf(v));
    return isInOpenCube(u) ? logs + copula.logpdf(u) : -Infinity;
  };
  let cov: f64[][] | undefined;
  return {
    marginals: laws,
    kind,
    mean: laws.map((m) => m.mean),
    variance: laws.map((m) => m.variance),
    get cov() {
      if (!cov) {
        const matrix = laws.map((m, i) => laws.map((_, j) => (i === j ? m.variance : 0)));
        for (let i = 0; i < d; i++) {
          for (let j = i + 1; j < d; j++) {
            matrix[i][j] = matrix[j][i] = hoeffding(copula.pair(i, j), laws[i], laws[j]);
          }
        }
        cov = matrix;
      }
      return cov;
    },
    cdf: (x) => {
      const values = point(x);
      return values.some(Number.isNaN) ? NaN : joint(values.map((v, i) => laws[i].cdf(v)));
    },
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    marginal: (i) => {
      if (!Number.isInteger(i) || i < 0 || i >= d) {
        throw new RangeError(`${fn}: the index must be an integer from 0 to ${d - 1}`);
      }
      return laws[i];
    },
    sampleWith: vectorSampler((rng) => copula.draw(rng).map((u, i) => laws[i].quantile(u))),
  };
}
