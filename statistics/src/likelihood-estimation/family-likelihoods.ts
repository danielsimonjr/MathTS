/**
 * Negative log-likelihoods of the classical families with exact derivatives in the parameters. The
 * parameters and their order are those of MATLAB (`fitdist`, and the `*like` functions).
 *
 * @packageDocumentation
 */
import { type FitData } from './start-values.js';
import { _lgamma } from '@danielsimonjr/mathts-core/special';
import {
  addJets,
  affineJet,
  composeJet,
  constantJet,
  expJet,
  lgammaJet,
  log1mexpJet,
  log1pRatioJet,
  logGammaUpperJet,
  logJet,
  multiplyJets,
  normalLogSfJet,
  reciprocalJet,
  sumJets,
  type ParameterJet,
} from './parameter-jets.js';

type Jet = ParameterJet;
type Parameters = readonly Jet[];

/** Negative log-likelihood of a sample as a function of the parameters. */
export type LikelihoodForm = (sample: FitData, parameters: Parameters) => Jet;

const LOG_ROOT_2PI = 0.5 * Math.log(2 * Math.PI);

/** Sum of a log density over the exact and a log survivor function over the censored values. */
function pointwise(
  logpdf: (x: number, p: Parameters) => Jet,
  logsf: (x: number, p: Parameters) => Jet
): LikelihoodForm {
  return ({ x, censored, freq }, p) =>
    sumJets(
      x.length,
      p[0].g.length,
      (i) => -freq[i],
      (i) => (censored[i] ? logsf : logpdf)(x[i], p)
    );
}

/** `(x - mu) / sigma`. */
const standardize = (x: number, mu: Jet, sigma: Jet): Jet =>
  multiplyJets(affineJet(mu, -1, x), reciprocalJet(sigma));

const square = (u: Jet): Jet => multiplyJets(u, u);

const normal = {
  logpdf: (x: number, [mu, sigma]: Parameters): Jet =>
    addJets(
      affineJet(square(standardize(x, mu, sigma)), -0.5, -LOG_ROOT_2PI),
      affineJet(logJet(sigma), -1)
    ),
  logsf: (x: number, [mu, sigma]: Parameters): Jet => normalLogSfJet(standardize(x, mu, sigma)),
};

/** Extreme value law of minima. */
const extremeValue = {
  logpdf: (x: number, [mu, sigma]: Parameters): Jet => {
    const z = standardize(x, mu, sigma);
    return addJets(z, affineJet(logJet(sigma), -1), affineJet(expJet(z), -1));
  },
  logsf: (x: number, [mu, sigma]: Parameters): Jet =>
    affineJet(expJet(standardize(x, mu, sigma)), -1),
};

/** The law of `ln x` for the scale `a` and the shape `b` of a Weibull law. */
const weibullLogLaw = ([a, b]: Parameters): Parameters => [logJet(a), reciprocalJet(b)];

const outside = (d: number): Jet => constantJet(-Infinity, d);

/** `ln(1 + k z) / k`, or `null` outside of the support. */
function reduced(z: Jet, k: Jet): Jet | null {
  const kz = multiplyJets(k, z);
  return kz.v > -1 ? multiplyJets(z, log1pRatioJet(kz)) : null;
}

/** `lgamma(x + r) - lgamma(r)` for each count: `sum_{k < x} ln(r + k)` where that is short. */
function risingLogs({ x, freq }: FitData, r: Jet): Jet {
  const top = x.reduce((a, b) => Math.max(a, b), 0);
  if (top > 1e5) {
    const below = affineJet(lgammaJet(r), -1);
    return sumJets(
      x.length,
      r.g.length,
      (i) => freq[i],
      (i) => addJets(lgammaJet(affineJet(r, 1, x[i])), below)
    );
  }
  const above = new Array<number>(top + 1).fill(0);
  x.forEach((v, i) => {
    above[v] += freq[i];
  });
  let [f0, f1, f2, count] = [0, 0, 0, 0];
  for (let k = top - 1; k >= 0; k--) {
    count += above[k + 1];
    const s = 1 / (r.v + k);
    f0 += count * Math.log(r.v + k);
    f1 += count * s;
    f2 -= count * s * s;
  }
  return composeJet(r, f0, f1, f2);
}

/**
 * Bounds that stand for the observations 0 and 1 of a beta sample, as in MATLAB: 0 is an
 * observation below `low`, and 1 is an observation above `1 - gap`.
 */
const BETA_EDGE = { low: Math.sqrt(2 ** -1022), gap: 2 ** -53 };

/** Log densities of a beta sample, one term per observation; 0 and 1 count as censored there. */
export function betaTerms(x: number, [a, b]: Parameters): Jet {
  const logBeta = addJets(lgammaJet(a), lgammaJet(b), affineJet(lgammaJet(addJets(a, b)), -1));
  // I_x(a, b) = x^a / (a B(a, b)) (1 + O(x)), and the correction is below the rounding error.
  const edge = (shape: Jet, at: number): Jet =>
    addJets(affineJet(shape, Math.log(at)), affineJet(logJet(shape), -1), affineJet(logBeta, -1));
  if (x < BETA_EDGE.low) return edge(a, BETA_EDGE.low);
  if (x > 1 - BETA_EDGE.gap) return edge(b, BETA_EDGE.gap);
  return addJets(
    affineJet(a, Math.log(x), -Math.log(x)),
    affineJet(b, Math.log1p(-x), -Math.log1p(-x)),
    affineJet(logBeta, -1)
  );
}

/** Beta law `(a, b)`: the terms depend on the data only through two sums. */
const beta: LikelihoodForm = (sample, p) => {
  const [a, b] = p;
  const edge: number[] = [];
  let [n, logs, logs1] = [0, 0, 0];
  sample.x.forEach((v, i) => {
    if (v < BETA_EDGE.low || v > 1 - BETA_EDGE.gap) {
      edge.push(i);
      return;
    }
    n += sample.freq[i];
    logs += sample.freq[i] * Math.log(v);
    logs1 += sample.freq[i] * Math.log1p(-v);
  });
  const logBeta = addJets(lgammaJet(a), lgammaJet(b), affineJet(lgammaJet(addJets(a, b)), -1));
  return addJets(
    affineJet(logBeta, n, logs + logs1),
    affineJet(a, -logs),
    affineJet(b, -logs1),
    sumJets(
      edge.length,
      a.g.length,
      (i) => -sample.freq[edge[i]],
      (i) => betaTerms(sample.x[edge[i]], p)
    )
  );
};

const generalizedExtremeValue = {
  logpdf: (x: number, [k, sigma, mu]: Parameters): Jet => {
    const t = reduced(standardize(x, mu, sigma), k);
    if (!t) return outside(k.g.length);
    return addJets(
      affineJet(logJet(sigma), -1),
      affineJet(multiplyJets(affineJet(k, 1, 1), t), -1),
      affineJet(expJet(affineJet(t, -1)), -1)
    );
  },
  logsf: (x: number, [k, sigma, mu]: Parameters): Jet => {
    const t = reduced(standardize(x, mu, sigma), k);
    // Above the upper end point the survivor function is 0; below the lower one it is 1.
    if (!t) return k.v < 0 ? outside(k.g.length) : constantJet(0, k.g.length);
    return log1mexpJet(expJet(affineJet(t, -1)));
  },
};

const generalizedPareto = {
  logpdf: (x: number, [k, sigma, theta]: Parameters): Jet => {
    const z = standardize(x, theta, sigma);
    const t = z.v >= 0 ? reduced(z, k) : null;
    if (!t) return outside(k.g.length);
    return addJets(
      affineJet(logJet(sigma), -1),
      affineJet(multiplyJets(affineJet(k, 1, 1), t), -1)
    );
  },
  logsf: (x: number, [k, sigma, theta]: Parameters): Jet => {
    const z = standardize(x, theta, sigma);
    if (z.v < 0) return constantJet(0, k.g.length);
    const t = reduced(z, k);
    return t ? affineJet(t, -1) : outside(k.g.length);
  },
};

/** The forms by the canonical name of the family. */
export const FAMILY_LIKELIHOODS = {
  Beta: beta,
  Exponential: /* @__PURE__ */ pointwise(
    (x, [mu]) => addJets(affineJet(logJet(mu), -1), affineJet(reciprocalJet(mu), -x)),
    (x, [mu]) => affineJet(reciprocalJet(mu), -x)
  ),
  ExtremeValue: /* @__PURE__ */ pointwise(extremeValue.logpdf, extremeValue.logsf),
  Gamma: /* @__PURE__ */ pointwise(
    (x, [a, b]) =>
      addJets(
        affineJet(a, Math.log(x), -Math.log(x)),
        affineJet(reciprocalJet(b), -x),
        affineJet(lgammaJet(a), -1),
        affineJet(multiplyJets(a, logJet(b)), -1)
      ),
    (x, [a, b]) => logGammaUpperJet(a, affineJet(reciprocalJet(b), x))
  ),
  GeneralizedExtremeValue: /* @__PURE__ */ pointwise(
    generalizedExtremeValue.logpdf,
    generalizedExtremeValue.logsf
  ),
  GeneralizedPareto: /* @__PURE__ */ pointwise(generalizedPareto.logpdf, generalizedPareto.logsf),
  Lognormal: /* @__PURE__ */ pointwise(
    (x, p) => affineJet(normal.logpdf(Math.log(x), p), 1, -Math.log(x)),
    (x, p) => normal.logsf(Math.log(x), p)
  ),
  /** Failures before the success number `R`; without censoring. */
  NegativeBinomial: ((sample, [r, p]) => {
    const total = sample.x.reduce((acc, v, i) => acc + sample.freq[i] * v, 0);
    const factorials = sample.x.reduce((acc, v, i) => acc + sample.freq[i] * _lgamma(v + 1), 0);
    return addJets(
      affineJet(risingLogs(sample, r), -1, factorials),
      affineJet(multiplyJets(r, logJet(p)), -sample.n),
      affineJet(logJet(affineJet(p, -1, 1)), -total)
    );
  }) as LikelihoodForm,
  Normal: /* @__PURE__ */ pointwise(normal.logpdf, normal.logsf),
  Rayleigh: /* @__PURE__ */ pointwise(
    (x, [b]) =>
      addJets(
        affineJet(logJet(b), -2, Math.log(x)),
        affineJet(square(reciprocalJet(b)), -0.5 * x * x)
      ),
    (x, [b]) => affineJet(square(reciprocalJet(b)), -0.5 * x * x)
  ),
  Weibull: /* @__PURE__ */ pointwise(
    (x, p) => affineJet(extremeValue.logpdf(Math.log(x), weibullLogLaw(p)), 1, -Math.log(x)),
    (x, p) => extremeValue.logsf(Math.log(x), weibullLogLaw(p))
  ),
} satisfies Record<string, LikelihoodForm>;

/** The form of a family for a sample, when there is one. */
export function likelihoodForm(name: string, isComplete: boolean): LikelihoodForm | undefined {
  if (!isComplete && (name === 'Beta' || name === 'NegativeBinomial')) return undefined;
  return (FAMILY_LIKELIHOODS as Readonly<Record<string, LikelihoodForm | undefined>>)[name];
}
