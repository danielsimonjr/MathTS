/**
 * Distribution fitting and likelihoods (#1687): the MATLAB fit and likelihood functions, confidence
 * limits of fitted parameters, bootstrap intervals and copula fits.
 */
export {
  betafit,
  binofit,
  evfit,
  exponentialFit,
  gamfit,
  gevfit,
  gpfit,
  lognfit,
  nbinfit,
  normfit,
  poissfit,
  raylfit,
  unifit,
  wblfit,
  type CompleteFitOptions,
  type FitEstimate,
  type FitEstimateOptions,
  type ScalarFitEstimate,
} from '../matlab-fitting/fit-estimates.js';
export {
  betalike,
  evlike,
  explike,
  gamlike,
  gevlike,
  gplike,
  lognlike,
  normlike,
  wbllike,
  type LikelihoodOptions,
  type LikelihoodValue,
} from '../matlab-fitting/negative-log-likelihoods.js';
export { paramci } from '../matlab-fitting/parameter-limits.js';
export { type ParamciType } from '../named-distributions/fitdist.js';
export {
  bootci,
  type BootciOptions,
  type BootciResult,
  type BootciType,
} from '../matlab-fitting/bootstrap-limits.js';
export {
  copulafit,
  type ArchimedeanCopulaFit,
  type CopulafitOptions,
  type GaussianCopulaFit,
  type StudentCopulaFit,
} from '../copulas/copula-fit.js';
