import { mathTyped } from '@danielsimonjr/mathts-core';
import { cov, corrcoef } from '@danielsimonjr/mathts-statistics/internal/analysis';

/** Evaluate scalar and matrix covariance with optional normalization and layout. */
export const covarianceExpression = /* @__PURE__ */ mathTyped('cov', {
  any: cov,
  'any, any': cov,
  'any, any, number': cov,
  'any, any, number, any': cov,
});

/** Evaluate the correlation matrix for either observation layout. */
export const correlationMatrixExpression = /* @__PURE__ */ mathTyped('corrcoef', {
  any: corrcoef,
  'any, any': corrcoef,
});
