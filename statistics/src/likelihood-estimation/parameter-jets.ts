/**
 * Second-order Taylor arithmetic in the parameters of a likelihood: a value with its exact gradient
 * and Hessian. A log density written with these operations gives the score and the observed
 * information without finite differences.
 *
 * @packageDocumentation
 */
import { _lgamma, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { polygammaPositive } from '../families/extended-families/law-helpers.js';
import { normalLogSfStd } from '../families/family-core/tail-math.js';

/** A function of `d` parameters at one point: value, gradient, and Hessian by rows. */
export interface ParameterJet {
  readonly v: number;
  readonly g: readonly number[];
  readonly h: readonly number[];
}

type Jet = ParameterJet;

/** The constant `v` as a function of `d` parameters. */
export const constantJet = (v: number, d: number): Jet => ({
  v,
  g: new Array<number>(d).fill(0),
  h: new Array<number>(d * d).fill(0),
});

/** The parameter `i` of `d`, with the value `v`. */
export function parameterJet(v: number, i: number, d: number): Jet {
  const jet = constantJet(v, d);
  return { ...jet, g: jet.g.map((_, k) => (k === i ? 1 : 0)) };
}

/** `f(u)` for a function with the value `f0` and the derivatives `f1` and `f2` at `u`. */
export function composeJet(u: Jet, f0: number, f1: number, f2: number): Jet {
  const d = u.g.length;
  return {
    v: f0,
    g: u.g.map((a) => f1 * a),
    h: u.h.map((a, k) => f1 * a + f2 * u.g[Math.floor(k / d)] * u.g[k % d]),
  };
}

/** Sum of functions. */
export function addJets(first: Jet, ...rest: readonly Jet[]): Jet {
  const g = first.g.slice();
  const h = first.h.slice();
  let v = first.v;
  for (const u of rest) {
    v += u.v;
    for (let i = 0; i < g.length; i++) g[i] += u.g[i];
    for (let i = 0; i < h.length; i++) h[i] += u.h[i];
  }
  return { v, g, h };
}

/** `sum_i weight(i) term(i)` over `n` terms in `d` parameters. */
export function sumJets(
  n: number,
  d: number,
  weight: (i: number) => number,
  term: (i: number) => Jet
): Jet {
  const g = new Array<number>(d).fill(0);
  const h = new Array<number>(d * d).fill(0);
  let v = 0;
  for (let i = 0; i < n; i++) {
    const [w, u] = [weight(i), term(i)];
    v += w * u.v;
    for (let k = 0; k < d; k++) g[k] += w * u.g[k];
    for (let k = 0; k < h.length; k++) h[k] += w * u.h[k];
  }
  return { v, g, h };
}

/** `c u + shift`. */
export const affineJet = (u: Jet, c: number, shift = 0): Jet => ({
  v: c * u.v + shift,
  g: u.g.map((a) => c * a),
  h: u.h.map((a) => c * a),
});

/** `a b`. */
export function multiplyJets(a: Jet, b: Jet): Jet {
  const d = a.g.length;
  return {
    v: a.v * b.v,
    g: a.g.map((ga, i) => ga * b.v + a.v * b.g[i]),
    h: a.h.map((ha, k) => {
      const [i, j] = [Math.floor(k / d), k % d];
      return ha * b.v + a.v * b.h[k] + a.g[i] * b.g[j] + a.g[j] * b.g[i];
    }),
  };
}

/** `1 / u`. */
export const reciprocalJet = (u: Jet): Jet => {
  const r = 1 / u.v;
  return composeJet(u, r, -r * r, 2 * r * r * r);
};

/** `ln u`. */
export const logJet = (u: Jet): Jet => composeJet(u, Math.log(u.v), 1 / u.v, -1 / (u.v * u.v));

/** `e^u`. */
export const expJet = (u: Jet): Jet => {
  const e = Math.exp(u.v);
  return composeJet(u, e, e, e);
};

/** `ln(1 - e^-u)` for `u > 0`. */
export const log1mexpJet = (u: Jet): Jet => {
  const value = u.v > Math.LN2 ? Math.log1p(-Math.exp(-u.v)) : Math.log(-Math.expm1(-u.v));
  const slope = 1 / Math.expm1(u.v);
  return composeJet(u, value, slope, -slope * (1 + slope));
};

/** `ln Gamma(u)` for `u > 0`. */
export const lgammaJet = (u: Jet): Jet =>
  composeJet(u, _lgamma(u.v), digammaScalar(u.v), polygammaPositive(1, u.v));

/** Logarithm of the standard normal survivor function. */
export const normalLogSfJet = (u: Jet): Jet => {
  const log = normalLogSfStd(u.v);
  const hazard = Math.exp(-0.5 * u.v * u.v - 0.5 * Math.log(2 * Math.PI) - log);
  return composeJet(u, log, -hazard, -hazard * (hazard - u.v));
};

/** `ln(1 + u) / u` and its first two derivatives, with the limits at `u = 0`. */
function log1pRatio(t: number): [number, number, number] {
  if (Math.abs(t) > 0.2) {
    const f0 = Math.log1p(t) / t;
    const r = 1 / (1 + t);
    const f1 = (r - f0) / t;
    return [f0, f1, (-r * r - 2 * f1) / t];
  }
  // sum (-t)^n / (n + 1), and the same sum differentiated.
  let [f0, f1, f2] = [0, 0, 0];
  for (let n = 26; n >= 0; n--) {
    const c = (n % 2 === 0 ? 1 : -1) / (n + 1);
    f0 = f0 * t + c;
    if (n >= 1) f1 = f1 * t + c * n;
    if (n >= 2) f2 = f2 * t + c * n * (n - 1);
  }
  return [f0, f1, f2];
}

/** `ln(1 + u) / u`, with the value 1 at `u = 0`; NaN for `u <= -1`. */
export const log1pRatioJet = (u: Jet): Jet => composeJet(u, ...log1pRatio(u.v));

/** Whether every part of the correction is negligible against the sum. */
function isSmall(term: Jet, sum: Jet): boolean {
  const limit = 1e-17;
  const below = (a: readonly number[], b: readonly number[]): boolean =>
    a.every((x, i) => Math.abs(x) <= limit * (Math.abs(b[i]) + Math.abs(sum.v)));
  return (
    Math.abs(term.v) <= limit * Math.abs(sum.v) && below(term.g, sum.g) && below(term.h, sum.h)
  );
}

/** `ln Q(a, x)`, the logarithm of the regularized upper incomplete gamma function. */
export function logGammaUpperJet(a: Jet, x: Jet): Jet {
  const d = a.g.length;
  const front = addJets(multiplyJets(a, logJet(x)), affineJet(x, -1));
  if (x.v < a.v + 1) {
    // P(a, x) = x^a e^-x / Gamma(a + 1) sum x^n / ((a + 1) ... (a + n))
    let term = constantJet(1, d);
    let sum = term;
    for (let n = 1; n < 1e5; n++) {
      term = multiplyJets(term, multiplyJets(x, reciprocalJet(affineJet(a, 1, n))));
      sum = addJets(sum, term);
      if (isSmall(term, sum)) break;
    }
    const logP = addJets(front, affineJet(lgammaJet(affineJet(a, 1, 1)), -1), logJet(sum));
    return log1mexpJet(affineJet(logP, -1));
  }
  // Q(a, x) = x^a e^-x / Gamma(a) / (x + 1 - a - 1 (1 - a) / (x + 3 - a - ...)), from the bottom up.
  const fraction = (terms: number): Jet => {
    let tail = addJets(x, affineJet(a, -1, 2 * terms + 1));
    for (let n = terms; n >= 1; n--) {
      const numerator = affineJet(a, n, -n * n);
      const partial = multiplyJets(numerator, reciprocalJet(tail));
      tail = addJets(x, affineJet(a, -1, 2 * n - 1), partial);
    }
    return tail;
  };
  let terms = 32;
  let tail = fraction(terms);
  while (terms < 1e5) {
    terms *= 2;
    const next = fraction(terms);
    const change = addJets(next, affineJet(tail, -1));
    tail = next;
    const near = (p: readonly number[], q: readonly number[]): boolean =>
      p.every((v, i) => Math.abs(v) <= 1e-14 * (Math.abs(q[i]) + Math.abs(next.v)));
    if (near([change.v], [next.v]) && near(change.g, next.g) && near(change.h, next.h)) break;
  }
  return addJets(front, affineJet(lgammaJet(a), -1), affineJet(logJet(tail), -1));
}
