/**
 * Dirichlet beta and lambda functions for real and complex arguments.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAdd,
  cxCosPi,
  cxExp,
  cxGamma,
  cxHurwitzZeta,
  cxLgamma,
  cxMul,
  cxPow,
  cxScale,
  cxSub,
  cxZeta,
  type Cx,
} from '@danielsimonjr/mathts-core/special';

/** Number of terms of the alternating-series acceleration; the error factor is `(3 + sqrt 8)^-N`. */
const TERMS = 40;

/** Weights `d_k / d_N` of the Cohen-Rodriguez Villegas-Zagier acceleration, with their signs. */
const WEIGHTS = /* @__PURE__ */ (() => {
  let d = Math.pow(3 + Math.sqrt(8), TERMS);
  d = (d + 1 / d) / 2;
  let b = -1;
  let c = -d;
  const out: number[] = [];
  for (let k = 0; k < TERMS; k++) {
    c = b - c;
    out.push(c / d);
    b = ((k + TERMS) * (k - TERMS) * b) / ((k + 0.5) * (k + 1));
  }
  return out;
})();

/** `sum (-1)^k / (2k + 1)^s` by accelerated summation, for `Re(s) >= 0.5`. */
function betaSeries(s: Cx): Cx {
  let sum: Cx = { re: 0, im: 0 };
  for (let k = 0; k < TERMS; k++) {
    sum = cxAdd(sum, cxScale(cxExp(cxScale(s, -Math.log(2 * k + 1))), WEIGHTS[k]));
  }
  return sum;
}

/** `beta(1 - t)` factor `(pi / 2)^-t cos(pi s / 2) Gamma(t)` with `s = 1 - t` (DLMF 25.15.5-6). */
function betaReflection(s: Cx, t: Cx): Cx {
  if (Math.abs(s.im) <= 40) {
    const factor = cxMul(cxCosPi(cxScale(s, 0.5)), cxGamma(t));
    return cxMul(cxPow({ re: Math.PI / 2, im: 0 }, { re: -t.re, im: -t.im }), factor);
  }
  // The cosine overflows while the gamma factor underflows, so their logarithms are added:
  // cos w = exp(-i sigma w) (1 + exp(2 i sigma w)) / 2 with sigma = sign(Im w).
  const sigma = Math.sign(s.im);
  const w: Cx = cxScale(s, Math.PI / 2);
  const logGamma = cxLgamma(t);
  const logPi = Math.log(Math.PI / 2);
  const log: Cx = {
    re: logGamma.re - t.re * logPi + sigma * w.im - Math.LN2,
    im: logGamma.im - t.im * logPi - sigma * w.re,
  };
  return cxExp(log);
}

function betaComplex(s: Cx): Cx {
  if (Number.isNaN(s.re) || Number.isNaN(s.im)) return { re: NaN, im: NaN };
  if (s.re === Infinity) return { re: 1, im: 0 };
  if (!Number.isFinite(s.re) || !Number.isFinite(s.im)) return { re: NaN, im: NaN };
  if (s.re < 0.5) {
    const t: Cx = { re: 1 - s.re, im: -s.im };
    return cxMul(betaReflection(s, t), betaComplex(t));
  }
  // The acceleration loses |Im s| pi / 2 e-folds, so a large |Im s| uses the Hurwitz form.
  if (Math.abs(s.im) <= 20) return betaSeries(s);
  return cxMul(
    cxExp(cxScale(s, -2 * Math.LN2)),
    cxSub(cxHurwitzZeta(s, { re: 0.25, im: 0 }), cxHurwitzZeta(s, { re: 0.75, im: 0 }))
  );
}

/** `exp(z) - 1` without cancellation near `z = 0`. */
function expm1Complex(z: Cx): Cx {
  const half = Math.sin(z.im / 2);
  return {
    re: Math.expm1(z.re) * Math.cos(z.im) - 2 * half * half,
    im: Math.exp(z.re) * Math.sin(z.im),
  };
}

function lambdaComplex(s: Cx): Cx {
  if (Number.isNaN(s.re) || Number.isNaN(s.im)) return { re: NaN, im: NaN };
  if (s.re === Infinity) return { re: 1, im: 0 };
  if (!Number.isFinite(s.re) || !Number.isFinite(s.im)) return { re: NaN, im: NaN };
  if (s.re === 1 && s.im === 0) return { re: Infinity, im: 0 };
  const factor = cxScale(expm1Complex(cxScale(s, -Math.LN2)), -1);
  return cxMul(factor, cxZeta(s));
}

function dispatchArgument(name: string, s: number | Complex, f: (s: Cx) => Cx): number | Complex {
  if (typeof s === 'number') return f({ re: s, im: 0 }).re + 0; // + 0 turns -0 into 0
  if (isComplex(s)) {
    const value = f({ re: s.re, im: s.im });
    return new Complex(value.re, value.im);
  }
  throw new TypeError(`${name}: s must be a number or Complex, got ${typeof s}`);
}

/**
 * Dirichlet beta function `beta(s) = sum_{k>=0} (-1)^k / (2k + 1)^s` (Mathematica
 * `DirichletBeta`), continued to the whole complex plane (it is entire).
 *
 * `beta(1) = pi/4`, and `beta(2)` is Catalan's constant.
 *
 * @param s - Real or complex argument
 * @returns A `number` for a real `s`, a `Complex` for a complex one
 *
 * @example
 * DirichletBeta(2) // 0.915965594177219
 */
export function DirichletBeta(s: number): number;
export function DirichletBeta(s: Complex): Complex;
export function DirichletBeta(s: number | Complex): number | Complex;
export function DirichletBeta(s: number | Complex): number | Complex {
  return dispatchArgument('DirichletBeta', s, betaComplex);
}

/**
 * Dirichlet lambda function `lambda(s) = sum_{k>=0} 1 / (2k + 1)^s = (1 - 2^-s) zeta(s)`
 * (Mathematica `DirichletLambda`), continued to the complex plane except the pole at `s = 1`.
 *
 * @param s - Real or complex argument
 * @returns A `number` for a real `s` (Infinity at `s = 1`), a `Complex` for a complex one
 *
 * @example
 * DirichletLambda(2) // pi^2 / 8 = 1.2337005501361697
 */
export function DirichletLambda(s: number): number;
export function DirichletLambda(s: Complex): Complex;
export function DirichletLambda(s: number | Complex): number | Complex;
export function DirichletLambda(s: number | Complex): number | Complex {
  return dispatchArgument('DirichletLambda', s, lambdaComplex);
}
