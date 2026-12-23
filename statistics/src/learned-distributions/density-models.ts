import { multivariateNormal } from '../families/multivariate-normal.js';
import { type f64 } from '../families/types.js';
import { logSumExpArray } from '../families/family-core/tail-math.js';
import { normalSampleRng } from '../probability-laws/gamma-sample.js';
import { choleskyFactor } from '../spatial-clustering/validation.js';
import { fitgmdist } from '../spatial-clustering/vq-partition.js';

/** A fitted density model: its log density, moments and sampler. */
export interface DensityModel {
  logpdf: (x: readonly number[]) => f64;
  mean: number[];
  cov: number[][];
  draw: (rng: () => number) => number[];
  /** Settings that the fit used or found. */
  details: Record<string, unknown>;
}

type Rows = readonly (readonly number[])[];

const LN_2PI = Math.log(2 * Math.PI);

/** Mean and covariance with the divisor `n`. */
export function sampleMoments(rows: Rows): { mean: number[]; cov: number[][] } {
  const n = rows.length;
  const mean = rows[0].map((_, j) => rows.reduce((s, r) => s + r[j], 0) / n);
  const cov = mean.map((a, i) =>
    mean.map((b, j) => rows.reduce((s, r) => s + (r[i] - a) * (r[j] - b), 0) / n)
  );
  return { mean, cov };
}

/** Add `ridge` to the diagonal until the matrix is positive definite. */
function regular(cov: number[][]): number[][] {
  const size = cov.reduce((s, r, i) => Math.max(s, r[i]), 0) || 1;
  for (let ridge = 0; ; ridge = ridge === 0 ? 1e-10 * size : 10 * ridge) {
    const m = cov.map((r, i) => r.map((v, j) => (i === j ? v + ridge : v)));
    if (choleskyFactor(m) !== null) return m;
    if (ridge > 1e6 * size) throw new RangeError('learnDistribution: the covariance is not finite');
  }
}

/** Weighted Gaussian components as a density model. */
function gaussianComponents(
  weights: readonly number[],
  means: Rows,
  covariances: readonly number[][][],
  details: Record<string, unknown>
): DensityModel {
  const parts = means.map((m, i) => multivariateNormal([...m], covariances[i]));
  const logWeights = weights.map(Math.log);
  const mean = means[0].map((_, j) => weights.reduce((s, w, c) => s + w * means[c][j], 0));
  const cov = mean.map((a, i) =>
    mean.map((b, j) =>
      weights.reduce(
        (s, w, c) => s + w * (covariances[c][i][j] + (means[c][i] - a) * (means[c][j] - b)),
        0
      )
    )
  );
  return {
    logpdf: (x) => logSumExpArray(parts.map((p, c) => logWeights[c] + p.logpdf([...x]))),
    mean,
    cov,
    draw: (rng) => {
      let u = rng();
      let c = 0;
      while (c < weights.length - 1 && u >= weights[c]) u -= weights[c++];
      return parts[c].sampleWith?.(rng) ?? [];
    },
    details,
  };
}

/** One normal law, by maximum likelihood. */
export function normalModel(rows: Rows): DensityModel {
  const { mean, cov } = sampleMoments(rows);
  return gaussianComponents([1], [mean], [regular(cov)], {});
}

/** A Gaussian mixture; without `components` the number with the least BIC, up to `most`. */
export function mixtureModel(
  rows: Rows,
  components: number | undefined,
  most: number,
  seed: number
): DensityModel {
  const { cov } = sampleMoments(rows);
  const size = cov.reduce((s, r, i) => Math.max(s, r[i]), 0) || 1;
  const fit = (k: number): ReturnType<typeof fitgmdist> =>
    fitgmdist(rows, k, { seed, replicates: 3, regularizationValue: 1e-6 * size, maxIter: 500 });
  let best = fit(components ?? 1);
  if (components === undefined) {
    const d = rows[0].length;
    for (let k = 2; k <= most && k * (1 + d + (d * (d + 1)) / 2) <= rows.length; k++) {
      const next = fit(k);
      if (next.bic < best.bic) best = next;
    }
  }
  return gaussianComponents(best.weights, best.means, best.covariances, {
    components: best.k,
    bic: best.bic,
    model: best,
  });
}

/** A Gaussian product kernel at every observation. */
export function kernelModel(rows: Rows, bandwidth: readonly number[] | undefined): DensityModel {
  const [n, d] = [rows.length, rows[0].length];
  const { mean, cov } = sampleMoments(rows);
  // Silverman's rule for a product kernel, with the sample standard deviation.
  const factor = (4 / ((d + 2) * n)) ** (1 / (d + 4)) * Math.sqrt(n / Math.max(1, n - 1));
  const h = bandwidth ?? cov.map((r, i) => (r[i] > 0 ? Math.sqrt(r[i]) : 1) * factor);
  const shift = -Math.log(n) - (d / 2) * LN_2PI - h.reduce((s, v) => s + Math.log(v), 0);
  return {
    logpdf: (x) =>
      shift +
      logSumExpArray(
        rows.map((r) => -0.5 * r.reduce((s, v, j) => s + ((x[j] - v) / h[j]) ** 2, 0))
      ),
    mean,
    cov: cov.map((r, i) => r.map((v, j) => (i === j ? v + h[i] * h[i] : v))),
    draw: (rng) => {
      const r = rows[Math.min(n - 1, Math.floor(rng() * n))];
      return r.map((v, j) => v + h[j] * normalSampleRng(rng));
    },
    details: { bandwidth: [...h] },
  };
}

/** A box with a constant density. */
interface Cell {
  lo: number[];
  hi: number[];
  /** Probability of the box. */
  mass: f64;
}

/** A density that is constant on boxes. `find` gives the box of a point. */
function boxModel(
  cells: readonly Cell[],
  find: (x: readonly number[]) => Cell | undefined,
  details: Record<string, unknown>
): DensityModel {
  const d = cells[0].lo.length;
  const mid = (c: Cell, j: number): f64 => (c.lo[j] + c.hi[j]) / 2;
  const sum = (f: (c: Cell) => f64): f64 => cells.reduce((s, c) => s + c.mass * f(c), 0);
  const axes = Array.from({ length: d }, (_, j) => j);
  const mean = axes.map((j) => sum((c) => mid(c, j)));
  return {
    logpdf: (x) => {
      const c = find(x);
      if (c === undefined || c.mass === 0) return -Infinity;
      return Math.log(c.mass) - axes.reduce((s, j) => s + Math.log(c.hi[j] - c.lo[j]), 0);
    },
    mean,
    cov: axes.map((i) =>
      axes.map((j) =>
        sum(
          (c) =>
            (mid(c, i) - mean[i]) * (mid(c, j) - mean[j]) +
            (i === j ? (c.hi[i] - c.lo[i]) ** 2 / 12 : 0)
        )
      )
    ),
    draw: (rng) => {
      let u = rng();
      let k = 0;
      while (k < cells.length - 1 && u >= cells[k].mass) u -= cells[k++].mass;
      return axes.map((j) => cells[k].lo[j] + rng() * (cells[k].hi[j] - cells[k].lo[j]));
    },
    details,
  };
}

/** The range of each variable, made wider so that no observation is on the border. */
function dataBox(rows: Rows): { lo: number[]; hi: number[] } {
  const lo = rows[0].map((_, j) => rows.reduce((s, r) => Math.min(s, r[j]), Infinity));
  const hi = rows[0].map((_, j) => rows.reduce((s, r) => Math.max(s, r[j]), -Infinity));
  const pad = lo.map((a, j) => (hi[j] > a ? (hi[j] - a) / (2 * rows.length) : 0.5));
  return { lo: lo.map((a, j) => a - pad[j]), hi: hi.map((b, j) => b + pad[j]) };
}

/** Largest number of cells of a contingency table. */
const MAX_CELLS = 1_000_000;

/** Equal-width bins of every variable and the frequency of each cell. */
export function tableModel(rows: Rows, bins: number | undefined, smoothing: number): DensityModel {
  const [n, d] = [rows.length, rows[0].length];
  // Sturges' rule for one variable; fewer bins for several, so that the cells are not all empty.
  const count = bins ?? Math.max(2, Math.ceil((Math.log2(n) + 1) / Math.sqrt(d)));
  const size = count ** d;
  if (size > MAX_CELLS) throw new RangeError(`learnDistribution: more than ${MAX_CELLS} cells`);
  const { lo, hi } = dataBox(rows);
  const width = lo.map((a, j) => (hi[j] - a) / count);
  const code = (x: readonly number[]): number => {
    let out = 0;
    for (let j = 0; j < d; j++) {
      if (!(x[j] >= lo[j] && x[j] <= hi[j])) return -1;
      out = out * count + Math.min(count - 1, Math.floor((x[j] - lo[j]) / width[j]));
    }
    return out;
  };
  const counts = new Float64Array(size).fill(smoothing);
  for (const r of rows) counts[code(r)]++;
  const total = n + smoothing * size;
  const cells = Array.from(counts, (c, index): Cell => {
    const low = lo.map((a, j) => a + (Math.floor(index / count ** (d - 1 - j)) % count) * width[j]);
    return { lo: low, hi: low.map((v, j) => v + width[j]), mass: c / total };
  });
  return boxModel(cells, (x) => cells[code(x)], { bins: count, smoothing });
}

interface TreeNode extends Cell {
  split?: { axis: number; at: f64; left: TreeNode; right: TreeNode };
}

/**
 * A density tree: boxes that are halved at an observation gap while the log-likelihood rises by more
 * than the BIC penalty of the two new parameters (the place of the split and the probability).
 */
export function treeModel(rows: Rows, minLeaf: number): DensityModel {
  const [n, d] = [rows.length, rows[0].length];
  const penalty = Math.log(n);
  const leaves: TreeNode[] = [];
  const grow = (members: Rows, lo: number[], hi: number[]): TreeNode => {
    const k = members.length;
    const node: TreeNode = { lo, hi, mass: k / n };
    let best = { gain: penalty, axis: -1, at: 0 };
    for (let axis = 0; axis < d && k >= 2 * minLeaf; axis++) {
      const values = members.map((r) => r[axis]).sort((a, b) => a - b);
      const width = hi[axis] - lo[axis];
      for (let i = minLeaf; i <= k - minLeaf; i++) {
        if (!(values[i] > values[i - 1])) continue;
        const at = (values[i] + values[i - 1]) / 2;
        const share = (at - lo[axis]) / width;
        const gain = i * Math.log(i / k / share) + (k - i) * Math.log((k - i) / k / (1 - share));
        if (gain > best.gain) best = { gain, axis, at };
      }
    }
    const { axis, at } = best;
    if (axis < 0) {
      leaves.push(node);
      return node;
    }
    const cut = (side: number[]): number[] => side.map((v, j) => (j === axis ? at : v));
    node.split = {
      axis,
      at,
      left: grow(
        members.filter((r) => r[axis] < at),
        lo,
        cut(hi)
      ),
      right: grow(
        members.filter((r) => r[axis] >= at),
        cut(lo),
        hi
      ),
    };
    return node;
  };
  const { lo, hi } = dataBox(rows);
  const root = grow(rows, lo, hi);
  const find = (x: readonly number[]): Cell | undefined => {
    if (!x.every((v, j) => v >= lo[j] && v <= hi[j])) return undefined;
    let node = root;
    while (node.split)
      node = x[node.split.axis] < node.split.at ? node.split.left : node.split.right;
    return node;
  };
  return boxModel(leaves, find, { leaves: leaves.length, minLeaf });
}
