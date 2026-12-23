/**
 * Oracle tests for nlmefit and nlmefitsa (#1643).
 *
 * - The indomethacin example of the MATLAB documentation of nlmefit (R dataset Indometh) with the
 *   published estimates.
 * - ./mixed-effects-ref.py: models with a closed-form likelihood and a model with one nonlinear
 *   random effect whose likelihood is integrated numerically, maximized with SciPy; statsmodels
 *   MixedLM for the standard errors of the linear mixed model.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { nlmefit, nlmefitsa } from '../../../src/index.js';
import { expectClose } from './closeness.js';

interface Table {
  t: number[];
  Y: number[][];
}
interface Estimate {
  beta: number[];
  psi: number[][];
  se: number[];
  mse: number;
  logl: number;
}
type Single = Pick<Estimate, 'beta' | 'mse' | 'logl'> & { sd: number };
interface Ref {
  linear: Table & Record<'ml' | 'full' | 'diagonal' | 'restricted', Estimate>;
  partial: Table & Pick<Estimate, 'beta' | 'mse' | 'logl'> & { sd: number[] };
  single: Table & Record<'exact' | 'fo' | 'foce', Single>;
}
const ref = JSON.parse(
  readFileSync(new URL('./mixed-effects-ref.json', import.meta.url), 'utf8')
) as Ref;

/** Long form of a table with one row per group: x, y, group. */
const long = ({ t, Y }: Table): [number[], number[], number[]] => [
  Y.flatMap(() => t),
  Y.flat(),
  Y.flatMap((_, i) => t.map(() => i + 1)),
];

const INDOMETH: Table = {
  t: [0.25, 0.5, 0.75, 1, 1.25, 2, 3, 4, 5, 6, 8],
  Y: [
    [1.5, 0.94, 0.78, 0.48, 0.37, 0.19, 0.12, 0.11, 0.08, 0.07, 0.05],
    [2.03, 1.63, 0.71, 0.7, 0.64, 0.36, 0.32, 0.2, 0.25, 0.12, 0.08],
    [2.72, 1.49, 1.16, 0.8, 0.8, 0.39, 0.22, 0.12, 0.11, 0.08, 0.08],
    [1.85, 1.39, 1.02, 0.89, 0.59, 0.4, 0.16, 0.11, 0.1, 0.07, 0.07],
    [2.05, 1.04, 0.81, 0.39, 0.3, 0.23, 0.13, 0.11, 0.08, 0.1, 0.06],
    [2.31, 1.44, 1.03, 0.84, 0.64, 0.42, 0.24, 0.17, 0.13, 0.1, 0.09],
  ],
};
const line = (phi: number[], t: number): number => phi[0] + phi[1] * t;
const decay = (phi: number[], t: number): number => phi[0] * Math.exp(-Math.exp(phi[1]) * t);

describe('nlmefit: indomethacin example of the MATLAB documentation', () => {
  const [x, y, g] = long(INDOMETH);
  const start = [1, 1, 1, 1];
  const biexponential = (phi: number[], t: number): number =>
    phi[0] * Math.exp(-Math.exp(phi[1]) * t) + phi[2] * Math.exp(-Math.exp(phi[3]) * t);

  it('estimates four diagonal random effects', () => {
    const { beta, PSI, stats, B } = nlmefit(x, y, g, null, biexponential, start);
    expectClose(beta, [2.8277, 0.7729, 0.4606, -1.3459], 5e-5, 1);
    expectClose(
      PSI.map((r, i) => r[i]),
      [0.3264, 0.025, 0.0124, 0],
      5e-5,
      1
    );
    expect(stats.dfe).toBe(57);
    expect(stats.logl).toBeCloseTo(54.5882, 3);
    expect(stats.mse).toBeCloseTo(0.0066, 4);
    expect(stats.rmse).toBeCloseTo(0.0787, 4);
    expect(stats.errorparam).toBeCloseTo(0.0815, 4);
    expect(stats.aic).toBeCloseTo(-91.1765, 2);
    expect(stats.bic).toBeCloseTo(-93.0506, 2);
    expect(stats.converged).toBe(true);
    expect([B.length, B[0].length]).toEqual([4, 6]);
  });

  it('estimates a block covariance of the first two effects', () => {
    const { stats, PSI } = nlmefit(x, y, g, null, biexponential, start, {
      reParamsSelect: [0, 1, 2],
      covPattern: [
        [1, 1, 0],
        [1, 1, 0],
        [0, 0, 1],
      ],
      tol: 1e-5,
    });
    expect(stats.dfe).toBe(57);
    expect(stats.logl).toBeCloseTo(58.0804, 3);
    expect(PSI[0][1]).toBeGreaterThan(0);
    expect(PSI[0][2]).toBe(0);
    // About 8 s on a busy machine, more when many suites run at the same time.
  }, 120_000);
});

describe('nlmefit: likelihoods with reference values', () => {
  it('equals the linear mixed model with ML and REML', () => {
    const r = ref.linear;
    const [x, y, g] = long(r);
    const full = nlmefit(x, y, g, null, line, [1, 1], { covPattern: 'full' });
    expectClose(full.beta, r.full.beta, 1e-9);
    expectClose(full.PSI, r.full.psi, 1e-8);
    expectClose([full.stats.mse, full.stats.logl], [r.full.mse, r.full.logl], 1e-8);
    // MixedLM stops at a lower likelihood (-35.03257, the maximum is -35.03244); its standard
    // errors differ from ours by 0.18 % and 0.11 %.
    expectClose(full.stats.sebeta, r.ml.se, 3e-3);
    const diagonal = nlmefit(x, y, g, null, line, [1, 1]);
    expectClose(diagonal.PSI, r.diagonal.psi, 1e-8);
    expectClose(diagonal.stats.logl, r.diagonal.logl, 1e-9);
    const reml = nlmefit(x, y, g, null, line, [1, 1], {
      covPattern: 'full',
      approximationType: 'RELME',
    });
    expectClose(reml.PSI, r.restricted.psi, 1e-8);
    expectClose([reml.stats.mse, reml.stats.logl], [r.restricted.mse, r.restricted.logl], 1e-8);
  });

  it('is exact with FO and FOCE for random effects that enter linearly', () => {
    const r = ref.partial;
    const [x, y, g] = long(r);
    const model = (phi: number[], t: number): number => phi[0] * Math.exp(-phi[1] * t) + phi[2];
    for (const approximationType of ['FO', 'FOCE'] as const) {
      const fit = nlmefit(x, y, g, null, model, [4, 1, 0], {
        reParamsSelect: [0, 2],
        approximationType,
      });
      expectClose(fit.beta, r.beta, 1e-9);
      expectClose([fit.PSI[0][0], fit.PSI[1][1]], [r.sd[0] ** 2, r.sd[1] ** 2], 1e-8);
      expectClose([fit.stats.mse, fit.stats.logl], [r.mse, r.logl], 1e-8);
    }
  });

  it('maximizes the FO and FOCE objectives of a nonlinear random effect', () => {
    const r = ref.single;
    const [x, y, g] = long(r);
    for (const [approximationType, e] of [
      ['FO', r.fo],
      ['FOCE', r.foce],
    ] as const) {
      const fit = nlmefit(x, y, g, null, decay, [4, 0], { reParamsSelect: [1], approximationType });
      expectClose(fit.beta, e.beta, 1e-8);
      expectClose([fit.PSI[0][0], fit.stats.mse], [e.sd ** 2, e.mse], 1e-8);
      expectClose(fit.stats.logl, e.logl, 1e-9);
    }
    // The default method approximates the exact likelihood; the differences here are 7e-4 in the
    // fixed effects and 3e-5 in the log-likelihood.
    const lme = nlmefit(x, y, g, null, decay, [4, 0], { reParamsSelect: [1] });
    expectClose(lme.beta, r.exact.beta, 2e-3);
    expectClose(lme.stats.logl, r.exact.logl, 1e-4);
  });

  it('applies parameter transformations, group predictors and designs', () => {
    const [x, y, g] = long(ref.single);
    const reParamsSelect = [1];
    const plain = nlmefit(x, y, g, null, decay, [4, 0], { reParamsSelect });
    const log = nlmefit(x, y, g, null, (p, t) => p[0] * Math.exp(-p[1] * t), [4, 0], {
      reParamsSelect,
      paramTransform: ['none', 'log'],
    });
    expectClose(log.beta, plain.beta, 1e-9);
    const scaled = nlmefit(
      x,
      y,
      g,
      ref.single.Y.map(() => [2]),
      (p, t, v) => v[0] * decay(p, t),
      [2, 0],
      { reParamsSelect }
    );
    expectClose(scaled.beta, [plain.beta[0] / 2, plain.beta[1]], 1e-7);
    const design = nlmefit(x, y, g, null, decay, [0, 4], {
      reParamsSelect,
      feDesign: [
        [0, 1],
        [1, 0],
      ],
    });
    expectClose(design.beta, [plain.beta[1], plain.beta[0]], 1e-9);
  });

  it('checks the input', () => {
    const [x, y, g] = long(ref.linear);
    const fit = (o: object): unknown => nlmefit(x, y, g, null, line, [1, 1], o);
    expect(() => nlmefit([], [], [], null, line, [1, 1])).toThrow(RangeError);
    const one = g.map(() => 1);
    expect(() => nlmefit(x, y, one, null, line, [1, 1])).toThrow(RangeError);
    expect(() => nlmefit(x, y, g.slice(1), null, line, [1, 1])).toThrow(RangeError);
    expect(() => nlmefit(x, [NaN, ...y.slice(1)], g, null, line, [1, 1])).toThrow(RangeError);
    expect(() => nlmefit(x, y, g, null, 'f' as never, [1, 1])).toThrow(TypeError);
    expect(() => nlmefit(x, y, g, [[1]], line, [1, 1])).toThrow(RangeError);
    expect(() => fit({ reParamsSelect: [2] })).toThrow(RangeError);
    expect(() => fit({ covPattern: [[1]] })).toThrow(RangeError);
    expect(() => fit({ paramTransform: ['log'] })).toThrow(RangeError);
    expect(() => fit({ paramTransform: ['exp', 'none'] })).toThrow(RangeError);
    expect(() => fit({ approximationType: 'laplace' })).toThrow(RangeError);
  });
});

describe('nlmefitsa', () => {
  const r = ref.single;
  const [x, y, g] = long(r);

  it('approaches the exact maximum likelihood estimate', () => {
    const fit = nlmefitsa(x, y, g, null, decay, [4, 0], {
      reParamsSelect: [1],
      nIterations: [200, 1500],
      nMCMCIterations: [2, 4, 0],
      logLikMethod: 'gq',
    });
    // Monte Carlo error. Largest relative errors in runs with the seeds 1 to 8: beta 4.5e-3,
    // PSI 1.5e-3, mse 5.9e-3; largest error of the log-likelihood 6.8e-3.
    expectClose(fit.beta, r.exact.beta, 0.01);
    expectClose(fit.PSI[0][0], r.exact.sd ** 2, 0.01);
    expectClose(fit.stats.mse, r.exact.mse, 0.01);
    expect(Math.abs(fit.stats.logl - r.exact.logl)).toBeLessThan(0.01);
    expect(fit.stats.dfe).toBe(52);
  });

  it('is reproducible and has two methods for the likelihood', () => {
    const o = { reParamsSelect: [1], nIterations: [50, 50] as [number, number] };
    const run = (more: object): ReturnType<typeof nlmefitsa> =>
      nlmefitsa(x, y, g, null, decay, [4, 0], { ...o, ...more });
    const sampled = run({});
    const quadrature = run({ logLikMethod: 'gq' });
    expect(quadrature.beta).toEqual(sampled.beta);
    // Differences for the seeds 1 to 4 are at most 4.9e-4.
    expect(Math.abs(quadrature.stats.logl - sampled.stats.logl)).toBeLessThan(2e-3);
    expect(run({})).toEqual(sampled);
    expect(run({ seed: 2 }).beta).not.toEqual(sampled.beta);
    expect(run({ logLikMethod: 'none' }).stats.logl).toBeNaN();
  });

  it('estimates correlated effects of a linear mixed model', () => {
    const l = ref.linear;
    const [u, v, h] = long(l);
    const fit = nlmefitsa(u, v, h, null, line, [1, 1], {
      covPattern: 'full',
      nIterations: [200, 1500],
      logLikMethod: 'gq',
    });
    // Largest relative errors for the seeds 1 to 4: beta 8.1e-4, PSI 9.7e-3; log-likelihood 1.7e-3.
    expectClose(fit.beta, l.full.beta, 5e-3);
    expectClose(fit.PSI, l.full.psi, 0.03);
    expect(Math.abs(fit.stats.logl - l.full.logl)).toBeLessThan(5e-3);
  });

  it('checks the input', () => {
    const fit = (o: object): unknown => nlmefitsa(x, y, g, null, decay, [4, 0], o);
    expect(() => fit({ nIterations: [10, -1] })).toThrow(RangeError);
    expect(() => fit({ nChains: 0 })).toThrow(RangeError);
    expect(() => fit({ psi0: [[1]] })).toThrow(RangeError);
    const indefinite = [
      [1, 2],
      [2, 1],
    ];
    expect(() => fit({ psi0: indefinite })).toThrow(RangeError);
    expect(() => fit({ logLikMethod: 'lin' })).toThrow(RangeError);
    expect(() => nlmefitsa([], [], [], null, decay, [1, 1])).toThrow(RangeError);
  });
});
