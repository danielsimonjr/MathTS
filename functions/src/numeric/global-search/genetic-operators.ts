/**
 * Selection, crossover and mutation shared by the genetic algorithms.
 *
 * @packageDocumentation
 */

import type { Box, SearchRandom, SearchRegion } from './search-support.js';

/** Real-coded and permutation-free crossover operators. */
export type CrossoverKind = 'sbx' | 'scattered' | 'intermediate' | 'heuristic';

/** Settings of {@link crossover} and {@link mutate}. */
export interface GeneticOperatorOptions {
  /**
   * Crossover: simulated binary (`'sbx'`, default), `'scattered'` (random genes),
   * `'intermediate'` (weighted mean) or `'heuristic'` (beyond the better parent).
   */
  crossover?: CrossoverKind;
  /** Distribution index of the simulated binary crossover (default 15). */
  crossoverIndex?: number;
  /** Distribution index of the polynomial mutation (default 20). */
  mutationIndex?: number;
  /** Probability that a gene mutates (default `1 / n`). */
  mutationRate?: number;
}

/** Ranges used by the operators; an open side gets a width from the population. */
export function operatorRanges(region: SearchRegion, population: readonly number[][]): Box {
  return region.box().map(([lo, hi], j) => {
    let a = Infinity;
    let b = -Infinity;
    for (const x of population) {
      a = Math.min(a, x[j]);
      b = Math.max(b, x[j]);
    }
    const width = Math.max(b - a, 1);
    return [lo === -Infinity ? a - width : lo, hi === Infinity ? b + width : hi];
  });
}

/** First population: spread over the bounds; an open side uses `[-10, 10]`, as MATLAB. */
export function randomPopulation(
  region: SearchRegion,
  rng: SearchRandom,
  size: number,
  given: readonly (readonly number[])[]
): number[][] {
  const box = region.box().map(([lo, hi]): [number, number] => {
    if (Number.isFinite(lo) && Number.isFinite(hi)) return [lo, hi];
    if (Number.isFinite(lo)) return [lo, lo + 20];
    if (Number.isFinite(hi)) return [hi - 20, hi];
    return [-10, 10];
  });
  const cells = box.map(() => rng.permutation(size));
  return Array.from({ length: size }, (_, i) =>
    region.repair(
      i < given.length
        ? given[i]
        : box.map(([lo, hi], j) => lo + ((cells[j][i] + rng.uniform()) / size) * (hi - lo))
    )
  );
}

/** Two children of two parents; `p` is the better parent. */
export function crossover(
  p: readonly number[],
  q: readonly number[],
  range: Box,
  rng: SearchRandom,
  opts: GeneticOperatorOptions
): [number[], number[]] {
  const n = p.length;
  const kind = opts.crossover ?? 'sbx';
  const c1 = p.slice();
  const c2 = q.slice();
  if (kind === 'scattered') {
    for (let j = 0; j < n; j++) if (rng.uniform() < 0.5) [c1[j], c2[j]] = [c2[j], c1[j]];
    return [c1, c2];
  }
  if (kind === 'intermediate') {
    for (let j = 0; j < n; j++) {
      const t = rng.uniform();
      c1[j] = p[j] + t * (q[j] - p[j]);
      c2[j] = q[j] + t * (p[j] - q[j]);
    }
    return [c1, c2];
  }
  if (kind === 'heuristic') {
    for (let j = 0; j < n; j++) {
      c1[j] = q[j] + 1.2 * (p[j] - q[j]);
      c2[j] = q[j] + rng.uniform() * (p[j] - q[j]);
    }
    return [c1, c2];
  }
  const eta = opts.crossoverIndex ?? 15;
  for (let j = 0; j < n; j++) {
    if (rng.uniform() > 0.5 && n > 1) continue;
    const a = Math.min(p[j], q[j]);
    const b = Math.max(p[j], q[j]);
    if (b - a < 1e-14 * Math.max(1, Math.abs(a))) continue;
    const u = rng.uniform();
    const spread = (gap: number): number => {
      const alpha = 2 - (1 + (2 * Math.max(0, gap)) / (b - a)) ** -(eta + 1);
      return u <= 1 / alpha
        ? (u * alpha) ** (1 / (eta + 1))
        : (1 / (2 - u * alpha)) ** (1 / (eta + 1));
    };
    const x = 0.5 * (a + b - spread(a - range[j][0]) * (b - a));
    const y = 0.5 * (a + b + spread(range[j][1] - b) * (b - a));
    [c1[j], c2[j]] = rng.uniform() < 0.5 ? [x, y] : [y, x];
  }
  return [c1, c2];
}

/** Polynomial mutation (Deb and Goyal 1996). */
export function mutate(
  x: number[],
  range: Box,
  rng: SearchRandom,
  opts: GeneticOperatorOptions,
  atLeastOne: boolean
): number[] {
  const n = x.length;
  const rate = opts.mutationRate ?? 1 / n;
  const eta = opts.mutationIndex ?? 20;
  const forced = atLeastOne ? rng.integer(n) : -1;
  return x.map((v, j) => {
    if (j !== forced && rng.uniform() >= rate) return v;
    const [lo, hi] = range[j];
    const width = hi - lo;
    if (!(width > 0)) return v;
    const d1 = Math.min(1, Math.max(0, (v - lo) / width));
    const d2 = 1 - d1;
    const u = rng.uniform();
    const delta =
      u < 0.5
        ? (2 * u + (1 - 2 * u) * (1 - d1) ** (eta + 1)) ** (1 / (eta + 1)) - 1
        : 1 - (2 * (1 - u) + 2 * (u - 0.5) * (1 - d2) ** (eta + 1)) ** (1 / (eta + 1));
    return Math.min(hi, Math.max(lo, v + delta * width));
  });
}
