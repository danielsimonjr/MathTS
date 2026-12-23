/**
 * Ripley's K, simulation and fit test of the cluster point processes (#1692).
 *
 * The K functions omitted the cluster term for d >= 3 (Cauchy also for d = 1), the simulation lost
 * the clusters whose center is far away, and a ball region became its bounding box. The reference
 * values are integrals by mpmath (`cluster-distances-ref.py`).
 */

import { describe, it, expect } from 'vitest';
import {
  CauchyPointProcess,
  FindPointProcessParameters,
  MaternPointProcess,
  NeymanScottPointProcess,
  PenttinenPointProcess,
  PointProcessFitTest,
  PoissonPointProcess,
  ThomasPointProcess,
  normalDist,
  type SpatialPointProcess,
} from '../../src/index.js';
import { simulatePointProcess } from '../../src/stochastic-processes/point-processes.js';
import ref from './cluster-distances-ref.json';

const relativeError = (actual: number, expected: number): number =>
  Math.abs(actual - expected) / Math.abs(expected);

const square = [
  [0, 1],
  [0, 1],
] as const;

describe('ripleyK of the cluster processes', () => {
  it.each([
    ['thomas', ThomasPointProcess],
    ['cauchy', CauchyPointProcess],
    ['matern', MaternPointProcess],
  ] as const)('%s has the cluster term in every dimension', (name, build) => {
    for (const { scale, d, r, value } of ref.K[name]) {
      const k = build(ref.mu, 2, scale, d).ripleyK(r);
      expect(relativeError(k, value), `d = ${d}, r = ${r}`).toBeLessThan(1e-12);
    }
  });

  it('is 0 at r = 0 and tends to the K of a Poisson process plus 1 / mu', () => {
    for (const d of [1, 2, 3, 6]) {
      for (const build of [ThomasPointProcess, CauchyPointProcess, MaternPointProcess]) {
        expect(build(3, 2, 0.4, d).ripleyK(0)).toBe(0);
        const excess = build(1e-9, 2, 1e-7, d).ripleyK(1) * 1e-9;
        // The Cauchy law keeps a tail of the order b / r; v_d mu is below 6e-9.
        expect(Math.abs(excess - 1)).toBeLessThan(1e-6);
      }
    }
  });

  it('makes a minimum-contrast fit in three dimensions possible', () => {
    const cube = [...square, [0, 1]] as const;
    const process = ThomasPointProcess(30, 12, 0.04, 3);
    const data = simulatePointProcess(process, cube, { seed: 11 });
    const { sigma, mu } = FindPointProcessParameters(data, 'ThomasPointProcess').params;
    expect(Math.abs(Number(sigma) / 0.04 - 1)).toBeLessThan(0.2);
    expect(Math.abs(Number(mu) / 30 - 1)).toBeLessThan(0.5);
  });

  it('PenttinenPointProcess has the exact ball overlap in five dimensions', () => {
    // Integral of (15 / 8) (1 - x^2)^2 from u to 1, with u = r / (2 rp).
    const u = 0.35;
    const overlap = 1 - (15 / 8) * u + (5 / 4) * u ** 3 - (3 / 8) * u ** 5;
    const { pairInteraction } = PenttinenPointProcess(1, 0.3, 1, 5);
    expect(pairInteraction?.(2 * u)).toBeCloseTo(0.3 ** overlap, 14);
  });
});

describe('simulation of the cluster processes', () => {
  it('gives the mean and the pair count of a Cauchy cluster process', () => {
    const { mu, lambda, b, mean, pairs } = ref.cauchySquare;
    const process = CauchyPointProcess(mu, lambda, b, 2);
    const runs = 4000;
    const counts = Array.from(
      { length: runs },
      (_, seed) => simulatePointProcess(process, square, { seed: seed + 1 }).points.length
    );
    const check = (xs: number[], expected: number): void => {
      const m = xs.reduce((a, x) => a + x, 0) / runs;
      const v = xs.reduce((a, x) => a + (x - m) ** 2, 0) / (runs - 1);
      // Four standard errors; the bounded simulation was 16 standard errors too low.
      expect(Math.abs(m - expected)).toBeLessThan(4 * Math.sqrt(v / runs));
    };
    check(counts, mean);
    check(
      counts.map((n) => n * (n - 1)),
      pairs
    );
  });

  it('has the density mu lambda for each cluster process', () => {
    const processes: SpatialPointProcess[] = [
      MaternPointProcess(6, 3, 0.3, 2),
      ThomasPointProcess(6, 3, 0.3, 2),
      CauchyPointProcess(6, 3, 0.3, 2),
      NeymanScottPointProcess(6, 3, normalDist(0.5, 0.4), 2),
    ];
    const runs = 1500;
    for (const process of processes) {
      let sum = 0;
      for (let seed = 1; seed <= runs; seed++) {
        sum += simulatePointProcess(process, square, { seed }).points.length;
      }
      // The variance of a count is at most mu lambda (1 + lambda) = 72; four standard errors.
      expect(Math.abs(sum / runs - 18), process.kind).toBeLessThan(4 * Math.sqrt(72 / runs));
    }
  });
});

describe('point processes in a ball', () => {
  const disk = { center: [2, -1], radius: 0.5 } as const;

  it('keeps the ball of simulated data in the fit test', () => {
    const data = simulatePointProcess(PoissonPointProcess(400, 2), disk, { seed: 7 });
    expect(data.region?.kind).toBe('ball');
    const result = PointProcessFitTest(data, PoissonPointProcess(400, 2), { seed: 3 });
    const { region, quadrat } = result;
    expect(region.kind).toBe('ball');
    expect(relativeError(region.volume, Math.PI / 4)).toBeLessThan(1e-14);
    expect(quadrat.counts).toHaveLength(16);
    expect(quadrat.counts.reduce((a, c) => a + c, 0)).toBe(data.points.length);
  });

  it('accepts a Poisson sample in a disk (the bounding box rejected it)', () => {
    const process = PoissonPointProcess(400, 2);
    let rejected = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const data = simulatePointProcess(process, disk, { seed });
      const p = PointProcessFitTest(data, process, { method: 'Quadrat' }).pValue;
      if (p < 0.05) rejected++;
    }
    // Binomial(200, 0.05): the mean is 10 and the 0.9999 quantile is 23.
    expect(rejected).toBeLessThanOrEqual(23);
  });

  it('gives NaN for the K function of a process without a closed form', () => {
    const data = simulatePointProcess(PoissonPointProcess(60, 2), square, { seed: 5 });
    const process = NeymanScottPointProcess(20, 3, normalDist(0, 0.1), 2);
    const result = PointProcessFitTest(data, process, { seed: 1, simulations: 9 });
    expect(result.ripleyK.theoretical.every(Number.isNaN)).toBe(true);
    expect(Number.isFinite(result.ripleyK.maxLDeviation)).toBe(true);
    expect(result.pValue).toBeGreaterThan(0);
  });
});
