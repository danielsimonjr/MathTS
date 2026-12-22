/**
 * Typed Special Functions
 *
 * Special mathematical functions using typed-function for runtime dispatch.
 * Includes the error functions, beta/gamma functions, Bessel functions,
 * elliptic integrals, orthogonal polynomials and integral functions.
 *
 * Each single-argument function has a `Float64Array` overload that evaluates
 * the function across a whole array. Multi-argument functions take a `Float64Array`
 * for their varying argument with the remaining parameters fixed. Every Float64Array
 * overload is synchronous and returns a new Float64Array. The WASM bridge call stays
 * first where it exists. For worker threads, use `parallelMap` or
 * `computePool.applyKernel` from `@danielsimonjr/mathts-parallel`.
 *
 * @packageDocumentation
 */

import { registerWorkerKernels } from './fast-paths/worker-kernels.js';
import errorKernels, {
  erfcScalar,
  wofz,
  erfc,
  erfi,
  lgamma,
  loggamma,
  beta,
  gammainc,
  gammaincp,
  gammaUpper,
  igamma,
  betainc,
  betaincc,
  digamma,
} from './special/error-beta-gamma.js';
import besselKernels, {
  besselJ0,
  besselJ1,
  besselY0,
  besselY1,
  besselJ,
  besselJe,
  besselY,
  besselYe,
  besselI,
  besselIe,
  besselK,
  besselKe,
} from './special/bessel.js';
import ellipticKernels, { ellipticK, ellipticE } from './special/elliptic.js';
import orthogonalKernels, {
  chebyshevT,
  chebyshevU,
  hermiteH,
  laguerreL,
  legendreP,
  bernstein,
  bernsteinMatrix,
  legendre,
  assocLegendreP,
  type LegendreNorm,
  type AssocLegendrePOptions,
} from './special/orthogonal-polynomials.js';
import lambertKernels, {
  lambertW,
  cosIntegral,
  sinIntegral,
  logIntegral,
  expIntegralEi,
  fresnelC,
  fresnelS,
  airyAi,
  airyAiPrime,
  airyBi,
  airyBiPrime,
  airy,
  airye,
} from './special/lambert-integrals-airy.js';
import {
  carlsonRC,
  carlsonRF,
  carlsonRD,
  carlsonRJ,
  ellipticF,
  ellipticEIncomplete,
  ellipticPi,
} from './special/carlson.js';

export {
  erfcScalar,
  wofz,
  erfc,
  erfi,
  lgamma,
  loggamma,
  beta,
  gammainc,
  gammaincp,
  gammaUpper,
  igamma,
  betainc,
  betaincc,
  digamma,
  besselJ0,
  besselJ1,
  besselY0,
  besselY1,
  besselJ,
  besselJe,
  besselY,
  besselYe,
  besselI,
  besselIe,
  besselK,
  besselKe,
  ellipticK,
  ellipticE,
  chebyshevT,
  chebyshevU,
  hermiteH,
  laguerreL,
  legendreP,
  bernstein,
  bernsteinMatrix,
  legendre,
  assocLegendreP,
  lambertW,
  cosIntegral,
  sinIntegral,
  logIntegral,
  expIntegralEi,
  fresnelC,
  fresnelS,
  airyAi,
  airyAiPrime,
  airyBi,
  airyBiPrime,
  airy,
  airye,
  carlsonRC,
  carlsonRF,
  carlsonRD,
  carlsonRJ,
  ellipticF,
  ellipticEIncomplete,
  ellipticPi,
};
export type { LegendreNorm, AssocLegendrePOptions };

// Worker kernel sources for `workerKernel` (see fast-paths/worker-kernels.ts). Each source holds the
// scalar that the synchronous function runs. The worker result is equal bit for bit.
registerWorkerKernels({
  ...errorKernels,
  ...besselKernels,
  ...ellipticKernels,
  ...orthogonalKernels,
  ...lambertKernels,
});

/**
 * All typed special functions.
 */
export const typedSpecial = {
  wofz,
  erfc,
  lgamma,
  loggamma,
  beta,
  gammainc,
  gammaUpper,
  igamma,
  digamma,
  besselJ0,
  besselJ1,
  besselY0,
  besselY1,
  besselJ,
  besselJe,
  besselY,
  besselYe,
  besselI,
  besselIe,
  besselK,
  besselKe,
  betainc,
  betaincc,
  gammaincp,
  ellipticK,
  ellipticE,
  chebyshevT,
  chebyshevU,
  hermiteH,
  laguerreL,
  legendreP,
  bernstein,
  bernsteinMatrix,
  legendre,
  assocLegendreP,
  lambertW,
  erfi,
  cosIntegral,
  sinIntegral,
  logIntegral,
  expIntegralEi,
  fresnelC,
  fresnelS,
  airyAi,
  airyAiPrime,
  airyBi,
  airyBiPrime,
  airy,
  airye,
  carlsonRC,
  carlsonRF,
  carlsonRD,
  carlsonRJ,
  ellipticF,
  ellipticEIncomplete,
  ellipticPi,
};
