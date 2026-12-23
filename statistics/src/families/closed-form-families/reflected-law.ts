import { Complex } from '@danielsimonjr/mathts-core';
import { type Distribution, type f64 } from '../types.js';
import { buildDistribution } from '../family-core/distribution-builder.js';
import { samplersFromDraw } from '../parametric-families/family-helper.js';

/**
 * The law of `-X` for a continuous `X`. The two tails trade places, so both keep their accuracy.
 */
export function reflectedLaw(base: Distribution): Distribution {
  const [a, b] = base.support();
  const at =
    (f: (x: f64) => f64) =>
    (x: f64): f64 =>
      f(-x);
  const negated =
    (f: (p: f64) => f64) =>
    (p: f64): f64 =>
      0 - f(p);
  const inUnit =
    (f: (p: f64) => f64) =>
    (p: f64): f64 =>
      p >= 0 && p <= 1 ? 0 - f(p) : NaN;
  return buildDistribution({
    kind: 'continuous',
    support: [-b, -a],
    pdf: at(base.pdf),
    logpdf: at(base.logpdf),
    cdf: at(base.sf),
    logcdf: at(base.logsf),
    sf: at(base.cdf),
    logsf: at(base.logcdf),
    quantile: inUnit(base.isf),
    isf: inUnit(base.quantile),
    ilogcdf: negated(base.ilogccdf),
    ilogccdf: negated(base.ilogcdf),
    mean: -base.mean,
    variance: base.variance,
    skewness: -base.skewness,
    kurtosis: base.kurtosis,
    mode: -base.mode,
    entropy: base.entropy,
    rawMoment: (n) => (n % 2 === 0 ? 1 : -1) * base.moment(n),
    centralMoment: (n) => (n % 2 === 0 ? 1 : -1) * base.moment(n, { kind: 'central' }),
    characteristicFunction: (t) => {
      const value = base.characteristicFunction(t);
      return new Complex(value.re, -value.im);
    },
    mgf: at(base.mgf),
    ...samplersFromDraw((rng) => -(base.sampleWith?.(rng) ?? base.quantile(rng()))),
  });
}
