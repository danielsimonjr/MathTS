import { type Distribution, type f64 } from '../types.js';
import { NEGLIGIBLE, type HalfLaw } from './half-law.js';
import {
  gaussInLog,
  interpolatePanel,
  isResolved,
  lagrangeBasis,
  logPanel,
  LOG_RATIO,
  ORDER,
  panelIntegral,
  runningIntegral,
  type LogPanel,
} from './log-panels.js';

/** Relative size of the last polynomial coefficients of an accepted panel. */
const RESOLVED = 1e-12;
/** Part of the density that one piece of a convolution integral can lose. */
const SKIPPED = 1e-22;
/** Shortest panel in `ln x`: at a singular point of the jump density the halving stops here. */
const SHORTEST = 1e-3;
/** Largest number of panels. */
const MAX_PANELS = 3000;

/** The jump law restricted to positive jumps. */
export interface PositiveJump {
  /** Density of a jump of the size `y > 0` (the total mass can be below 1). */
  pdf: (y: f64) => f64;
  /** Probability of a jump larger than `y`. */
  above: (y: f64) => f64;
  /** Probability of a positive jump up to `y`. */
  below: (y: f64) => f64;
  /** Quantile of the positive part: `below(quantile(p)) = p`. */
  quantile: (p: f64) => f64;
  /** Ends of the support. */
  from: f64;
  to: f64;
}

/** The positive part of a continuous jump law; `mirrored` takes the negative jumps instead. */
export function positivePart(jump: Distribution, mirrored: boolean): PositiveJump {
  const [a, b] = jump.support();
  if (mirrored) {
    const p0 = b > 0 ? jump.cdf(0) : 1;
    return {
      pdf: (y) => jump.pdf(-y),
      above: (y) => jump.cdf(-y),
      below: (y) => (jump.cdf(-y) > 0.5 * p0 ? jump.cdf(0) - jump.cdf(-y) : p0 - jump.cdf(-y)),
      quantile: (p) => -jump.quantile(p0 - p),
      from: Math.max(0, -b),
      to: -a,
    };
  }
  const base = a >= 0 ? 0 : jump.cdf(0);
  return {
    pdf: jump.pdf,
    above: jump.sf,
    below: (y) => (base === 0 ? jump.cdf(y) : jump.cdf(y) - base),
    quantile: (p) => jump.quantile(base + p),
    from: Math.max(0, a),
    to: b,
  };
}

/** A panel with the values of the smooth part of the density and of its integrals. */
interface SolvedPanel {
  panel: LogPanel;
  /** The part of the density of two or more jumps at the nodes. */
  rest: Float64Array;
  /** Integral of `rest` from the first panel to the nodes. */
  below: Float64Array;
  /** Integral of `rest` from the nodes to the last panel. */
  above: Float64Array;
}

/** Solve a small dense linear system in place (Gaussian elimination with row exchanges). */
function solveDense(a: Float64Array[], b: Float64Array): Float64Array {
  const n = b.length;
  for (let k = 0; k < n; k++) {
    let pivot = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(a[i][k]) > Math.abs(a[pivot][k])) pivot = i;
    [a[k], a[pivot]] = [a[pivot], a[k]];
    [b[k], b[pivot]] = [b[pivot], b[k]];
    for (let i = k + 1; i < n; i++) {
      const factor = a[i][k] / a[k][k];
      if (factor === 0) continue;
      for (let j = k; j < n; j++) a[i][j] -= factor * a[k][j];
      b[i] -= factor * b[k];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j < n; j++) b[i] -= a[i][j] * b[j];
    b[i] /= a[i][i];
  }
  return b;
}

/** Index of the panel that holds `x`; -1 below the first and `length` above the last one. */
function locate(panels: readonly { panel: LogPanel }[], x: f64): number {
  if (panels.length === 0 || x < panels[0].panel.from) return -1;
  let lo = 0;
  let hi = panels.length;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (panels[mid].panel.from <= x) lo = mid;
    else hi = mid;
  }
  return x > panels[lo].panel.to ? panels.length : lo;
}

/**
 * Law of a Poisson number of positive continuous jumps. Its density `g` solves
 * `x g(x) = rate e^-L x f(x) + rate int_0^x y f(y) g(x - y) dy`, where `L` is the expected number of
 * positive jumps. The part of one jump, `rate e^-L f`, is kept in closed form; the rest is a
 * polynomial on panels, found one panel after the other. All terms are positive, so the density and
 * both tails keep their relative accuracy.
 */
export function densitySum(fn: string, rate: f64, jump: PositiveJump): HalfLaw {
  const intensity = rate * jump.above(0);
  let logScale = -intensity;
  const single = (y: f64): f64 => (y >= jump.from && y <= jump.to ? rate * jump.pdf(y) : 0);
  // Two jumps below `start` have a probability below 1e-18.
  const smallest = jump.quantile(Math.min(1, 1 / intensity) * 1e-9 * jump.above(0));
  const start = jump.from > 0 ? 2 * jump.from : Math.max(1e-300, Math.min(smallest, 1e300));
  // A single jump is followed to a much smaller size, where the mass `y f(y)` is negligible.
  let tiny = jump.from > 0 ? jump.from : start;
  while (jump.from === 0 && tiny > 1e-300 && tiny * jump.pdf(tiny) > 1e-21 * jump.above(0)) {
    tiny = Math.max(1e-300, tiny / 8);
  }

  /** Panels on which the density of one jump is resolved, extended on demand. */
  const cuts: number[] = [tiny];
  let cutStep = LOG_RATIO;
  const extendCuts = (x: f64): void => {
    for (let from = cuts[cuts.length - 1]; from < Math.min(x, jump.to);) {
      if (cuts.length > MAX_PANELS)
        throw new RangeError(`${fn}: the jump density is too irregular`);
      let to = Math.min(from * Math.exp(cutStep), jump.to);
      while (cutStep > SHORTEST) {
        const panel = logPanel(from, to);
        const values = panel.x.map((y) => y * jump.pdf(y));
        if (values.every((v) => v < 1e-90) || isResolved(values, RESOLVED)) break;
        cutStep /= 2;
        to = Math.min(from * Math.exp(cutStep), jump.to);
      }
      cuts.push(to);
      from = to;
      cutStep = Math.min(LOG_RATIO, 2 * cutStep);
    }
  };

  // Sums of support ends are the points where the density of a few jumps has a kink.
  const kinks: number[] = [];
  const finite = jump.to < Infinity;
  for (let n = 1; n <= 8; n++) {
    for (let k = 0; k <= n; k++) {
      if (k > 0 && !finite) break;
      const point = (n - k) * jump.from + (k > 0 ? k * jump.to : 0);
      if (point > 0) kinks.push(point);
    }
  }
  kinks.sort((a, b) => a - b);

  const solved: SolvedPanel[] = [];
  const restAt = (x: f64): f64 => {
    const i = locate(solved, x);
    return i < 0 || i >= solved.length ? 0 : interpolatePanel(solved[i].panel, solved[i].rest, x);
  };

  /** Break points `s` in `(0, x)` of the integrand of the convolution at `x`. */
  const breaks = (x: f64): number[] => {
    const points = [tiny, x - tiny, x / 2];
    for (const { panel } of solved) if (panel.from < x) points.push(panel.from, panel.to);
    for (const c of cuts) {
      if (c >= x) break;
      points.push(c, x - c);
    }
    return points.filter((s) => s >= tiny && s <= x - tiny).sort((a, b) => a - b);
  };

  /** Values of `rest` at the nodes of a new panel. */
  const solvePanel = (panel: LogPanel, atomScale: f64): Float64Array => {
    const before = solved.at(-1)?.rest[ORDER - 1] ?? 0;
    const matrix: Float64Array[] = [];
    const right = new Float64Array(ORDER);
    const basis = new Float64Array(ORDER);
    panel.x.forEach((x, i) => {
      const row = new Float64Array(ORDER);
      row[i] = 1;
      extendCuts(x);
      const visit = (s: f64, y: f64, weight: f64): void => {
        const kernel = (weight * y * single(y)) / x;
        if (kernel === 0) return;
        right[i] += kernel * atomScale * single(s);
        if (s < panel.from) right[i] += kernel * restAt(s);
        else {
          lagrangeBasis(panel, s, basis);
          for (let j = 0; j < ORDER; j++) row[j] -= kernel * basis[j];
        }
      };
      const points = [...breaks(x), panel.from].filter((s) => s < x).sort((a, b) => a - b);
      // A piece with a negligible integrand at both ends is left out: its factors are resolved
      // polynomials, which cannot have a peak in between.
      const sizes = points.map(
        (s) =>
          (x - s) * single(x - s) * (atomScale * single(s) + (s < panel.from ? restAt(s) : before))
      );
      for (let k = 0; k + 1 < points.length; k++) {
        const [a, b] = [points[k], points[k + 1]];
        if (!(b > a * (1 + 1e-14))) continue;
        if (Math.max(sizes[k], sizes[k + 1]) * (b - a) < SKIPPED * before * x) continue;
        if (b <= x / 2) gaussInLog(a, b, (s, w) => visit(s, x - s, w));
        else if (x - b > 0) gaussInLog(x - b, x - a, (y, w) => visit(x - y, y, w));
      }
      matrix.push(row);
    });
    return solveDense(matrix, right);
  };

  let atomScale = 1;
  // Where the part of one jump is much larger, the rest needs fewer digits.
  const floorOf = (panel: LogPanel): f64 =>
    1e-5 * atomScale * panel.x.reduce((top, x) => Math.max(top, single(x)), 0);
  let step = LOG_RATIO;
  let mass = 0;
  let nextKink = 0;
  let from = start;
  while (intensity > 0) {
    if (solved.length > MAX_PANELS) {
      throw new RangeError(
        `${fn}: the law of the jumps is too irregular for the density of the sum`
      );
    }
    while (nextKink < kinks.length && kinks[nextKink] <= from * (1 + 1e-12)) nextKink++;
    const bound = kinks[nextKink] ?? Infinity;
    let to = Math.min(bound, from * Math.exp(step));
    let panel = logPanel(from, to);
    let rest = solvePanel(panel, atomScale);
    while (step > SHORTEST && !isResolved(rest, RESOLVED, floorOf(panel))) {
      step = Math.min(step, Math.log(to / from)) / 2;
      to = Math.min(bound, from * Math.exp(step));
      panel = logPanel(from, to);
      rest = solvePanel(panel, atomScale);
    }
    const values = rest.map((v) => Math.max(0, v));
    solved.push({ panel, rest: values, below: values, above: values });
    mass += panelIntegral(panel, values);
    from = to;
    step = Math.min(LOG_RATIO, 2 * step);
    if (mass > 1e150) {
      for (const s of solved) for (let i = 0; i < ORDER; i++) s.rest[i] *= 1e-150;
      mass *= 1e-150;
      atomScale *= 1e-150;
      logScale += 150 * Math.LN10;
    }
    const last = values[ORDER - 1] * panel.x[ORDER - 1] + atomScale * single(to) * to;
    const done = Math.log(last) + logScale < Math.log(NEGLIGIBLE) || to > 1e290;
    if (done && (mass + atomScale) * Math.exp(logScale) > 0.1 / (1 + intensity)) break;
    if (done && intensity < 1) break;
  }

  // Integrals of the rest, from both ends.
  const scale = Math.exp(logScale);
  const atom = Math.exp(-intensity);
  let running = 0;
  for (const s of solved) {
    for (let i = 0; i < ORDER; i++) s.rest[i] *= scale;
    const inside = runningIntegral(s.panel, s.rest);
    s.below = inside.map((v) => running + v);
    running += panelIntegral(s.panel, s.rest);
  }
  const total = running;
  running = 0;
  for (let k = solved.length - 1; k >= 0; k--) {
    const s = solved[k];
    const all = panelIntegral(s.panel, s.rest);
    const inside = runningIntegral(s.panel, s.rest);
    s.above = inside.map((v) => running + Math.max(0, all - v));
    running += all;
  }
  const restBelow = (x: f64): f64 => {
    const i = locate(solved, x);
    if (i < 0) return 0;
    return i >= solved.length ? total : interpolatePanel(solved[i].panel, solved[i].below, x);
  };
  const restAbove = (x: f64): f64 => {
    const i = locate(solved, x);
    if (i < 0) return total;
    return i >= solved.length ? 0 : interpolatePanel(solved[i].panel, solved[i].above, x);
  };
  const one = atom * rate;
  const density = (x: f64): f64 => atom * single(x) + restAt(x);
  const edges = [...new Set([...kinks, ...solved.map((s) => s.panel.from), ...cuts])].sort(
    (a, b) => a - b
  );
  const end = Math.max(solved.at(-1)?.panel.to ?? tiny, cuts[cuts.length - 1]);
  /** Nodes of a Gauss rule on `[a, b]`, and the weights times the density. */
  const piece = (a: f64, b: f64): { nodes: number[]; masses: number[] } => {
    const nodes: number[] = [];
    const masses: number[] = [];
    if (b > a * (1 + 1e-14)) {
      gaussInLog(a, b, (y, w) => {
        const mass = w * density(y);
        if (mass < 1e-70) return;
        nodes.push(y);
        masses.push(mass);
      });
    }
    return { nodes, masses };
  };
  const marks = [...edges.filter((s) => s >= tiny && s < end), end];
  let table: ReturnType<typeof piece>[] | undefined;
  return {
    atom,
    density,
    lower: (x) => (x <= 0 ? atom : atom + one * jump.below(x) + restBelow(x)),
    upper: (x) => (x <= 0 ? -Math.expm1(-intensity) : one * jump.above(x) + restAbove(x)),
    average: (g, extra) => {
      table ??= marks.slice(1).map((to, k) => piece(marks[k], to));
      const splits = extra.filter((e) => e > tiny && e < end).sort((a, b) => a - b);
      let sum = 0;
      let next = 0;
      const add = ({ nodes, masses }: ReturnType<typeof piece>): void => {
        for (let i = 0; i < nodes.length; i++) sum += masses[i] * g(nodes[i]);
      };
      table.forEach((whole, k) => {
        const inside = [marks[k]];
        while (next < splits.length && splits[next] < marks[k + 1]) inside.push(splits[next++]);
        if (inside.length === 1) add(whole);
        else [...inside, marks[k + 1]].reduce((a, b) => (add(piece(a, b)), b));
      });
      return sum;
    },
    kinks: kinks.filter((k) => k < end),
  };
}
