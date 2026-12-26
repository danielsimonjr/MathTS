import { mathTyped } from '@danielsimonjr/mathts-core';
import { glm } from '../../ml/glm.js';
import { mvnSample } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { dirichletSample, wishartSample } from '@danielsimonjr/mathts-statistics/internal/analysis';

/** Multivariate normal draws with optional seed. */
export const normalSampleExpression = /* @__PURE__ */ mathTyped('mvnSample', {
  'any, any, number': mvnSample,
  'any, any, number, any': mvnSample,
});

/** Dirichlet draws with optional count and seed. */
export const dirichletSampleExpression = /* @__PURE__ */ mathTyped('dirichletSample', {
  any: dirichletSample,
  'any, number': dirichletSample,
  'any, number, any': dirichletSample,
});

/** Wishart draws with optional count and seed. */
export const wishartSampleExpression = /* @__PURE__ */ mathTyped('wishartSample', {
  'number, any': wishartSample,
  'number, any, number': wishartSample,
  'number, any, number, any': wishartSample,
});

/** Fit a generalized linear model from the supplied observations and family. */
export const glmExpression = /* @__PURE__ */ mathTyped('glm', {
  'any, any, any': glm,
});
