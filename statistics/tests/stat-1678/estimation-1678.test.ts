/**
 * Maximum likelihood, kernel estimates, Pareto tails, process slices and system lifetimes of
 * #1678 against `estimation-1678-ref.json` (mpmath roots of the score equations; NumPy kernel sums
 * and statsmodels; SciPy). MATLAB is not available, and Octave has none of these functions, so the
 * reference is the definition of each estimate. Values that follow from a formula in one line are
 * written out in the test.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as api from '../../src/analysis.js';
import { type Distribution } from '../../src/families/types.js';
import { fitdist } from '../../src/named-distributions/fitdist.js';
import { relClose } from './compare.js';

interface MleRecord {
  name: string;
  x: number[];
  censoring?: number[];
  start?: number[];
  phat: number[];
  covariance: number[][];
  nll: number;
}
interface Curves {
  pdf: number[];
  cdf: number[];
}
const ref = JSON.parse(
  readFileSync(new URL('./reference-values/estimation-1678-ref.json', import.meta.url), 'utf8')
) as {
  mle: MleRecord[];
  kde: {
    x: number[];
    pts: number[];
    weights: number[];
    bandwidth: number;
    bandwidth_log: number;
    kernels: Record<'normal' | 'box' | 'triangle' | 'epanechnikov', Curves>;
    weighted: Curves;
    positive: Curves;
    reflected: Curves;
    interval: Curves & { x: number[] };
    multi: Curves & { x: number[][]; pts: number[][]; bandwidth: number[] };
  };
  tails: {
    x: number[];
    q: [number, number];
    lower: number[];
    upper: number[];
    points: number[];
    cdf: number[];
    mean: number;
    variance: number;
  };
  process: {
    cir: { x: number[]; pdf: number[]; cdf: number[]; mean: number; var: number };
    cir_stationary: { x: number[]; cdf: number[] };
    gbm: { x: number[]; cdf: number[]; mean: number };
    ou: [number, number];
    bridge: [number, number];
    markov: number[];
    markov_stationary: number[];
    ctmc: number[];
    ctmc_stationary: number[];
    walk: number[];
    fbm: number[][];
    arma: [number, number, number];
  };
};
const all = (got: readonly number[], want: readonly number[], rel: number, what: string, abs = 0) =>
  want.forEach((v, i) => relClose(got[i], v, rel, `${what}[${i}]`, abs));

/** Natural parameters of a user model, in the order of the reference. */
const custom: Record<string, api.MleOptions> = {
  'custom-gamma': {
    pdf: (x, a, b) => api.gammaDist(a, { scale: b }).pdf(x),
    lowerBound: 0,
  },
  'custom-weibull-censored': {
    logpdf: (x, a, b) => Math.log(b / a) + (b - 1) * Math.log(x / a) - (x / a) ** b,
    cdf: (x, a, b) => -Math.expm1(-((x / a) ** b)),
    lowerBound: 0,
  },
  'truncated-normal': {
    pdf: (x, m, s) => api.normalDist(m, s).pdf(x),
    cdf: (x, m, s) => api.normalDist(m, s).cdf(x),
    truncationBounds: [0, 4],
    lowerBound: [-Infinity, 0],
  },
};

/** Scale of the limits of `fitdist`: that of the Octave `*fit` functions, where they exist. */
const FITTED: Record<string, ('real' | 'log')[]> = {
  Logistic: ['real', 'log'],
  Loglogistic: ['real', 'log'],
  Nakagami: ['real', 'log'],
  NegativeBinomial: ['real', 'real'],
  Rician: ['log', 'log'],
  Stable: ['real', 'real', 'log', 'real'],
  tLocationScale: ['real', 'log', 'log'],
};

describe('fitdist of the families of #1678', () => {
  for (const [name, scales] of Object.entries(FITTED)) {
    it(
      name,
      () => {
        const e = ref.mle.find((r) => r.name === name) as MleRecord;
        const fit = fitdist(e.x, name);
        expect(fit.distributionName).toBe(name);
        all(fit.parameterValues, e.phat, 2e-6, 'estimate', 1e-6);
        relClose(fit.negloglik(), e.nll, 1e-10, 'negative log-likelihood');
        // A finite-difference Hessian; its scale is that of the variances.
        fit.parameterCovariance.forEach((row, i) =>
          row.forEach((v, j) => {
            const size = Math.sqrt(e.covariance[i][i] * e.covariance[j][j]);
            expect(Math.abs(v - e.covariance[i][j]) / size).toBeLessThan(1e-4);
          })
        );
        const [lower, upper] = fit.paramci();
        e.phat.forEach((v, i) => {
          const half = 1.959963984540054 * Math.sqrt(e.covariance[i][i]);
          const [lo, hi] =
            scales[i] === 'log'
              ? [v * Math.exp(-half / v), v * Math.exp(half / v)]
              : [v - half, v + half];
          relClose(lower[i], lo, 1e-4, `lower ${i}`, 1e-4);
          relClose(upper[i], hi, 1e-4, `upper ${i}`, 1e-4);
        });
      },
      30000
    );
  }

  it('reads frequencies and censoring', () => {
    const repeated = fitdist([1, 1, 1, 2, 5, 5, 9], 'Logistic');
    const weighted = fitdist([1, 2, 5, 9], 'Logistic', { frequency: [3, 1, 2, 1] });
    all(weighted.parameterValues, repeated.parameterValues, 1e-6, 'weighted');
    const x = [1, 2, 3, 4, 5, 5, 5];
    const censored = fitdist(x, 'Loglogistic', { censoring: [0, 0, 0, 0, 0, 1, 1] });
    const [mu, sigma] = censored.parameterValues;
    // -log density and -log survivor function of the log-logistic law, written out.
    const nll = (m: number, s: number): number =>
      x.reduce((acc, v, i) => {
        const z = (Math.log(v) - m) / s;
        const tail = Math.log1p(Math.exp(z));
        return acc + (i > 4 ? tail : 2 * tail - z + Math.log(s * v));
      }, 0);
    relClose(censored.negloglik(), nll(mu, sigma), 1e-12, 'censored');
    for (const [dm, ds] of [
      [0.01, 0],
      [-0.01, 0],
      [0, 0.01],
      [0, -0.01],
    ]) {
      expect(nll(mu + dm, sigma + ds)).toBeGreaterThan(censored.negloglik());
    }
  });

  it('handles estimates on the boundary and rejects impossible data', () => {
    // The Rician estimate of these data is s = 0, the Rayleigh law.
    const spread = [0.1, 0.1, 0.2, 0.1, 5, 0.3, 0.1];
    const rician = fitdist(spread, 'Rician');
    expect(rician.parameterValues[0]).toBeLessThan(1e-2);
    relClose(rician.negloglik(), fitdist(spread, 'Rayleigh').negloglik(), 1e-10, 'Rayleigh limit');
    // Without overdispersion the negative binomial likelihood increases to the Poisson limit.
    expect(() => fitdist([2, 3, 2, 3], 'NegativeBinomial')).toThrow(/variance above the mean/);
    expect(() => fitdist([1.5, 2], 'NegativeBinomial')).toThrow(/integer/);
    expect(() => fitdist([1, -2], 'Nakagami')).toThrow(/positive/);
  });
});

describe('mle and mlecov', () => {
  for (const e of ref.mle) {
    it(
      e.name,
      () => {
        const model = custom[e.name];
        const r = api.mle(
          e.x,
          model ? { ...model, start: e.start, censoring: e.censoring } : { distribution: e.name }
        );
        // The likelihood is flat to second order, so 1e-15 in its value is about 1e-7 in the place of
        // the maximum; the minimizer is polished to about 1e-8.
        all(r.phat, e.phat, 2e-6, 'phat', 1e-6);
        relClose(r.negativeLogLikelihood, e.nll, 1e-10, 'negative log-likelihood');
        // The limits need the covariance, a finite-difference Hessian.
        if (model) {
          r.parameterCovariance.forEach((row, i) => all(row, e.covariance[i], 1e-4, `cov ${i}`));
          const se = r.parameterCovariance.map((row, i) => Math.sqrt(row[i]));
          r.phat.forEach((v, i) => {
            relClose(r.pci[0][i], v - 1.959963984540054 * se[i], 1e-9, 'lower limit', 1e-9);
            relClose(r.pci[1][i], v + 1.959963984540054 * se[i], 1e-9, 'upper limit', 1e-9);
          });
        }
      },
      20000
    );
  }
  it('has closed forms for the normal, exponential and censored exponential laws', () => {
    const r = api.mle([1, 2, 3, 4, 5]);
    expect(r.phat[0]).toBe(3);
    relClose(r.phat[1], Math.SQRT2, 1e-15, 'sigma');
    // Censored exponential: events over the total time.
    const x = [2, 5, 7, 9];
    const rate = api.mle(x, {
      pdf: (v, b) => b * Math.exp(-b * v),
      cdf: (v, b) => -Math.expm1(-b * v),
      censoring: [0, 0, 1, 1],
      start: 1,
      lowerBound: 0,
    });
    relClose(rate.phat[0], 2 / 23, 1e-7, 'rate');
    relClose(rate.parameterCovariance[0][0], 2 / 23 ** 2, 1e-4, 'variance');
    // The same data by counts, and by the likelihood of the whole sample.
    const counted = api.mle([1, 2, 6], {
      nloglf: ([b], data, _c, f) => data.reduce((s, v, i) => s + f[i] * (b * v - Math.log(b)), 0),
      frequency: [2, 1, 1],
      start: 1,
      lowerBound: 0,
    });
    relClose(counted.phat[0], 4 / 10, 1e-7, 'counted rate');
  });
  it('mlecov is the inverse information', () => {
    const cov = api.mlecov([0.5], [1, 2, 3], { logpdf: (x, r) => Math.log(r) - r * x });
    relClose(cov[0][0], 0.25 / 3, 1e-6, 'variance');
    const e = ref.mle[0];
    const c = api.mlecov(e.phat, e.x, { pdf: custom['custom-gamma'].pdf });
    c.forEach((row, i) => all(row, e.covariance[i], 1e-5, `cov ${i}`));
  });
  it('a bound holds the estimate', () => {
    const r = api.mle([1, 2, 3], {
      logpdf: (x, m) => -((x - m) ** 2) / 2,
      start: 0.5,
      upperBound: 1,
    });
    relClose(r.phat[0], 1, 1e-6, 'bounded mean');
  });
  it('rejects bad input', () => {
    expect(() => api.mle([])).toThrow(RangeError);
    expect(() => api.mle([1, NaN])).toThrow(RangeError);
    expect(() => api.mle([1, 2], { distribution: 'Nope' })).toThrow();
    expect(() => api.mle([1, 2], { pdf: () => 1 })).toThrow(TypeError);
    expect(() => api.mle([1, 2], { logpdf: () => 0, start: 1, censoring: [0, 1] })).toThrow(
      TypeError
    );
    expect(() => api.mlecov([1], [1, 2], {})).toThrow(TypeError);
  });
});

describe('negloglik and proflik', () => {
  const x = [1, 2, 3, 4, 5];
  it('negloglik of a fit and of an object', () => {
    const s2 = 2.5;
    const want = 2.5 * Math.log(2 * Math.PI * s2) + 10 / (2 * s2);
    relClose(api.negloglik(fitdist(x, 'Normal')), want, 1e-12, 'normal');
    relClose(api.negloglik(api.normalDist(3, Math.sqrt(s2)), x), want, 1e-12, 'object');
    expect(() => api.negloglik(api.normalDist(0, 1))).toThrow(TypeError);
  });
  it('profiles have their closed forms', () => {
    const fit = fitdist(x, 'Normal');
    const p = api.proflik(fit, 'mu', [2, 3, 4.5]);
    // Maximum over sigma: s^2 = mean (x - mu)^2.
    p.param.forEach((mu, i) => {
      const s2 = x.reduce((s, v) => s + (v - mu) ** 2, 0) / 5;
      relClose(p.ll[i], -2.5 * (Math.log(2 * Math.PI * s2) + 1), 1e-10, `ll(${mu})`);
      relClose(p.parameters[i][1], Math.sqrt(s2), 1e-6, `sigma(${mu})`);
    });
    // Weibull shape b: the scale is (mean x^b)^(1/b).
    const w = api.proflik(fitdist(x, 'Weibull'), 1, [1.5, 3]);
    w.param.forEach((b, i) => {
      const a = (x.reduce((s, v) => s + v ** b, 0) / 5) ** (1 / b);
      const ll = x.reduce((s, v) => s + Math.log(b / a) + (b - 1) * Math.log(v / a), 0) - 5;
      relClose(w.ll[i], ll, 1e-9, `ll(${b})`);
    });
    const grid = api.proflik(fit, 'mu');
    expect(grid.ll.length).toBe(21);
    expect(() => api.proflik(fit, 'nu')).toThrow(RangeError);
    expect(() => api.proflik(fit, 5)).toThrow(RangeError);
  });
});

describe('makedist', () => {
  it('takes names, positions and defaults', () => {
    const d = api.makedist('Normal', { mu: 75, sigma: 10 });
    expect([d.mean, d.std, d.distributionName]).toEqual([75, 10, 'Normal']);
    relClose(d.iqr(), 20 * 0.6744897501960817, 1e-12, 'iqr');
    expect(api.makedist('weibull', 2, 1.5).parameterValues).toEqual([2, 1.5]);
    relClose(d.truncate(75, Infinity).mean, 75 + 10 * Math.sqrt(2 / Math.PI), 1e-10, 'truncated');
    const r = d.random(2, 3) as number[][];
    expect([r.length, r[0].length]).toEqual([2, 3]);
    for (const name of api.makedist()) {
      let made: string;
      try {
        made = api.makedist(name).distributionName;
      } catch (error) {
        // A family without a default for a parameter says which one it needs.
        expect((error as Error).message).toMatch(/needs/);
        continue;
      }
      expect(made).toBe(name);
    }
  });
  it('Multinomial and PiecewiseLinear', () => {
    const m = api.makedist('Multinomial', { probabilities: [0.2, 0.3, 0.5] });
    expect([m.pmf(1), m.pmf(3), m.pmf(4)]).toEqual([0.2, 0.5, 0]);
    relClose(m.mean, 2.3, 1e-15, 'mean');
    const p = api.makedist('PiecewiseLinear', { x: [0, 1, 3], Fx: [0, 0.6, 1] });
    relClose(p.cdf(2), 0.8, 1e-15, 'cdf');
    relClose(p.pdf(2), 0.2, 1e-15, 'pdf');
    // Mean and variance of the mixture 0.6 U(0, 1) + 0.4 U(1, 3).
    relClose(p.mean, 1.1, 1e-14, 'mean');
    relClose(p.variance, 0.6 / 3 + (0.4 * 26) / 6 - 1.21, 1e-13, 'variance');
    relClose(p.quantile(0.7), 1.5, 1e-14, 'quantile');
  });
  it('rejects bad input', () => {
    expect(() => api.makedist('Nope')).toThrow();
    expect(() => api.makedist('Normal', { nu: 1 })).toThrow(TypeError);
    expect(() => api.makedist('Normal', { sigma: -1 })).toThrow(RangeError);
    expect(() => api.piecewiseLinearDist([0, 0], [0, 1])).toThrow(RangeError);
    expect(() => api.piecewiseLinearDist([0, 1], [0, 0.9])).toThrow(RangeError);
  });
});

describe('ksdensity', () => {
  const { x, pts, kernels } = ref.kde;
  const run = (options: api.KsdensityOptions, e: Curves, data = x): void => {
    const f = (name: api.KsdensityFunction) =>
      api.ksdensity(data, pts, { ...options, function: name }).f;
    all(f('pdf'), e.pdf, 1e-12, 'pdf', 1e-16);
    all(f('cdf'), e.cdf, 1e-12, 'cdf', 1e-15);
    all(
      f('survivor'),
      e.cdf.map((v) => 1 - v),
      1e-10,
      'survivor',
      1e-15
    );
    all(
      f('cumhazard'),
      e.cdf.map((v) => -Math.log(1 - v)),
      1e-10,
      'cumhazard',
      1e-15
    );
  };
  for (const kernel of ['normal', 'box', 'triangle', 'epanechnikov'] as const) {
    it(`kernel ${kernel}, default bandwidth`, () => {
      run({ kernel }, kernels[kernel]);
      relClose(api.ksdensity(x, pts, { kernel }).bandwidth, ref.kde.bandwidth, 1e-13, 'h');
    });
  }
  it('weights, positive support, reflection, interval', () => {
    run({ bandwidth: 0.8, weights: ref.kde.weights }, ref.kde.weighted);
    run({ support: 'positive' }, ref.kde.positive);
    relClose(
      api.ksdensity(x, pts, { support: 'positive' }).bandwidth,
      ref.kde.bandwidth_log,
      1e-13,
      'h'
    );
    run(
      { support: 'positive', boundaryCorrection: 'reflection', bandwidth: 0.8 },
      ref.kde.reflected
    );
    run({ support: [0, 12], bandwidth: 0.5 }, ref.kde.interval, ref.kde.interval.x);
  });
  it('icdf inverts cdf, and the default grid covers the data', () => {
    const q = api.ksdensity(x, [0, 0.2, 0.9, 2], { function: 'icdf' }).f;
    expect([q[0], q[3]]).toEqual([-Infinity, NaN]);
    all(api.ksdensity(x, q.slice(1, 3), { function: 'cdf' }).f, [0.2, 0.9], 1e-11, 'round trip');
    const r = api.ksdensity(x);
    expect(r.xi.length).toBe(100);
    relClose(r.xi[0], Math.min(...x) - 3 * r.bandwidth, 1e-12, 'first point', 1e-12);
    const mass = r.f.reduce((s, v) => s + v, 0) * (r.xi[1] - r.xi[0]);
    relClose(mass, 1, 2e-3, 'mass on the grid');
    expect(api.ksdensity(x, null, { support: 'positive' }).xi[0]).toBeGreaterThan(0);
  });
  it('rejects bad input', () => {
    expect(() => api.ksdensity([])).toThrow(RangeError);
    expect(() => api.ksdensity([1, 2], [1], { bandwidth: 0 })).toThrow(RangeError);
    expect(() => api.ksdensity([-1, 2], [1], { support: 'positive' })).toThrow(RangeError);
    expect(() => api.ksdensity([1, 2], [1], { kernel: 'cone' as never })).toThrow(TypeError);
    expect(() => api.ksdensity([1, 2], [1], { width: 1 } as never)).toThrow(TypeError);
  });
});

describe('mvksdensity', () => {
  const { multi, pts, positive, bandwidth_log, x } = ref.kde;
  it('against statsmodels KDEMultivariate', () => {
    const bandwidth = [0.9, 0.6];
    all(api.mvksdensity(multi.x, multi.pts, { bandwidth }).f, multi.pdf, 1e-11, 'pdf');
    const cdf = api.mvksdensity(multi.x, multi.pts, { bandwidth, function: 'cdf' }).f;
    all(cdf, multi.cdf, 1e-10, 'cdf');
    all(api.mvksdensity(multi.x, multi.pts).bandwidth, multi.bandwidth, 1e-12, 'bandwidth');
  });
  it('one column is ksdensity', () => {
    const column = (v: number[]): number[][] => v.map((a) => [a]);
    const options = { support: 'positive', bandwidth: bandwidth_log } as const;
    all(api.mvksdensity(column(x), column(pts), options).f, positive.pdf, 1e-12, 'pdf');
    const upper = api.mvksdensity(column(x), column(pts), { ...options, function: 'survivor' }).f;
    all(
      upper,
      positive.cdf.map((v) => 1 - v),
      1e-11,
      'survivor',
      1e-15
    );
  });
  it('rejects bad input', () => {
    expect(() => api.mvksdensity([[1, 2]], [[1]], { bandwidth: 1 })).toThrow(RangeError);
    expect(() => api.mvksdensity([1, 2] as never, [[1]], { bandwidth: 1 })).toThrow(TypeError);
    expect(() => api.mvksdensity([[1, 2]], [[1, 1]], { bandwidth: [1] })).toThrow(RangeError);
  });
});

describe('paretotails', () => {
  const { x, q, lower, upper, points, cdf } = ref.tails;
  it('boundaries, tail fits and distribution function', () => {
    const d = api.paretotails(x, 0.1, 0.9);
    all(d.boundary().q, q, 1e-13, 'boundary');
    expect(d.boundary().p).toEqual([0.1, 0.9]);
    expect(d.nsegments).toBe(3);
    all(d.lowerparams!, lower, 1e-6, 'lower tail', 1e-6);
    all(d.upperparams!, upper, 1e-6, 'upper tail', 1e-6);
    points.forEach((v, i) => relClose(d.cdf(v), cdf[i], 1e-6, `cdf(${v})`));
    expect(points.map(d.segment)).toEqual([0, 0, 1, 2, 2]);
    for (const p of [1e-5, 0.05, 0.1, 0.5, 0.95, 0.99999]) {
      relClose(d.cdf(d.quantile(p)), p, 1e-11, `round trip ${p}`);
      relClose(d.sf(d.isf(p)), p, 1e-11, `upper round trip ${p}`);
    }
    relClose(d.mean, ref.tails.mean, 1e-6, 'mean', 1e-6);
    relClose(d.variance, ref.tails.variance, 1e-5, 'variance');
  });
  it('one tail, and a kernel center', () => {
    const one = api.paretotails(x, 0, 0.9);
    expect([one.nsegments, one.lowerparams]).toEqual([2, null]);
    const k = api.paretotails(x, 0.1, 0.9, { center: 'kernel' });
    for (const p of [0.01, 0.1, 0.4, 0.9, 0.97]) relClose(k.cdf(k.quantile(p)), p, 1e-9, 'kernel');
    expect(() => api.paretotails(x, 0.9, 0.1)).toThrow(RangeError);
    expect(() => api.paretotails([1, 2, 3], 0.1, 0.9)).toThrow(RangeError);
  });
});

describe('sliceDist and stationaryDist', () => {
  const p = ref.process;
  const P = [
    [0.9, 0.1, 0],
    [0.2, 0.5, 0.3],
    [0.1, 0.4, 0.5],
  ];
  const Q = [
    [-1, 0.7, 0.3],
    [0.4, -0.9, 0.5],
    [0.2, 0.2, -0.4],
  ];
  const p0 = [0.2, 0.3, 0.5];
  const masses = (d: Distribution, from = 0): number[] => [0, 1, 2].map((k) => d.pmf(from + k));

  it('diffusions', () => {
    const cir = api.CoxIngersollRossProcess(0.8, 0.5, 1.2, 2);
    const d = api.sliceDist(cir, 0.7);
    all(p.cir.x.map(d.pdf), p.cir.pdf, 1e-10, 'CIR pdf');
    all(p.cir.x.map(d.cdf), p.cir.cdf, 1e-10, 'CIR cdf');
    relClose(d.mean, p.cir.mean, 1e-12, 'CIR mean');
    relClose(d.variance, p.cir.var, 1e-12, 'CIR variance');
    const s = api.stationaryDist(cir);
    all(p.cir_stationary.x.map(s.cdf), p.cir_stationary.cdf, 1e-11, 'CIR limit');
    const g = api.sliceDist(api.GeometricBrownianMotionProcess(0.1, 0.3, 1.5), 2);
    all(p.gbm.x.map(g.cdf), p.gbm.cdf, 1e-11, 'GBM');
    relClose(g.mean, p.gbm.mean, 1e-12, 'GBM mean');
    const ou = api.OrnsteinUhlenbeckProcess(0.8, 0.5, 1.2, 2);
    const o = api.sliceDist(ou, 0.7);
    all([o.mean, o.variance], p.ou, 1e-12, 'OU');
    relClose(api.stationaryDist(ou).variance, 0.25 / 2.4, 1e-13, 'OU limit');
    const b = api.sliceDist(api.BrownianBridgeProcess(0.7, [0, 1], [2, 3]), 0.5);
    all([b.mean, b.variance], p.bridge, 1e-12, 'bridge');
    const w = api.sliceDist(api.WienerProcess(1, 2), 4);
    all([w.mean, w.variance], [4, 16], 1e-14, 'Wiener');
  });
  it('joint slices of Gaussian processes', () => {
    const f = api.sliceDist(api.FractionalBrownianMotionProcess(0, 1.5, 0.3), [0.5, 1, 2.5]);
    f.cov.forEach((row, i) => all(row, p.fbm[i], 1e-12, `cov ${i}`));
    expect(api.sliceDist(api.WienerProcess(), [1, 2]).cov).toEqual([
      [1, 1],
      [1, 2],
    ]);
    const arma = api.sliceDist(api.ARMAProcess([0.6, -0.2], [0.4], 2), [0, 1, 4]);
    all(arma.cov[0], p.arma, 1e-9, 'ARMA autocovariance');
  });
  it('chains, walks and counting processes', () => {
    const chain = api.DiscreteMarkovProcess(p0, P);
    const values = [1, 2, 3].map((k) => api.sliceDist(chain, 6).pmf(k));
    const from = values[2] > 0 ? 1 : 0;
    all(masses(api.sliceDist(chain, 6), from), p.markov, 1e-12, 'chain');
    all(masses(api.stationaryDist(chain), from), p.markov_stationary, 1e-11, 'chain limit');
    const ctmc = api.ContinuousMarkovProcess(p0, Q);
    all(masses(api.sliceDist(ctmc, 1.3), from), p.ctmc, 1e-10, 'continuous chain');
    all(masses(api.stationaryDist(ctmc), from), p.ctmc_stationary, 1e-11, 'its limit');
    const walk = api.sliceDist(api.RandomWalkProcess(0.5, 0.3), 12);
    all(
      p.walk.map((_, i) => walk.pmf(i - 12)),
      p.walk,
      1e-11,
      'walk'
    );
    relClose(
      api.sliceDist(api.PoissonProcess(3), 2).pmf(4),
      (Math.exp(-6) * 6 ** 4) / 24,
      1e-12,
      'P'
    );
    relClose(
      api.sliceDist(api.BinomialProcess(0.3), 5).pmf(2),
      10 * 0.09 * 0.343,
      1e-12,
      'binomial'
    );
    const ip = api.sliceDist(
      api.InhomogeneousPoissonProcess((t) => 2 * t),
      3
    );
    relClose(ip.mean, 9, 1e-8, 'integrated rate');
    // Telegraph process: P(same state) = (1 + exp(-2 rate t)) / 2.
    const tele = api.sliceDist(api.TelegraphProcess(0.4), 2);
    relClose(Math.abs(tele.variance), 1 - tele.mean ** 2, 1e-12, 'telegraph values are 1 and -1');
  });
  it('queues', () => {
    // M/M/1: geometric with rho; M/M/c by the Erlang formulas, from the balance equations.
    const one = api.stationaryDist(api.QueueingProcess(2, 5));
    all([0, 1, 5].map(one.pmf), [0.6, 0.24, 0.6 * 0.4 ** 5], 1e-12, 'M/M/1');
    relClose(one.mean, 0.4 / 0.6, 1e-11, 'M/M/1 mean');
    expect(() => api.stationaryDist(api.QueueingProcess(5, 2))).toThrow(RangeError);
  });
  it('says what it cannot do', () => {
    expect(() => api.stationaryDist(api.WienerProcess())).toThrow(RangeError);
    expect(() => api.sliceDist(api.GARCHProcess(0.1, [0.2], [0.3]), 2)).toThrow(TypeError);
    expect(() => api.sliceDist({} as never, 1)).toThrow(TypeError);
    expect(() => api.sliceDist(api.WienerProcess(), -1)).toThrow(RangeError);
    expect(() => api.sliceDist(api.PoissonProcess(1), [1, 2])).toThrow(TypeError);
  });
});

describe('reliabilityDist', () => {
  const { exponentialDist: exp } = api;
  it('systems of exponential components', () => {
    const parts = [exp(1), exp(2), exp(0.5)];
    const s = api.reliabilityDist('series', parts);
    relClose(s.sf(0.7), Math.exp(-3.5 * 0.7), 1e-13, 'series sf');
    relClose(s.mean, 1 / 3.5, 1e-10, 'series mean');
    const F = [1, 2, 0.5].map((r) => -Math.expm1(-r * 0.7));
    const par = api.reliabilityDist('parallel', parts);
    relClose(par.cdf(0.7), F[0] * F[1] * F[2], 1e-13, 'parallel cdf');
    // Inclusion and exclusion.
    const mean = 1 + 0.5 + 2 - 1 / 3 - 1 / 1.5 - 1 / 2.5 + 1 / 3.5;
    relClose(par.mean, mean, 1e-10, 'parallel mean');
    const two = api.reliabilityDist({ kind: 'kOfN', k: 2 }, [exp(1), exp(1), exp(1)]);
    const R = Math.exp(-0.4);
    relClose(two.sf(0.4), 3 * R ** 2 - 2 * R ** 3, 1e-13, '2 of 3');
    relClose(two.pdf(0.4), 6 * R ** 2 - 6 * R ** 3, 1e-11, '2 of 3 density');
    relClose(two.mean, 5 / 6, 1e-10, '2 of 3 mean');
    relClose(two.cdf(two.quantile(0.3)), 0.3, 1e-11, 'quantile');
  });
  it('general structures', () => {
    // 1 and (2 or 3), as a function and by its minimal cut sets.
    const parts = [exp(1), exp(2), exp(3)];
    const R = [1, 2, 3].map((r) => Math.exp(-r * 0.3));
    const want = R[0] * (R[1] + R[2] - R[1] * R[2]);
    const structure = api.reliabilityDist(
      { kind: 'structure', n: 3, evaluate: ([a, b, c]) => (a && (b || c) ? 1 : 0) },
      parts
    );
    relClose(structure.sf(0.3), want, 1e-13, 'structure');
    const cuts = api.reliabilityDist({ kind: 'minCutSets', n: 3, cutSets: [[0], [1, 2]] }, parts);
    relClose(cuts.sf(0.3), want, 1e-13, 'cut sets');
  });
  it('rejects bad input', () => {
    expect(() => api.reliabilityDist('series', [])).toThrow(RangeError);
    expect(() => api.reliabilityDist('series', [api.normalDist(0, 1)])).toThrow(RangeError);
    expect(() => api.reliabilityDist({ kind: 'kOfN', k: 4 }, [exp(1)])).toThrow(RangeError);
    expect(() => api.reliabilityDist('ring' as never, [exp(1)])).toThrow(TypeError);
  });
});
