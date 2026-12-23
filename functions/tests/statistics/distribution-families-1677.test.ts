/**
 * The functions package publishes the distribution families and MATLAB procedures of #1677. Their
 * values are tested in `statistics/tests/stat-1677`; the numbers here are closed forms.
 */
import { describe, it, expect } from 'vitest';
import * as F from '../../src/index.js';
import * as S from '../../../statistics/src/index.js';
import { runtimeExport } from '../helpers/runtime-call.js';

type Fn = (...args: unknown[]) => unknown;
const fn = (name: string): Fn => runtimeExport(F, name);

describe('exports of #1677', () => {
  const block = [
    'extremeValueDist gevDist gevQuantile generalizedParetoDist birnbaumSaundersDist burrDist',
    'inverseGammaDist erlangDist gompertzMakehamDist cauchyDist halfNormalDist bernoulliDist',
    'geometricDist betaBinomialDist hypoexponentialDist empiricalDist kernelMixtureDist kernelDist',
    'failureDist graphPropertyDist fitMultivariateNormal dirichletDist distributionNames',
    'distributionByName icdf randomFromDist normrnd unifrnd betarnd binornd chi2rnd evrnd exprnd',
    'frnd gamrnd geornd gevrnd gprnd hygernd chi2inv geocdf geoinv geostat gevinv gevstat gpcdf',
    'gpinv gppdf gpstat fitdist ttest ttest2 ansaribradley barttest chi2gof jbtest dwtest bootstrp',
    'datasample gmdistribution cluster haltonset iwishrnd johnsrnd HamiltonianSampler hmcSampler',
  ]
    .join(' ')
    .split(' ');

  it('are functions here and in the statistics package', () => {
    expect(block).toHaveLength(66);
    for (const name of block) {
      expect(typeof (F as Record<string, unknown>)[name], name).toBe('function');
      expect(typeof (S as Record<string, unknown>)[name], name).toBe('function');
    }
  });
});

describe('existing functions with new arguments', () => {
  it('cdf and pdf take a name', () => {
    expect(F.cdf('Exponential', 0, 2)).toBe(0);
    expect(F.pdf('Uniform', [0.5, 3], 0, 2)).toEqual([0.5, 0]);
    expect(F.icdf('Exponential', [0, 1], 2)).toEqual([0, Infinity]);
  });

  it('geometricPMF counts trials, or failures with an option', () => {
    const pmf = fn('geometricPMF');
    expect(pmf(0, 0.5)).toBe(0);
    expect(pmf(1, 0.5)).toBe(0.5);
    expect(pmf(0, 0.5, { failures: true })).toBe(0.5);
    expect(pmf(new Float64Array([0, 1]), 0.5, { failures: true })).toEqual(
      new Float64Array([0.5, 0.25])
    );
  });

  it('ecdf takes the options of MATLAB', () => {
    const ecdf = fn('ecdf');
    expect(ecdf([1, 2, 3])).toMatchObject({ x: [1, 2, 3], y: [1 / 3, 2 / 3, 1] });
    // The last observation is censored: the estimate stays at 1/2.
    const r = ecdf([1, 2], { censoring: [0, 1] }) as { y: number[] };
    expect(Math.max(...r.y)).toBe(0.5);
  });

  it('chiSquaredQuantile keeps its accuracy at a small level (#1592)', () => {
    // scipy.stats.chi2.ppf(0.05, [3, 4])
    const q = fn('chiSquaredQuantile');
    expect(q(0.05, 3)).toBeCloseTo(0.35184631774927144, 13);
    expect(q(0.05, 4)).toBeCloseTo(0.7107230213973241, 13);
  });
});
