import { describe, it, expect } from 'vitest';
import oracle from './oracle-data/stat-1676-oracle-ref.json' with { type: 'json' };
import {
  normalDist,
  exponentialDist,
  uniformDist,
  logNormalDist,
  gammaDist,
  chiSquaredDist,
  betaDist,
  tDist,
  fDist,
  weibullDist,
  paretoDist,
  rayleighDist,
  triangularDist,
  gumbelDist,
  invGaussDist,
  binomialDist,
  poissonDist,
  hypergeometricDist,
  negativeBinomialDist,
  discreteUniformDist,
  multivariateNormal,
  withLocScale,
  type Distribution,
} from '../../src/analysis.js';

function parseNum(v: number | string | null): number {
  if (v === 'NaN' || v === null) return NaN;
  if (v === 'Infinity') return Infinity;
  if (v === '-Infinity') return -Infinity;
  return Number(v);
}

function expectClose(actual: number, expected: number, relTol = 1e-9, absTol = 1e-11): void {
  if (Number.isNaN(expected)) {
    expect(Number.isNaN(actual)).toBe(true);
    return;
  }
  if (!Number.isFinite(expected)) {
    expect(actual).toBe(expected);
    return;
  }
  const diff = Math.abs(actual - expected);
  const bound = Math.max(absTol, relTol * Math.abs(expected));
  expect(diff).toBeLessThanOrEqual(bound);
}

const FAMILY_BUILDERS: Record<string, () => Distribution> = {
  normal: () => normalDist(2.5, 1.7),
  exponential: () => exponentialDist(1.4),
  uniform: () => uniformDist(-2.0, 5.0),
  logNormal: () => logNormalDist(0.3, 0.7),
  gamma: () => gammaDist(2.5, 0.8),
  chiSquared: () => chiSquaredDist(5.0),
  beta: () => betaDist(2.3, 4.1),
  t: () => tDist(7.0),
  f: () => fDist(6.0, 12.0),
  weibull: () => weibullDist(2.2, 3.5),
  pareto: () => paretoDist(4.5, 2.0),
  rayleigh: () => rayleighDist(2.5),
  triangular: () => triangularDist(1.0, 2.5, 6.0),
  gumbel: () => gumbelDist(1.5, 2.2),
  invGauss: () => invGaussDist(2.0, 3.0),
  binomial: () => binomialDist(12, 0.35),
  poisson: () => poissonDist(4.2),
  hypergeometric: () => hypergeometricDist(30, 12, 8),
  negativeBinomial: () => negativeBinomialDist(5, 0.4),
  discreteUniform: () => discreteUniformDist(-3, 7),
};

describe('STAT-1 (#1676): All 20 univariate distribution families vs SciPy 1.18.1 oracle', () => {
  for (const [name, build] of Object.entries(FAMILY_BUILDERS)) {
    const ref = oracle.families[name as keyof typeof oracle.families];

    describe(name, () => {
      const dist = build();

      it('matches summary statistics, median, entropy, logentropy, support, and intervals', () => {
        expect(dist.kind).toBe(ref.kind);
        expect(Number.isFinite(dist.loc)).toBe(true);
        expect(dist.scale).toBeGreaterThan(0);
        expectClose(dist.mean, parseNum(ref.mean), 1e-11);
        expectClose(dist.variance, parseNum(ref.variance), 1e-11);
        expectClose(dist.std, parseNum(ref.std), 1e-11);
        expectClose(dist.standardDeviation, parseNum(ref.std), 1e-11);
        expectClose(dist.skewness, parseNum(ref.skewness), 1e-9);
        expectClose(dist.kurtosis, parseNum(ref.kurtosis), 1e-9);
        expectClose(dist.median(), parseNum(ref.median), 1e-8);

        const H = dist.entropy();
        const refH = parseNum(ref.entropy);
        // Discrete entropy / invGauss numeric entropy allow 1e-6; closed forms 1e-10
        const entTol = name === 'invGauss' || ref.kind === 'discrete' ? 1e-6 : 1e-10;
        expectClose(H, refH, entTol);

        const logH = dist.logentropy();
        expectClose(logH.re, parseNum(ref.logentropy.re), entTol, 1e-7);
        expectClose(logH.im, parseNum(ref.logentropy.im), 1e-12);

        const [supLo, supHi] = dist.support();
        expect(supLo).toBe(parseNum(ref.support[0]));
        expect(supHi).toBe(parseNum(ref.support[1]));

        const [lo90, hi90] = dist.interval(0.9);
        expectClose(lo90, parseNum(ref.interval90[0]), 1e-7);
        expectClose(hi90, parseNum(ref.interval90[1]), 1e-7);
        const [lo95, hi95] = dist.interval(0.95);
        expectClose(lo95, parseNum(ref.interval95[0]), 1e-7);
        expectClose(hi95, parseNum(ref.interval95[1]), 1e-7);

        const st = dist.stats('mvsk');
        expectClose(st.mean!, parseNum(ref.mean), 1e-11);
        expectClose(st.variance!, parseNum(ref.variance), 1e-11);
        expectClose(st.skewness!, parseNum(ref.skewness), 1e-9);
        expectClose(st.kurtosis!, parseNum(ref.kurtosis), 1e-9);
      });

      it('matches pdf/pmf, logpdf/logpmf, cdf, logcdf, sf/ccdf, logsf/logccdf, hazard', () => {
        for (let i = 0; i < ref.xs.length; i++) {
          const x = ref.xs[i];
          expectClose(dist.pdf(x), parseNum(ref.dens[i]), 1e-10);
          expectClose(dist.logpdf(x), parseNum(ref.logDens[i]), 1e-10);
          if (ref.kind === 'discrete') {
            expectClose(dist.pmf(x), parseNum(ref.dens[i]), 1e-10);
            expectClose(dist.logpmf(x), parseNum(ref.logDens[i]), 1e-10);
          } else {
            expect(dist.pmf(x)).toBe(0);
            expect(dist.logpmf(x)).toBe(-Infinity);
          }
          expectClose(dist.cdf(x), parseNum(ref.cdf[i]), 1e-9);
          expectClose(dist.logcdf(x), parseNum(ref.logcdf[i]), 1e-8);
          expectClose(dist.sf(x), parseNum(ref.sf[i]), 1e-9);
          expectClose(dist.ccdf(x), parseNum(ref.sf[i]), 1e-9);
          expectClose(dist.logsf(x), parseNum(ref.logsf[i]), 1e-8);
          expectClose(dist.logccdf(x), parseNum(ref.logsf[i]), 1e-8);
          expectClose(dist.hazard(x), parseNum(ref.hazard[i]), 1e-8);
        }
      });

      it('matches quantile, isf/iccdf, ilogcdf, ilogccdf', () => {
        for (let i = 0; i < ref.ps.length; i++) {
          const p = ref.ps[i];
          expectClose(dist.quantile(p), parseNum(ref.quantile[i]), 1e-7, 1e-8);
          expectClose(dist.isf(p), parseNum(ref.isf[i]), 1e-7, 1e-8);
          expectClose(dist.iccdf(p), parseNum(ref.isf[i]), 1e-7, 1e-8);
        }
        for (let i = 0; i < ref.logPs.length; i++) {
          const lp = ref.logPs[i];
          expectClose(dist.ilogcdf(lp), parseNum(ref.ilogcdf[i]), 1e-6, 1e-6);
          expectClose(dist.ilogccdf(lp), parseNum(ref.ilogccdf[i]), 1e-6, 1e-6);
        }
      });

      it('matches raw/central/standardized moments, L-moments, cumulants, CF, MGF, CMGF, nnlf', () => {
        for (let k = 1; k <= ref.rawMoments.length; k++) {
          expectClose(dist.moment(k, { kind: 'raw' }), parseNum(ref.rawMoments[k - 1]), 1e-6, 1e-7);
        }
        for (let k = 1; k <= ref.centralMoments.length; k++) {
          expectClose(
            dist.moment(k, { kind: 'central' }),
            parseNum(ref.centralMoments[k - 1]),
            1e-6,
            1e-7
          );
        }
        expectClose(dist.moment(2, { kind: 'standardized' }), 1, 1e-6);
        expectClose(dist.moment(3, { kind: 'standardized' }), parseNum(ref.skewness), 1e-5, 1e-6);

        for (let r = 1; r <= ref.lmoments.length; r++) {
          expectClose(dist.lmoment(r), parseNum(ref.lmoments[r - 1]), 1e-4, 1e-5);
        }

        // Cumulants: k1 = mean, k2 = variance
        expectClose(dist.cumulant(1), parseNum(ref.mean), 1e-6);
        expectClose(dist.cumulant(2), parseNum(ref.variance), 1e-6);

        // Characteristic function at cfT
        const cf = dist.characteristicFunction(ref.cfT);
        expectClose(cf.re, parseNum(ref.cf.re), 1e-5, 1e-6);
        expectClose(cf.im, parseNum(ref.cf.im), 1e-5, 1e-6);

        if (ref.mgfT !== null && ref.mgf !== null) {
          expectClose(dist.mgf(ref.mgfT), parseNum(ref.mgf), 1e-5, 1e-6);
          if (ref.cmgf !== null) {
            expectClose(dist.cmgf(ref.mgfT), parseNum(ref.cmgf), 1e-5, 1e-6);
          }
        }

        // Likelihood, logLikelihood, nnlf
        expectClose(dist.logLikelihood(ref.sample), parseNum(ref.logLikelihood), 1e-10);
        expectClose(dist.nnlf(ref.sample), parseNum(ref.nnlf), 1e-10);
        expectClose(dist.likelihood(ref.sample), Math.exp(parseNum(ref.logLikelihood)), 1e-9);
      });

      it('matches withLocScale(3.5, 2.0) shift and scale identities', () => {
        const ls = dist.withLocScale(ref.locScale.loc, ref.locScale.scale);
        const ls2 = withLocScale(dist, ref.locScale.loc, ref.locScale.scale);
        expectClose(ls.loc, ref.locScale.loc + ref.locScale.scale * dist.loc, 1e-12);
        expectClose(ls.scale, ref.locScale.scale * dist.scale, 1e-12);
        expectClose(ls.mean, parseNum(ref.locScale.mean), 1e-11);
        expectClose(ls.variance, parseNum(ref.locScale.variance), 1e-11);
        expectClose(ls.std, parseNum(ref.locScale.std), 1e-11);
        expectClose(
          ls.entropy(),
          parseNum(ref.locScale.entropy),
          name === 'invGauss' || ref.kind === 'discrete' ? 1e-6 : 1e-10
        );
        expectClose(ls.pdf(ref.locScale.x), parseNum(ref.locScale.pdf), 1e-10);
        expectClose(ls2.pdf(ref.locScale.x), parseNum(ref.locScale.pdf), 1e-10);
        expectClose(ls.cdf(ref.locScale.x), parseNum(ref.locScale.cdf), 1e-9);
        expectClose(ls.sf(ref.locScale.x), parseNum(ref.locScale.sf), 1e-9);
        expectClose(ls.quantile(0.75), parseNum(ref.locScale.quantile075), 1e-7);
        expectClose(ls.isf(0.25), parseNum(ref.locScale.isf025), 1e-7);
      });
    });
  }
});

describe('STAT-1 (#1676): Extreme tail precision & inverse roundtrips (mpmath 50-digit oracle)', () => {
  const t = oracle.tails;

  it('normal(0, 1) deep tails where 1 - cdf underflows', () => {
    const n = normalDist(0, 1);
    expectClose(n.sf(10), parseNum(t.normal_sf_10), 1e-10);
    expectClose(n.logsf(10), parseNum(t.normal_logsf_10), 1e-10);
    expectClose(n.logsf(50), parseNum(t.normal_logsf_50), 1e-10);
    expectClose(n.logcdf(-50), parseNum(t.normal_logcdf_neg50), 1e-10);
    // Roundtrips isf(sf(x)) == x and ilogccdf(logsf(x)) == x
    expectClose(n.isf(n.sf(10)), 10, 1e-10);
    expectClose(n.ilogccdf(n.logsf(50)), 50, 1e-10);
    expectClose(n.ilogcdf(n.logcdf(-50)), -50, 1e-10);
  });

  it('exponential(1) deep tail at x = 800 (beyond exp underflow)', () => {
    const e = exponentialDist(1);
    expect(e.logsf(800)).toBe(-800);
    expectClose(e.ilogccdf(-800), 800, 1e-12);
    expectClose(e.isf(e.sf(20)), 20, 1e-12);
  });

  it('gamma, chi2, weibull, gumbel, pareto, rayleigh, t, f, poisson, binomial deep tails', () => {
    const g = gammaDist(3, 1);
    expectClose(g.sf(40), parseNum(t.gamma_3_1_sf_40), 1e-9);
    expectClose(g.logsf(100), parseNum(t.gamma_3_1_logsf_100), 1e-8);
    expectClose(g.isf(g.sf(40)), 40, 1e-7);

    const c2 = chiSquaredDist(5);
    expectClose(c2.sf(80), parseNum(t.chi2_5_sf_80), 1e-9);
    expectClose(c2.logsf(200), parseNum(t.chi2_5_logsf_200), 1e-8);

    const w = weibullDist(2, 1);
    expectClose(w.logsf(30), parseNum(t.weibull_2_1_logsf_30), 1e-12);
    expectClose(w.ilogccdf(-900), 30, 1e-12);

    const gb = gumbelDist(0, 1);
    expectClose(gb.sf(30), parseNum(t.gumbel_0_1_sf_30), 1e-10);
    expectClose(gb.logsf(100), parseNum(t.gumbel_0_1_logsf_100), 1e-10);

    const p = paretoDist(3, 1);
    expectClose(p.sf(1e6), parseNum(t.pareto_3_1_sf_1e6), 1e-11);
    expectClose(p.logsf(1e6), parseNum(t.pareto_3_1_logsf_1e6), 1e-12);

    const r = rayleighDist(1);
    expectClose(r.logsf(40), parseNum(t.rayleigh_1_logsf_40), 1e-12);

    const st = tDist(5);
    expectClose(st.sf(1e4), parseNum(t.t_5_sf_1e4), 1e-7);
    expectClose(st.logsf(1e4), parseNum(t.t_5_logsf_1e4), 1e-7);

    const fd = fDist(5, 10);
    expectClose(fd.sf(1e4), parseNum(t.f_5_10_sf_1e4), 1e-7);
    expectClose(fd.logsf(1e4), parseNum(t.f_5_10_logsf_1e4), 1e-7);

    const po = poissonDist(3);
    expectClose(po.sf(25), parseNum(t.poisson_3_sf_25), 1e-8);
    expectClose(po.logsf(30), parseNum(t.poisson_3_logsf_30), 1e-7);

    const bi = binomialDist(50, 0.2);
    expectClose(bi.sf(30), parseNum(t.binom_50_02_sf_30), 1e-8);
    expectClose(bi.logsf(35), parseNum(t.binom_50_02_logsf_35), 1e-7);
  });

  it('Student-t moment boundary conventions (df=1, 2, 3, 4, 5) and negative-entropy logentropy', () => {
    expect(Number.isNaN(tDist(1).mean)).toBe(true);
    expect(tDist(2).variance).toBe(Infinity);
    expect(Number.isNaN(tDist(3).skewness)).toBe(true);
    expect(tDist(3).kurtosis).toBe(Infinity);
    expect(tDist(4).skewness).toBe(0);
    expect(tDist(4).kurtosis).toBe(Infinity);
    expectClose(tDist(5).kurtosis, 6, 1e-12);

    // Negative differential entropy -> complex logentropy with im = pi (SciPy 1.18.1)
    const narrow = normalDist(0, 0.1);
    expect(narrow.entropy()).toBeLessThan(0);
    const lh = narrow.logentropy();
    expectClose(lh.re, Math.log(Math.abs(narrow.entropy())), 1e-12);
    expectClose(lh.im, Math.PI, 1e-12);
  });

  it('multivariateNormal logpdf and entropy match SciPy 1.18.1', () => {
    const mvn = multivariateNormal(oracle.mvn.mean, oracle.mvn.cov);
    expectClose(mvn.pdf(oracle.mvn.x), parseNum(oracle.mvn.pdf), 1e-12);
    expectClose(mvn.logpdf(oracle.mvn.x), parseNum(oracle.mvn.logpdf), 1e-12);
    expectClose(mvn.entropy(), parseNum(oracle.mvn.entropy), 1e-12);
  });

  it('discrete fmgf matches exact probability generating functions', () => {
    // Poisson(lambda): G(t) = exp(lambda * (t - 1))
    expectClose(poissonDist(4.2).fmgf(1.5), Math.exp(4.2 * 0.5), 1e-12);
    // Binomial(n, p): G(t) = (1 - p + p*t)^n
    expectClose(binomialDist(12, 0.35).fmgf(1.4), Math.pow(0.65 + 0.35 * 1.4, 12), 1e-12);
    // NegativeBinomial(r, p): G(t) = (p / (1 - (1 - p) * t))^r
    expectClose(negativeBinomialDist(5, 0.4).fmgf(1.2), Math.pow(0.4 / (1 - 0.6 * 1.2), 5), 1e-11);
    // DiscreteUniform(a, b): G(t) = (t^a - t^(b+1)) / ((b - a + 1)(1 - t))
    expectClose(discreteUniformDist(1, 4).fmgf(2), (2 + 4 + 8 + 16) / 4, 1e-12);
  });
});
