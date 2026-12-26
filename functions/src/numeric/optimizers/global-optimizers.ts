/**
 * Global, derivative-free optimizers.
 *
 * - {@link differentialEvolution}: Storn & Price DE, in `global-search/evolution-strategies.ts`.
 * - {@link simulatedAnnealing}: Metropolis random walk with a geometric
 *   cooling schedule. Proposal width shrinks with the temperature.
 *
 * Both use a seeded `seedrandom` generator (`createRng`), so the same seed
 * gives an identical result. Non-finite objective values are treated as
 * `+Infinity`.
 *
 * @packageDocumentation
 */
import {
  optimizerBounds,
  optimizerPoint,
  type OptimizerBounds,
  type OptimizerPoint,
} from './inputs.js';
import {
  differentialEvolution,
  globalResult,
  type GlobalOptimizeOptions,
  type GlobalOptimizeResult,
} from '../global-search/evolution-strategies.js';
import { assertKnownOptions } from '../optimize/validation.js';
import { createRng } from '@danielsimonjr/mathts-statistics/internal/analysis';

export { differentialEvolution };
export type {
  DifferentialEvolutionOptions,
  EvolutionStrategy,
  GlobalOptimizeOptions,
  GlobalOptimizeResult,
} from '../global-search/evolution-strategies.js';

/** Options for {@link simulatedAnnealing}. */
export interface SimulatedAnnealingOptions extends Pick<
  GlobalOptimizeOptions,
  'seed' | 'maxIter' | 'tol'
> {
  /** Initial temperature (default 1). */
  T0?: number;
  /** Geometric cooling factor applied per iteration, in (0, 1) (default 0.995). */
  cooling?: number;
  /** Optional box `[lo, hi]` per coordinate; proposals are clipped into it. */
  bounds?: OptimizerBounds;
  /** Finish with a Nelder-Mead local polish from the best point (default `true`). */
  polish?: boolean;
}

const ANNEALING_ALLOWED = new Set(['seed', 'maxIter', 'tol', 'T0', 'cooling', 'bounds', 'polish']);

type Bounds = ReadonlyArray<readonly [number, number]>;

function validateBounds(bounds: Bounds): void {
  if (bounds.length === 0) {
    throw new RangeError('bounds must contain at least one [lo, hi] pair');
  }
  for (const [lo, hi] of bounds) {
    if (!(lo < hi)) {
      throw new RangeError(`invalid bound [${lo}, ${hi}]: lo must be < hi`);
    }
  }
}

function safeEval(f: (x: number[]) => number, x: number[]): number {
  const v = f(x);
  return Number.isFinite(v) ? v : Number.POSITIVE_INFINITY;
}

/**
 * Minimize `f` from `x0` by simulated annealing (Metropolis acceptance,
 * geometric cooling `T ← cooling · T`). The proposal width for coordinate `i`
 * is `0.1 · (T / T0) · scale_i`, where `scale_i` is the bound width when
 * `bounds` is given and `max(1, |x_i|)` otherwise.
 *
 * Stops when `T < tol` or after `maxIter` iterations. Unless `polish: false`,
 * the best point is then refined by a bounded Nelder-Mead local search (with
 * restarts). `converged` is `true` only when the cooling schedule finished
 * (`T < tol`) AND the polish stopped on its own tolerance rather than its
 * evaluation cap.
 *
 * @example
 * simulatedAnnealing((x) => (x[0] - 3) ** 2, [0], { seed: 7 }).x // ~[3]
 */
export function simulatedAnnealing(
  f: (x: number[]) => number,
  initial: OptimizerPoint,
  opts: SimulatedAnnealingOptions = {}
): GlobalOptimizeResult {
  assertKnownOptions('simulatedAnnealing', opts, ANNEALING_ALLOWED);
  const x0 = optimizerPoint('simulatedAnnealing', initial);
  if (x0.length === 0) {
    throw new RangeError('x0 must contain at least one coordinate');
  }
  const bounds = opts.bounds === undefined ? undefined : optimizerBounds(opts.bounds);
  if (bounds !== undefined) {
    validateBounds(bounds);
    if (bounds.length !== x0.length) {
      throw new RangeError('bounds length must match x0 length');
    }
  }
  const maxIter = opts.maxIter ?? 10000;
  const tol = opts.tol ?? 1e-8;
  const T0 = opts.T0 ?? 1;
  const cooling = opts.cooling ?? 0.995;
  if (!(cooling > 0 && cooling < 1)) {
    throw new RangeError('cooling must lie in (0, 1)');
  }
  const rng = createRng(opts.seed ?? 0);
  const gaussian = (): number => {
    const u1 = Math.max(rng(), Number.MIN_VALUE);
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  let evaluations = 0;
  const evalAt = (x: number[]): number => {
    evaluations++;
    return safeEval(f, x);
  };

  let x = x0;
  if (bounds) {
    x = x.map((v, i) => Math.min(bounds[i][1], Math.max(bounds[i][0], v)));
  }
  let fx = evalAt(x);
  let best = x.slice();
  let fBest = fx;
  let T = T0;

  let iterations = 0;
  let converged = false;
  while (iterations < maxIter) {
    if (T < tol) {
      converged = true;
      break;
    }
    const scaleFactor = 0.1 * (T / T0);
    const cand = x.map((v, i) => {
      const scale = bounds ? bounds[i][1] - bounds[i][0] : Math.max(1, Math.abs(v));
      let next = v + scaleFactor * scale * gaussian();
      if (bounds) next = Math.min(bounds[i][1], Math.max(bounds[i][0], next));
      return next;
    });
    const fc = evalAt(cand);
    if (fc <= fx || rng() < Math.exp(-(fc - fx) / T)) {
      x = cand;
      fx = fc;
      if (fx < fBest) {
        fBest = fx;
        best = x.slice();
      }
    }
    T *= cooling;
    iterations++;
  }

  let polishConverged = true;
  if (opts.polish !== false) {
    const r = nelderMeadPolish(evalAt, best, fBest, bounds);
    best = r.x;
    fBest = r.fx;
    polishConverged = r.converged;
  }

  const done = converged && polishConverged;
  return globalResult(best, fBest, iterations, evaluations, done, {
    message: done ? 'Cooling schedule finished' : 'Stopped before the schedule or polish finished',
  });
}

/** Bounded Nelder-Mead with restarts; used as the final local polish of annealing. */
function nelderMeadPolish(
  evalAt: (x: number[]) => number,
  x0: number[],
  f0: number,
  bounds: Bounds | undefined
): { x: number[]; fx: number; converged: boolean } {
  const n = x0.length;
  const clip = (x: number[]): number[] =>
    bounds ? x.map((v, i) => Math.min(bounds[i][1], Math.max(bounds[i][0], v))) : x;
  let bestX = x0.slice();
  let bestF = f0;
  let converged = false;
  let budget = 400 * n * n + 2000;
  for (let restart = 0; restart < 8 && budget > 0; restart++) {
    const simplex: number[][] = [bestX.slice()];
    const fs: number[] = [bestF];
    for (let i = 0; i < n; i++) {
      const v = bestX.slice();
      const h = bounds ? 0.05 * (bounds[i][1] - bounds[i][0]) : 0.1 * Math.max(1, Math.abs(v[i]));
      v[i] += restart === 0 ? h : h / (restart + 1);
      const c = clip(v);
      simplex.push(c);
      fs.push(evalAt(c));
      budget--;
    }
    for (;;) {
      const idx = fs.map((_, i) => i).sort((a, b) => fs[a] - fs[b]);
      const sx = idx.map((i) => simplex[i]);
      const sf = idx.map((i) => fs[i]);
      for (let i = 0; i <= n; i++) {
        simplex[i] = sx[i];
        fs[i] = sf[i];
      }
      let size = 0;
      for (let i = 1; i <= n; i++) {
        for (let j = 0; j < n; j++) {
          size = Math.max(
            size,
            Math.abs(simplex[i][j] - simplex[0][j]) / Math.max(1, Math.abs(simplex[0][j]))
          );
        }
      }
      if (size < 1e-12 || fs[n] - fs[0] === 0) {
        converged = true;
        break;
      }
      if (budget <= 0) {
        converged = false;
        break;
      }
      const cen = new Array<number>(n).fill(0);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) cen[j] += simplex[i][j] / n;
      const point = (t: number): number[] => clip(cen.map((c, j) => c + t * (simplex[n][j] - c)));
      const xr = point(-1);
      const fr = evalAt(xr);
      budget--;
      if (fr < fs[0]) {
        const xe = point(-2);
        const fe = evalAt(xe);
        budget--;
        if (fe < fr) {
          simplex[n] = xe;
          fs[n] = fe;
        } else {
          simplex[n] = xr;
          fs[n] = fr;
        }
      } else if (fr < fs[n - 1]) {
        simplex[n] = xr;
        fs[n] = fr;
      } else {
        const xc = fr < fs[n] ? point(-0.5) : point(0.5);
        const fc = evalAt(xc);
        budget--;
        if (fc < Math.min(fr, fs[n])) {
          simplex[n] = xc;
          fs[n] = fc;
        } else {
          for (let i = 1; i <= n; i++) {
            simplex[i] = clip(simplex[i].map((v, j) => simplex[0][j] + 0.5 * (v - simplex[0][j])));
            fs[i] = evalAt(simplex[i]);
            budget--;
          }
        }
      }
    }
    if (fs[0] < bestF) {
      bestF = fs[0];
      bestX = simplex[0].slice();
    } else if (restart > 0) {
      break;
    }
  }
  return { x: bestX, fx: bestF, converged };
}
