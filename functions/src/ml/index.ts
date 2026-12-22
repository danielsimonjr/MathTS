/**
 * Regression, classification, clustering and density estimation.
 *
 * @packageDocumentation
 */

export { ols } from './ols.js';
export type { OlsOptions, OlsResult } from './ols.js';

export { ridge, lasso, elasticNet } from './regularized-regression.js';
export type {
  RidgeOptions,
  CoordinateDescentOptions,
  RegularizedRegressionResult,
} from './regularized-regression.js';

export { logisticRegression } from './logistic-regression.js';
export type { LogisticRegressionOptions, LogisticRegressionResult } from './logistic-regression.js';

export { dbscan, knnClassify, knnRegress } from './dbscan-knn.js';

export { gaussianKDE } from './kde.js';
export type { GaussianKDEOptions, GaussianKDEResult } from './kde.js';

export { glm } from './glm.js';
export type { GlmFamily, GlmLink, GlmOptions, GlmResult } from './glm.js';

export { kmeans, spectralClustering } from './clustering-extra.js';

export type {
  KMeansDistance,
  KMeansInit,
  KMeansOptions,
  KMeansResult,
} from './clustering-extra.js';
