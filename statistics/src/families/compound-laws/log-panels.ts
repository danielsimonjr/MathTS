/**
 * Piecewise polynomials in `ln x` on Gauss-Legendre nodes: the representation of the density of a
 * sum of positive jumps, which can have a power of `x` at 0 and any kind of tail.
 *
 * @packageDocumentation
 */

/** Nodes per panel. */
export const ORDER = 16;

/** Gauss-Legendre rule on [-1, 1] and the tables for polynomials through its nodes. */
interface PanelRule {
  nodes: Float64Array;
  weights: Float64Array;
  /** Barycentric weights of the nodes. */
  barycentric: Float64Array;
  /** `legendre[k][i]`: Legendre polynomial `P_k` at node `i`. */
  legendre: Float64Array[];
  /** `integral[i][j]`: integral from -1 to node `i` of the Lagrange polynomial of node `j`. */
  integral: Float64Array[];
}

/** Find the nodes with Newton's method on the Legendre polynomial, and fill the tables. */
function panelRule(): PanelRule {
  const nodes = new Float64Array(ORDER);
  const weights = new Float64Array(ORDER);
  for (let i = 0; i < ORDER; i++) {
    let z = -Math.cos((Math.PI * (i + 0.75)) / (ORDER + 0.5));
    let slope = 1;
    for (let step = 0; step < 100; step++) {
      let p0 = 1;
      let p1 = z;
      for (let k = 2; k <= ORDER; k++) [p0, p1] = [p1, ((2 * k - 1) * z * p1 - (k - 1) * p0) / k];
      slope = (ORDER * (z * p1 - p0)) / (z * z - 1);
      const dz = p1 / slope;
      z -= dz;
      if (Math.abs(dz) < 1e-16) break;
    }
    nodes[i] = z;
    weights[i] = 2 / ((1 - z * z) * slope * slope);
  }
  const barycentric = nodes.map((xi, i) => {
    let product = 1;
    nodes.forEach((xj, j) => {
      if (j !== i) product *= 2 * (xi - xj);
    });
    return 1 / product;
  });
  const legendre = [new Float64Array(ORDER).fill(1), nodes.slice()];
  for (let k = 2; k <= ORDER; k++) {
    legendre.push(
      nodes.map((z, i) => ((2 * k - 1) * z * legendre[k - 1][i] - (k - 1) * legendre[k - 2][i]) / k)
    );
  }
  const integral = Array.from(nodes, (end, i) =>
    nodes.map((_, j) => {
      // The integral of P_k from -1 to z is (P_(k+1)(z) - P_(k-1)(z)) / (2k + 1).
      let sum = 0.5 * weights[j] * (end + 1);
      for (let k = 1; k < ORDER; k++) {
        sum += (weights[j] * legendre[k][j] * (legendre[k + 1][i] - legendre[k - 1][i])) / 2;
      }
      return sum;
    })
  );
  return { nodes, weights, barycentric, legendre, integral };
}

const RULE = /* @__PURE__ */ panelRule();

/** One panel `[from, to]` with values at the Gauss nodes in `ln x`. */
export interface LogPanel {
  readonly from: number;
  readonly to: number;
  /** Middle and half-length in `ln x`. */
  readonly mid: number;
  readonly half: number;
  /** The nodes `x_i`. */
  readonly x: Float64Array;
}

/** Create a panel. */
export function logPanel(from: number, to: number): LogPanel {
  const mid = (Math.log(from) + Math.log(to)) / 2;
  const half = Math.log(to / from) / 2;
  const x = Float64Array.from(RULE.nodes, (z) => Math.exp(mid + half * z));
  return { from, to, mid, half, x };
}

/** Lagrange basis of a panel at `x`, written into `out`. */
export function lagrangeBasis(panel: LogPanel, x: number, out: Float64Array): void {
  const z = (Math.log(x) - panel.mid) / panel.half;
  let sum = 0;
  for (let i = 0; i < ORDER; i++) {
    const gap = z - RULE.nodes[i];
    if (gap === 0) {
      out.fill(0);
      out[i] = 1;
      return;
    }
    out[i] = RULE.barycentric[i] / gap;
    sum += out[i];
  }
  for (let i = 0; i < ORDER; i++) out[i] /= sum;
}

/** Value at `x` of the polynomial through `values`. */
export function interpolatePanel(panel: LogPanel, values: ArrayLike<number>, x: number): number {
  const z = (Math.log(x) - panel.mid) / panel.half;
  let top = 0;
  let bottom = 0;
  for (let i = 0; i < ORDER; i++) {
    const gap = z - RULE.nodes[i];
    if (gap === 0) return values[i];
    const w = RULE.barycentric[i] / gap;
    top += w * values[i];
    bottom += w;
  }
  return top / bottom;
}

/**
 * `true` when the last Legendre coefficients of the values are negligible compared with the largest
 * value, or with `floor` when it is larger.
 */
export function isResolved(values: ArrayLike<number>, tolerance: number, floor = 0): boolean {
  let size = floor;
  for (let i = 0; i < ORDER; i++) size = Math.max(size, Math.abs(values[i]));
  for (const k of [ORDER - 1, ORDER - 2]) {
    let c = 0;
    for (let i = 0; i < ORDER; i++) c += RULE.weights[i] * RULE.legendre[k][i] * values[i];
    if (!(Math.abs(c) * (k + 0.5) <= tolerance * size)) return false;
  }
  return true;
}

/** `integral of f(x) dx` over the panel, from the values of `f` at the nodes. */
export function panelIntegral(panel: LogPanel, values: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < ORDER; i++) sum += RULE.weights[i] * values[i] * panel.x[i];
  return sum * panel.half;
}

/** Integral from the start of the panel to each node. */
export function runningIntegral(panel: LogPanel, values: ArrayLike<number>): Float64Array {
  return Float64Array.from(RULE.integral, (row) => {
    let sum = 0;
    for (let j = 0; j < ORDER; j++) sum += row[j] * values[j] * panel.x[j];
    return sum * panel.half;
  });
}

/**
 * Call `visit(s, w)` for the nodes and weights of Gauss rules on `[from, to]` in the variable `ln s`,
 * on pieces with at most the ratio 8 between their ends.
 */
export function gaussInLog(
  from: number,
  to: number,
  visit: (s: number, weight: number) => void
): void {
  const pieces = Math.max(1, Math.ceil(Math.log(to / from) / LOG_RATIO - 1e-9));
  for (let k = 0; k < pieces; k++) {
    const a = k === 0 ? from : from * (to / from) ** (k / pieces);
    const b = k === pieces - 1 ? to : from * (to / from) ** ((k + 1) / pieces);
    const half = Math.log(b / a) / 2;
    const mid = Math.log(a) + half;
    for (let i = 0; i < ORDER; i++) {
      const s = Math.exp(mid + half * RULE.nodes[i]);
      visit(s, RULE.weights[i] * half * s);
    }
  }
}

/** Largest `ln` ratio of a panel. */
export const LOG_RATIO = /* @__PURE__ */ Math.log(8);
