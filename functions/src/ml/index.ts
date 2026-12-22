/**
 * Regression, classification, clustering and density estimation.
 *
 * @packageDocumentation
 */

export { ols } from './ols.js';
export type { OlsOptions, OlsResult } from './ols.js';

export { ridge, lasso, elasticNet, lassoglm } from './regularized-regression.js';
export type {
  RidgeOptions,
  CoordinateDescentOptions,
  LassoPathOptions,
  LassoFitInfo,
  LassoPathResult,
  LassoGlmOptions,
  LassoGlmFitInfo,
  LassoGlmResult,
  RegularizedRegressionResult,
} from './regularized-regression.js';

export { logisticRegression } from './logistic-regression.js';
export type { LogisticRegressionOptions, LogisticRegressionResult } from './logistic-regression.js';

export { dbscan, knnClassify, knnRegress } from './dbscan-knn.js';

export { gaussianKDE } from './kde.js';
export type { GaussianKDEOptions, GaussianKDEResult } from './kde.js';

export { glm, glmfit } from './glm.js';
export type {
  GlmFamily,
  CanonicalGlmFamily,
  GlmLink,
  GlmLinkFns,
  GlmOptions,
  GlmResult,
  GlmFitOptions,
  GlmFitStats,
  GlmFitResult,
} from './glm.js';

export { kmeans, spectralClustering } from './clustering-extra.js';
export type {
  KMeansDistance,
  KMeansInit,
  KMeansOptions,
  KMeansResult,
} from './clustering-extra.js';

export * from './regression-models.js';
