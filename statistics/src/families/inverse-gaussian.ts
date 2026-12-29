import { Complex } from '@danielsimonjr/mathts-core';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { erfcx } from '../probability-laws/erfinv-erfcx-dawson.js';
import { type f64, type SampleNOptions, type Distribution } from './types.js';
import { _sampleNDispatch, _contSample } from './sampling.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { _normalCdfStd, invertContinuousQuantile } from './scalars.js';
import { buildDistribution } from './family-core/distribution-builder.js';
import { invertContinuousSf, logSumExp2, normalLogCdfStd } from './family-core/tail-math.js';

const LOG_2PI = Math.log(2 * Math.PI);

/** Double factorial (2k - 1)!! for non-negative integer k. */
function oddDoubleFact(k: number): f64 {
  let r = 1;
  for (let i = 1; i <= k; i++) r *= 2 * i - 1;
  return r;
}

/**
 * Inverse-Gaussian (Wald) distribution — mean `mu` > 0, shape `lambda` > 0.
 * SciPy: `scipy.stats.invgauss(mu/lambda, scale=lambda)`. The SciPy mean is `mu_scipy * scale`;
 * here `mu` is the actual mean directly.
 * @example invGaussDist(1, 1).pdf(1) // 0.3989422804
 */
export function invGaussDist(mu: number, lambda: number): Distribution {
  _noIgnoredOptions('invGaussDist', arguments, 2);
  mu = _numberArg('invGaussDist', 'mu', mu);
  lambda = _numberArg('invGaussDist', 'lambda', lambda);
  if (mu <= 0 || lambda <= 0)
    throw prefixedDomainError('invGaussDist', 'mu and lambda must be positive');

  const logLambda = Math.log(lambda);

  const logpdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0 || x === Infinity) return -Infinity;
    const diff = x - mu;
    return (
      0.5 * (logLambda - LOG_2PI - 3 * Math.log(x)) - (lambda * diff * diff) / (2 * mu * mu * x)
    );
  };

  // Overflow-free CDF: Phi(a) + exp(2*lambda/mu) * Phi(b), where 2*lambda/mu - b^2/2 = -a^2/2 <= 0!
  const cdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return 0;
    if (x === Infinity) return 1;
    const s = Math.sqrt(lambda / x);
    const a = s * (x / mu - 1);
    const b = -s * (x / mu + 1);
    const second = 0.5 * Math.exp(-0.5 * a * a) * erfcx(-b / Math.SQRT2);
    return Math.min(1, _normalCdfStd(a) + second);
  };

  // Upper tail: S(x) = Phi(-a) - exp(2*lambda/mu) * Phi(b)
  // For a > 0 (x > mu): 0.5 * exp(-a^2/2) * (erfcx(a/sqrt(2)) - erfcx(-b/sqrt(2))).
  const sfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return 1;
    if (x === Infinity) return 0;
    const s = Math.sqrt(lambda / x);
    const a = s * (x / mu - 1);
    const b = -s * (x / mu + 1);
    if (a <= 0) {
      return Math.max(0, 1 - cdfFn(x));
    }
    const diff = erfcx(a / Math.SQRT2) - erfcx(-b / Math.SQRT2);
    return Math.max(0, 0.5 * Math.exp(-0.5 * a * a) * diff);
  };

  const logcdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return -Infinity;
    if (x === Infinity) return 0;
    const s = Math.sqrt(lambda / x);
    const a = s * (x / mu - 1);
    const b = -s * (x / mu + 1);
    if (a > 0) return Math.log1p(-sfFn(x));
    const logFirst = normalLogCdfStd(a);
    const logSecond = -Math.LN2 - 0.5 * a * a + Math.log(erfcx(-b / Math.SQRT2));
    return logSumExp2(logFirst, logSecond);
  };

  const logsfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0) return 0;
    if (x === Infinity) return -Infinity;
    const s = Math.sqrt(lambda / x);
    const a = s * (x / mu - 1);
    const b = -s * (x / mu + 1);
    if (a <= 0) return Math.log1p(-cdfFn(x));
    const diff = erfcx(a / Math.SQRT2) - erfcx(-b / Math.SQRT2);
    if (diff <= 0) return -Infinity;
    return -Math.LN2 - 0.5 * a * a + Math.log(diff);
  };

  const pdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (x <= 0 || x === Infinity) return 0;
    return Math.exp(logpdfFn(x));
  };
  const tails = { cdf: cdfFn, sf: sfFn, pdf: pdfFn };
  const quantile = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return 0;
    if (p >= 1) return Infinity;
    return invertContinuousQuantile(p, tails, 'positive', { lo: 0, hi: mu, guess: mu });
  };
  const isfFn = (q: f64): f64 => {
    if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
    if (q === 0) return Infinity;
    if (q === 1) return 0;
    return invertContinuousSf(q, tails, 'positive', { lo: 0, hi: mu, guess: mu });
  };

  const ratio = mu / lambda;
  const modeVal = mu * (Math.sqrt(1 + (9 * ratio * ratio) / 4) - 1.5 * ratio);

  return buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: lambda,
    support: [0, Infinity],
    pdf: pdfFn,
    logpdf: logpdfFn,
    cdf: cdfFn,
    logcdf: logcdfFn,
    sf: sfFn,
    logsf: logsfFn,
    quantile,
    isf: isfFn,
    mean: mu,
    variance: (mu * mu * mu) / lambda,
    skewness: 3 * Math.sqrt(ratio),
    kurtosis: 15 * ratio,
    mode: modeVal,
    characteristicFunction: (t: f64) => {
      if (Number.isNaN(t)) return new Complex(NaN, NaN);
      // exp((lambda / mu) * (1 - sqrt(1 - 2 * i * mu^2 * t / lambda)))
      const imArg = (-2 * mu * mu * t) / lambda;
      const r = Math.hypot(1, imArg);
      const sqrtRe = Math.sqrt(0.5 * (r + 1));
      const sqrtIm = (imArg >= 0 ? 1 : -1) * Math.sqrt(0.5 * (r - 1));
      const coeff = lambda / mu;
      const expRe = coeff * (1 - sqrtRe);
      const expIm = -coeff * sqrtIm;
      const mag = Math.exp(expRe);
      return new Complex(mag * Math.cos(expIm), mag * Math.sin(expIm));
    },
    mgf: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      const disc = 1 - (2 * mu * mu * t) / lambda;
      if (disc < 0) return Infinity;
      return Math.exp((lambda / mu) * (1 - Math.sqrt(disc)));
    },
    cgf: (t: f64) => {
      const disc = 1 - (2 * mu * mu * t) / lambda;
      return disc < 0 ? Infinity : (2 * mu * t) / (1 + Math.sqrt(disc));
    },
    cumulant: (n: number) => {
      if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`cumulant: order must be a positive integer (got ${n})`);
      }
      if (n === 1) return mu;
      return (oddDoubleFact(n - 1) * Math.pow(mu, 2 * n - 1)) / Math.pow(lambda, n - 1);
    },
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}
