/**
 * The fit and likelihood functions of #1687 against `likelihood-1687-ref.json` (mpmath: roots of the
 * gradient and inverse Hessians of densities that are written out there) and
 * `matlab-fits-1687-ref.json` (the MATLAB functions of the Octave statistics package).
 */
import { describe, it, expect } from 'vitest';
import * as stats from '../../src/analysis.js';
import { num, relClose } from '../stat-1678/compare.js';
import octave from './fit-references/matlab-fits-1687-ref.json' with { type: 'json' };
import exact from './fit-references/likelihood-1687-ref.json' with { type: 'json' };

type Value = number | string;
type Limits = [number[], number[]];

const {
  betafit,
  betalike,
  binofit,
  evfit,
  evlike,
  explike,
  exponentialFit,
  gamfit,
  gamlike,
  gammaDist,
  gevfit,
  gevlike,
  gpfit,
  gplike,
  lognfit,
  lognlike,
  nbinfit,
  normfit,
  normlike,
  poissfit,
  raylfit,
  unifit,
  wblfit,
  wbllike,
} = stats;

const LIKELIHOODS = {
  betalike,
  evlike,
  gamlike,
  gevlike,
  gplike,
  lognlike,
  normlike,
  wbllike,
};
const FITS = { betafit, evfit, gamfit, gevfit, gpfit, lognfit, nbinfit, normfit, wblfit };

function allClose(actual: readonly number[], expected: readonly Value[], rel: number, at: string) {
  expect(actual.length, at).toBe(expected.length);
  actual.forEach((v, i) => relClose(v, expected[i], rel, `${at}[${i}]`));
}

/** Compare a matrix with the size of an entry measured by its row and column. */
function matrixClose(actual: number[][], expected: readonly Value[][], rel: number, at: string) {
  expected.forEach((row, i) =>
    row.forEach((v, j) => {
      const size = Math.sqrt(Math.abs(num(row[i]) * num(expected[j][j])));
      relClose(actual[i][j], v, rel, `${at}[${i}][${j}]`, rel * size);
    })
  );
}

/** `[p, [lower, upper]]` of a one-parameter fit in the form of the others. */
const listed = ([p, [lower, upper]]: stats.ScalarFitEstimate): stats.FitEstimate => [
  [p],
  [[lower], [upper]],
];

describe('likelihood functions (#1687) vs mpmath', () => {
  exact.likelihoods.forEach((row, index) => {
    const options = { censoring: row.censoring, frequency: row.frequency };
    if (row.fn === 'raylike') return;
    it(`${row.fn} #${index} at ${JSON.stringify(row.params)}`, () => {
      const at = `${row.fn}#${index}`;
      if (row.fn === 'explike') {
        const [value, avar] = explike(row.params[0], row.x, options);
        relClose(value, row.nlogL, 1e-13, at);
        relClose(avar, row.avar[0][0], 1e-12, `${at} avar`);
        return;
      }
      const like = LIKELIHOODS[row.fn as keyof typeof LIKELIHOODS];
      const [value, avar] = like(row.params, row.x, row.fn === 'betalike' ? {} : options);
      relClose(value, row.nlogL, 1e-12, at);
      matrixClose(avar, row.avar, 1e-10, `${at} avar`);
    });
  });
});

describe('likelihood functions (#1687) vs Octave statistics 1.6.3', () => {
  const { life, cens, freq, shares, like } = octave;
  const both = { censoring: cens, frequency: freq };
  const check = (
    name: keyof typeof like,
    [value, avar]: stats.LikelihoodValue | [number, number]
  ) => {
    relClose(value, like[name].nlogL, 1e-12, name);
    const expected = like[name].avar;
    if (typeof avar === 'number') relClose(avar, expected as number, 1e-12, `${name} avar`);
    else matrixClose(avar, expected as number[][], 1e-9, `${name} avar`);
  };
  it('has the same values and covariances', () => {
    check('normlike', normlike([5, 4.25], life, both));
    check('lognlike', lognlike([1.5, 0.75], life, both));
    check('explike', explike(6.5, life, { censoring: cens }));
    check('evlike', evlike([7.5, 4.5], life, both));
    check('wbllike', wbllike([6, 1.375], life, both));
    check('gamlike', gamlike([1.625, 3.5], life, { frequency: freq }));
    check('gevlike', gevlike([0.25, 3, 3.5], life));
    check('gplike', gplike([0.125, 5], life));
    check('betalike', betalike([2, 3.5], shares));
  });
});

describe('fit functions (#1687) vs mpmath', () => {
  exact.fits.forEach((row, index) => {
    it(`${row.fn} #${index}`, () => {
      const at = `${row.fn}#${index}`;
      const fit = FITS[row.fn as keyof typeof FITS] as typeof gamfit;
      const options: stats.FitEstimateOptions = { alpha: row.alpha };
      if (row.censoring) options.censoring = row.censoring;
      if (row.frequency) options.frequency = row.frequency;
      const [parmhat, [lower, upper]] = fit(row.x, options);
      allClose(parmhat, row.params, 1e-10, at);
      // nbinfit cuts the limits to the parameter space.
      const cut = row.fn === 'nbinfit' ? row.lower.map((v) => Math.max(0, num(v))) : row.lower;
      allClose(lower, cut, 1e-9, `${at} lower`);
      allClose(upper, row.upper, 1e-9, `${at} upper`);
    });
  });
});

describe('fit functions (#1687) vs Octave statistics 1.6.3', () => {
  const { life, cens, freq, real_x, shares, heavy, counts } = octave;
  const alpha = 0.1;
  it('closed forms', () => {
    const cases: Record<string, stats.FitEstimate> = {
      normfit: normfit(life, alpha),
      normfit_freq: normfit(life, { alpha, frequency: freq }),
      lognfit: lognfit(life, alpha),
      exponentialFit: listed(exponentialFit(life, alpha)),
      exponentialFit_cens: listed(
        exponentialFit(life, { alpha, censoring: cens, frequency: freq })
      ),
      raylfit: listed(raylfit(life, alpha)),
      raylfit_freq: listed(raylfit(life, { alpha, frequency: freq })),
      poissfit: listed(poissfit(counts, alpha)),
      poissfit_large: listed(
        poissfit(
          counts.map((c) => 9 * c),
          alpha
        )
      ),
      unifit: unifit(life, alpha),
      unifit_freq: unifit(life, { alpha, frequency: freq }),
    };
    for (const [name, [parmhat, [lower, upper]]] of Object.entries(cases)) {
      const row = octave.exact[name as keyof typeof octave.exact];
      const hat: number[] = [row.hat].flat();
      const flat = (row.ci as (number | number[] | number[][])[]).flat(2);
      const [first, second] = [flat.slice(0, flat.length / 2), flat.slice(flat.length / 2)];
      allClose(parmhat, hat, 1e-12, name);
      // For the uniform end points Octave has the outer limits in the first row.
      const limits = name.startsWith('unifit')
        ? [
            [first[0], second[1]],
            [second[0], first[1]],
          ]
        : [first, second];
      allClose(lower, limits[0], 1e-12, `${name} lower`);
      allClose(upper, limits[1], 1e-12, `${name} upper`);
    }
  });
  it('binofit', () => {
    const [p, pci] = binofit([0, 3, 7, 10], 10, { alpha });
    allClose(p, octave.exact.binofit.hat, 1e-15, 'binofit');
    pci.forEach((row, i) => allClose(row, octave.exact.binofit.ci[i], 1e-12, `binofit ci ${i}`));
    const [q, qci] = binofit([3, 40], [12, 1000], alpha);
    allClose(q, octave.exact.binofit_n.hat, 1e-15, 'binofit n');
    qci.forEach((row, i) => allClose(row, octave.exact.binofit_n.ci[i], 1e-12, `n ci ${i}`));
    expect(binofit(3, 10, alpha)).toEqual([p[1], pci[1]]);
  });
  // The Octave searches stop at a tolerance on the function value (measured difference: below 1e-6).
  it('iterative fits', () => {
    const cases: Record<string, stats.FitEstimate> = {
      betafit: betafit(shares, alpha),
      evfit: evfit(real_x, alpha),
      gamfit: gamfit(life, alpha),
      gevfit: gevfit(real_x, alpha),
      gpfit: gpfit(heavy, alpha),
      nbinfit: nbinfit([0, 1, 1, 2, 4, 7, 12, 0, 3, 5], alpha),
      wblfit: wblfit(life, alpha),
    };
    for (const [name, [parmhat, [lower, upper]]] of Object.entries(cases)) {
      const row = octave.iterative[name as keyof typeof octave.iterative];
      allClose(parmhat, row.hat, 2e-6, name);
      allClose(lower, row.ci[0], 2e-6, `${name} lower`);
      allClose(upper, row.ci[1], 2e-6, `${name} upper`);
    }
  });
});

describe('fit functions (#1687): conventions and edge cases', () => {
  const life = octave.life;
  it('gamfit has the scale, and gammaDist takes it by name', () => {
    const [[a, b]] = gamfit(life);
    const mean = life.reduce((p, q) => p + q, 0) / life.length;
    // The likelihood equations give a * b = mean.
    relClose(gammaDist(a, { scale: b }).mean, mean, 1e-12, 'mean of the fit');
    expect(gammaDist(a, b).mean).not.toBeCloseTo(mean, 1);
    const nll = -life.reduce((acc, x) => acc + gammaDist(a, { scale: b }).logpdf(x), 0);
    relClose(gamlike([a, b], life)[0], nll, 1e-12, 'gamlike');
  });
  it('fitDistribution has the rate and the scale of the gamma law', () => {
    const { params, logLikelihood } = stats.fitDistribution('gamma', life);
    const [[a, b]] = gamfit(life);
    relClose(params.shape, a, 1e-9, 'shape');
    relClose(params.scale, b, 1e-9, 'scale');
    relClose(params.rate * params.scale, 1, 1e-15, 'rate');
    const law = gammaDist(params.shape, params.rate);
    relClose(
      life.reduce((acc, x) => acc + law.logpdf(x), 0),
      logLikelihood,
      1e-12,
      'log-likelihood'
    );
    const right = stats.CensoredData.rightCensored(life, octave.cens);
    const censored = stats.fitDistribution('gamma', right).params;
    relClose(censored.rate * censored.scale, 1, 1e-14, 'censored rate');
  });
  it('fitDistribution has the extreme value laws', () => {
    const names = { gevfit: 'gev', gpfit: 'gpd', evfit: 'extremeValue' } as const;
    let seen = 0;
    for (const row of exact.fits) {
      const name = names[row.fn as keyof typeof names];
      if (!name || row.frequency) continue;
      const data = row.censoring ? stats.CensoredData.rightCensored(row.x, row.censoring) : row.x;
      const { params, logLikelihood } = stats.fitDistribution(name, data);
      allClose(Object.values(params), row.params, 1e-10, name);
      relClose(logLikelihood, -num(row.nlogL), 1e-12, `${name} log-likelihood`);
      seen++;
    }
    expect(seen).toBe(6);
    expect(Object.keys(stats.fitDistribution('gev', life).params)).toEqual(['k', 'sigma', 'mu']);
    expect(() => stats.fitDistribution('gpd', [-1, 2, 3])).toThrow(/gpd requires all data >= 0/);
    expect(() => stats.fitDistribution('gev', [1, NaN, 3])).toThrow(RangeError);
    expect(() => stats.fitDistribution('extremeValue', [2, 2, 2])).toThrow(/no maximum/);
    const interval = stats.CensoredData.intervalCensored([1, 2, 3], [2, 3, 4]);
    expect(() => stats.fitDistribution('gev', interval)).toThrow(/right-censored/);
  });
  it('is equivariant for data of any size', () => {
    for (const k of [1e-8, 1e8]) {
      const scaled = life.map((x) => k * x);
      allClose(
        gevfit(scaled)[0],
        [1, k, k].map((f, i) => f * gevfit(life)[0][i]),
        1e-9,
        'gev'
      );
      allClose(
        evfit(scaled)[0],
        evfit(life)[0].map((v) => k * v),
        1e-10,
        'ev'
      );
      allClose(
        gamfit(scaled)[0],
        [1, k].map((f, i) => f * gamfit(life)[0][i]),
        1e-10,
        'gam'
      );
      allClose(
        wblfit(scaled)[0],
        [k, 1].map((f, i) => f * wblfit(life)[0][i]),
        1e-10,
        'wbl'
      );
    }
  });
  it('normfit and lognfit of equal observations and of one observation', () => {
    expect(normfit([2, 2, 2])).toEqual([
      [2, 0],
      [
        [2, 0],
        [2, 0],
      ],
    ]);
    expect(normfit([2])).toEqual([
      [2, 0],
      [
        [-Infinity, 0],
        [Infinity, Infinity],
      ],
    ]);
    expect(lognfit([1, 1])).toEqual([
      [0, 0],
      [
        [0, 0],
        [0, 0],
      ],
    ]);
  });
  it('nbinfit of data that are not overdispersed is the Poisson limit', () => {
    const limit = [
      [Infinity, 1],
      [
        [Infinity, 1],
        [Infinity, 1],
      ],
    ];
    expect(nbinfit([2, 3, 2, 3])).toEqual(limit);
    expect(nbinfit([0, 0, 0])).toEqual(limit);
  });
  it('poissfit of zeros', () => {
    const [lambda, [lower, upper]] = poissfit([0, 0, 0, 0]);
    expect([lambda, lower]).toEqual([0, 0]);
    // P(no events in 4 periods) = exp(-4 lambda) = alpha / 2.
    relClose(upper, Math.log(40) / 4, 1e-14, 'upper');
  });
  it('gives NaN limits where the asymptotic law fails (k <= -1/2)', () => {
    const bounded = Array.from({ length: 30 }, (_, i) => 1 - ((i + 0.5) / 30) ** 0.7);
    const [[k], [lower, upper]] = gpfit(bounded);
    expect(k).toBeLessThan(-0.5);
    expect([...lower, ...upper]).toEqual([NaN, NaN, NaN, NaN]);
  });
  it('throws clear errors', () => {
    for (const fit of [...Object.values(FITS), exponentialFit, poissfit, raylfit, unifit]) {
      const run = fit as (data: unknown, options?: unknown) => unknown;
      expect(() => run([]), fit.name).toThrow(RangeError);
      expect(() => run([1, NaN]), fit.name).toThrow(RangeError);
      expect(() => run([1, Infinity]), fit.name).toThrow(RangeError);
      expect(() => run('abc'), fit.name).toThrow(TypeError);
      expect(() => run([1, 2], 0), fit.name).toThrow(/alpha must be in/);
      expect(() => run([1, 2], { alpha: '0.1' }), fit.name).toThrow(TypeError);
      expect(() => run([1, 2], { beta: 1 }), fit.name).toThrow(TypeError);
      expect(() => run([1, 2], { frequency: [1] }), fit.name).toThrow(/must have the length/);
    }
    expect(() => gamfit([1, -2])).toThrow(/gamfit:.*positive/);
    expect(() => gamfit([2, 2, 2])).toThrow(/gamfit:.*no maximum/);
    expect(() => gpfit([-1, 2])).toThrow(/must not be negative/);
    expect(() => gpfit([1, 2, 3, 4, 5])).toThrow(/no maximum/);
    expect(() => betafit([0.2, 1.2])).toThrow(/in \[0, 1\]/);
    expect(() => betafit([0.2, 0.2])).toThrow(/not all be equal/);
    expect(() => nbinfit([0.5, 9])).toThrow(/integer/);
    expect(() => exponentialFit([1, 2], { censoring: [1, 1] })).toThrow(/censored/);
    expect(() => betafit([0.1, 0.4], { censoring: [0, 1] } as never)).toThrow(TypeError);
    expect(() => binofit(3, 2)).toThrow(RangeError);
    expect(() => binofit(0, 0)).toThrow(RangeError);
    expect(() => binofit(1.5, 2)).toThrow(RangeError);
    expect(() => binofit([], 2)).toThrow(RangeError);
    expect(() => binofit([1, 2], [3])).toThrow(RangeError);
    expect(() => binofit('3' as never, 4)).toThrow(TypeError);
  });
  it('likelihood functions outside of the parameter space and of the support', () => {
    const nan = [
      [NaN, NaN],
      [NaN, NaN],
    ];
    expect(normlike([0, -1], [1])).toEqual([NaN, nan]);
    expect(gamlike([1, 1], [-1])).toEqual([NaN, nan]);
    expect(betalike([1, 1], [2])).toEqual([NaN, nan]);
    expect(explike(-1, [1])).toEqual([NaN, NaN]);
    expect(gplike([-0.5, 1], [3])[0]).toBe(Infinity);
    expect(gevlike([0.5, 1, 0], [-3])[0]).toBe(Infinity);
    expect(() => normlike([0], [1])).toThrow(/2 entries/);
    expect(() => normlike([0, NaN], [1])).toThrow(RangeError);
    expect(() => normlike([0, 1], [])).toThrow(RangeError);
    expect(() => normlike([0, 1], [1], { weight: [1] } as never)).toThrow(TypeError);
    expect(() => explike('1' as never, [1])).toThrow(TypeError);
  });
});

describe('paramci (#1687)', () => {
  const alpha = 0.1;
  const families = {
    normfit: 'Normal',
    lognfit: 'Lognormal',
    evfit: 'ExtremeValue',
    wblfit: 'Weibull',
    gamfit: 'Gamma',
    gevfit: 'GeneralizedExtremeValue',
    gpfit: 'GeneralizedPareto',
    nbinfit: 'NegativeBinomial',
    betafit: 'Beta',
  } as const;
  exact.fits.forEach((row, index) => {
    if (!row.ratio) return;
    it(`likelihood-ratio limits of ${row.fn} #${index}`, () => {
      const pd = stats.fitdist(row.x, families[row.fn as keyof typeof families], {
        censoring: row.censoring,
        frequency: row.frequency,
      });
      const selected = row.params.map((_, i) => i);
      const [lower, upper] = stats.paramci(pd, { alpha, type: 'lr', parameter: selected });
      allClose(lower, row.ratio[0], 1e-8, `${row.fn} lower`);
      allClose(upper, row.ratio[1], 1e-8, `${row.fn} upper`);
    });
  });
  it('likelihood-ratio limits with closed forms', () => {
    const { x, exponential, normal, binomial, binomial_zero } = exact.ratio;
    const limits = (name: string, data: number[], options = {}): Limits =>
      stats.paramci(stats.fitdist(data, name, options), { alpha, type: 'lr' });
    allClose(limits('Exponential', x).flat(), exponential, 1e-9, 'exponential');
    const [lower, upper] = limits('Normal', x);
    allClose(lower, normal[0], 1e-8, 'normal lower');
    allClose(upper, normal[1], 1e-8, 'normal upper');
    const trials = (hits: number) => Array.from({ length: 12 }, (_, i) => Number(i < hits));
    const [low, high] = limits('Binomial', trials(3));
    allClose([low[1], high[1]], binomial, 1e-9, 'binomial');
    const [zeroLow, zeroHigh] = limits('Binomial', trials(0));
    allClose([zeroLow[1], zeroHigh[1]], binomial_zero, 1e-9, 'binomial of 0');
  });
  it('Wald limits, the log scale and the selection', () => {
    const row = exact.fits.find((f) => f.fn === 'wblfit' && !f.censoring);
    if (!row) throw new Error('no reference');
    const pd = stats.fitdist(row.x, 'Weibull');
    allClose(stats.paramci(pd, { alpha }).flat(), [...row.lower, ...row.upper], 1e-9, 'default');
    const z = 1.6448536269514722;
    const half = row.params.map((_, i) => z * Math.sqrt(num(row.avar[i][i])));
    const [lower, upper] = stats.paramci(pd, { alpha, type: 'wald', logFlag: false });
    allClose(
      lower,
      row.params.map((p, i) => num(p) - half[i]),
      1e-9,
      'real lower'
    );
    allClose(
      upper,
      row.params.map((p, i) => num(p) + half[i]),
      1e-9,
      'real upper'
    );
    const one = stats.paramci(pd, { alpha, type: 'wald', parameter: pd.parameterNames[1] });
    allClose(one.flat(), [row.lower[1], row.upper[1]], 1e-9, 'one');
    expect(stats.paramci(pd)).toEqual(pd.paramci());
  });
  it('throws clear errors', () => {
    const pd = stats.fitdist([1, 2, 3, 4.5], 'Weibull');
    expect(() => stats.paramci([1, 2] as never)).toThrow(TypeError);
    expect(() => stats.paramci(stats.normalDist(0, 1) as never)).toThrow(TypeError);
    expect(() => stats.paramci(pd, { type: 'exact' })).toThrow(/no exact limits/);
    expect(() => stats.paramci(pd, { type: 'score' as never })).toThrow(RangeError);
    expect(() => stats.paramci(pd, { parameter: 'nu' })).toThrow(RangeError);
    expect(() => stats.paramci(pd, { parameter: 2 })).toThrow(RangeError);
    expect(() => stats.paramci(pd, { logFlag: true })).toThrow(TypeError);
    expect(() => stats.paramci(pd, { alpha: 1 })).toThrow(RangeError);
    const normal = stats.fitdist([1, 2, 3, 4.5], 'Normal');
    expect(() => stats.paramci(normal, { type: 'wald', logFlag: true })).toThrow(RangeError);
  });
});

describe('fitdist and proflik (#1687): searches that start outside of the support', () => {
  it('proflik has the maximum over the other parameters', () => {
    const { x, censoring, k, ll, sigma } = exact.profile;
    const pd = stats.fitdist(x, 'GeneralizedPareto', { censoring });
    const profile = stats.proflik(pd, 'k', k);
    allClose(profile.ll, ll, 1e-11, 'll');
    // A search on function values has half of the digits (measured error: 6e-7).
    allClose(
      profile.parameters.map((p) => p[1]),
      sigma,
      2e-6,
      'sigma'
    );
  });
  it('throws where the likelihood grows without limit', () => {
    expect(() => stats.fitdist([2, 2, 2], 'Weibull')).toThrow(/no maximum/);
    expect(() => stats.fitdist([1, 2, 3, 4, 5], 'GeneralizedPareto')).toThrow(/no maximum/);
  });
});
