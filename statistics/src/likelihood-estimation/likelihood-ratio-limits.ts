/**
 * Confidence limits from the likelihood ratio: the values of a parameter at which the profile
 * log-likelihood is `chi2inv(1 - alpha, 1) / 2` below its maximum.
 *
 * @packageDocumentation
 */
import { type FitScale } from '../named-distributions/maximum-likelihood.js';

/** The profile of one parameter. */
export interface LikelihoodProfile {
  /** Maximum likelihood estimate of the parameter. */
  estimate: number;
  /** Free coordinate of the parameter, which also says where its space ends. */
  scale: FitScale;
  /** Standard error of the estimate, for the first step; NaN when it is not known. */
  standardError: number;
  /**
   * Minimum of the negative log-likelihood over the other parameters, minus the global minimum;
   * NaN where there is no such minimum.
   */
  excess: (value: number) => number;
}

/** Largest distance from the origin in the free coordinate before the value is at an end. */
const FREE_LIMIT: Record<FitScale, number> = { real: Infinity, log: 700, logit: 36 };
const ENDS: Record<FitScale, readonly [number, number]> = {
  real: [-Infinity, Infinity],
  log: [0, Infinity],
  logit: [0, 1],
};

const toFree = (scale: FitScale, v: number): number => {
  if (scale === 'real') return v;
  const u = scale === 'log' ? Math.log(v) : Math.log(v / (1 - v));
  return Math.max(-FREE_LIMIT[scale], Math.min(FREE_LIMIT[scale], u));
};
const fromFree = (scale: FitScale, u: number): number =>
  scale === 'log' ? Math.exp(u) : scale === 'logit' ? 1 / (1 + Math.exp(-u)) : u;

/**
 * Zero of `f` between `inside` (where `f < 0`) and `outer` (where `f` is positive or NaN): the
 * Illinois rule. NaN when `f` is NaN before it gets to 0.
 */
function crossing(f: (u: number) => number, inside: number, outer: number, fOuter: number): number {
  let [a, fa] = [inside, f(inside)];
  let [b, fb] = [outer, fOuter];
  let side = 0;
  const found = (u: number): number => (Number.isNaN(fb) ? NaN : u);
  for (let i = 0; i < 200 && Math.abs(b - a) > 1e-14 * Math.max(1e-300, Math.abs(b)); i++) {
    let u = fb < Infinity && i % 4 !== 3 ? b - (fb * (b - a)) / (fb - fa) : (a + b) / 2;
    if (!((u - a) * (b - u) > 0)) u = (a + b) / 2;
    const fu = f(u);
    if (fu === 0) return u;
    if (u === a || u === b) return found(u);
    if (fu < 0) {
      [a, fa] = [u, fu];
      if (side === -1) fb /= 2;
      side = -1;
    } else {
      [b, fb] = [u, fu];
      if (side === 1) fa /= 2;
      side = 1;
    }
  }
  return found((a + b) / 2);
}

/**
 * Lower and upper likelihood-ratio limit of a parameter.
 *
 * @param profile - The profile likelihood
 * @param z - Normal quantile `norminv(1 - alpha / 2)`
 * @returns The limits: the end of the parameter space where the profile never falls far enough, and
 *   NaN where the likelihood has no maximum over the other parameters before it falls so far
 */
export function likelihoodRatioLimits(profile: LikelihoodProfile, z: number): [number, number] {
  const { estimate, scale, standardError } = profile;
  const f = (u: number): number => profile.excess(fromFree(scale, u)) - (z * z) / 2;
  const center = toFree(scale, estimate);
  const slope =
    scale === 'log' ? 1 / estimate : scale === 'logit' ? 1 / (estimate * (1 - estimate)) : 1;
  const wald = z * standardError * slope;
  const width = wald > 0 && wald < Infinity ? wald : scale === 'real' ? Math.abs(estimate) || 1 : 1;
  const limit = (sign: 1 | -1): number => {
    const last = sign * FREE_LIMIT[scale];
    let inside = center;
    for (let step = width, i = 0; i < 100; step *= 2, i++) {
      const u = sign === 1 ? Math.min(last, center + step) : Math.max(last, center - step);
      const fu = f(u);
      if (!(fu < 0)) return fromFree(scale, crossing(f, inside, u, fu));
      inside = u;
      if (u === last) break;
    }
    return ENDS[scale][sign === 1 ? 1 : 0];
  };
  return [limit(-1), limit(1)];
}

/** The model behind a profile likelihood. */
export interface ProfileModel {
  /** Maximum likelihood estimates of all parameters. */
  estimate: readonly number[];
  /** Index of the parameter of the profile. */
  index: number;
  /** Covariance of the estimates. */
  covariance: readonly (readonly number[])[];
  /** Negative log-likelihood. */
  nll: (values: readonly number[]) => number;
  /** Minimize over the other parameters from a valid start; `null` without a minimum. */
  minimize: (start: readonly number[]) => number[] | null;
}

/**
 * The minimum of a likelihood over the other parameters, as a function of one parameter.
 *
 * The support of a law can depend on its parameters, so the estimates with one parameter changed
 * can make an observation impossible. Each search therefore starts on the line on which the
 * minimum moves in the quadratic model, and goes there in smaller steps when that fails.
 *
 * @returns A function that gives all parameters; `null` where there is no minimum
 */
export function profileMinimizer(model: ProfileModel): (value: number) => number[] | null {
  const { estimate, index, covariance, nll, minimize } = model;
  let near: readonly number[] = estimate;
  const reach = (value: number): number[] | null => {
    const shifted = near.map((v, j) => {
      const ratio = covariance[j][index] / covariance[index][index];
      return v + (value - near[index]) * (Number.isFinite(ratio) ? ratio : 0);
    });
    for (const from of [shifted, near, estimate]) {
      const start = from.map((v, j) => (j === index ? value : v));
      const found = nll(start) < Infinity ? minimize(start) : null;
      if (found) return found;
    }
    return null;
  };
  return (value) => {
    let target = value;
    for (let i = 0; i < 24; i++) {
      const found = reach(target);
      if (found) {
        near = found;
        if (target === value) return found;
        target = value;
      } else target = (near[index] + target) / 2;
    }
    return null;
  };
}
