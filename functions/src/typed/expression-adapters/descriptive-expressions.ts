/** Expression signatures for native descriptive statistics. Their public JavaScript
 * callables also support use as callbacks, including Array.map's extra arguments.
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import * as inference from '@danielsimonjr/mathts-statistics/internal';
import * as stats from '@danielsimonjr/mathts-statistics/internal';
import * as moments from '@danielsimonjr/mathts-statistics/internal';

/** Expression binding for {@link stats.gmean}. */
export const gmeanExpression = /* @__PURE__ */ mathTyped('gmean', {
  any: stats.gmean,
});

/** Expression binding for {@link stats.hmean}. */
export const hmeanExpression = /* @__PURE__ */ mathTyped('hmean', {
  any: stats.hmean,
});

/** Expression binding for {@link stats.sem}. */
export const semExpression = /* @__PURE__ */ mathTyped('sem', {
  any: stats.sem,
});

/** Expression binding for {@link stats.variation}. */
export const variationExpression = /* @__PURE__ */ mathTyped('variation', {
  any: stats.variation,
});

/** Expression binding for {@link stats.trimmedMean}. */
export const trimmedMeanExpression = /* @__PURE__ */ mathTyped('trimmedMean', {
  'any, number': stats.trimmedMean,
});

/** Expression binding for {@link moments.moment}. */
export const momentExpression = /* @__PURE__ */ mathTyped('moment', {
  'any, number': moments.moment,
  'any, number, boolean': moments.moment,
});

/** Expression binding for {@link moments.skewness}. */
export const skewnessExpression = /* @__PURE__ */ mathTyped('skewness', {
  any: moments.skewness,
  'any, any': moments.skewness,
});

/** Expression binding for {@link moments.kurtosis}. */
export const kurtosisExpression = /* @__PURE__ */ mathTyped('kurtosis', {
  any: moments.kurtosis,
  'any, any': moments.kurtosis,
});

/** Expression binding for {@link stats.ptp}. */
export const ptpExpression = /* @__PURE__ */ mathTyped('ptp', {
  any: stats.ptp,
  'any, any': stats.ptp,
});

/** Expression binding for {@link stats.describe}. */
export const describeExpression = /* @__PURE__ */ mathTyped('describe', {
  any: stats.describe,
  'any, any': stats.describe,
});

/** Expression binding for {@link stats.histogram}. */
export const histogramExpression = /* @__PURE__ */ mathTyped('histogram', {
  any: stats.histogram,
  'any, number': stats.histogram,
  'any, number, any': stats.histogram,
});

/** Compare the variances of two sample vectors. */
export const fTestExpression = /* @__PURE__ */ mathTyped('fTest', { 'any, any': inference.fTest });
/** Test sample normality from its skewness and kurtosis. */
export const jarqueBeraExpression = /* @__PURE__ */ mathTyped('jarqueBera', {
  any: inference.jarqueBera,
});
/** Compare independent groups using their pooled ranks. */
export const kruskalWallisExpression = /* @__PURE__ */ mathTyped('kruskalWallis', {
  '...any': (groups: Parameters<typeof inference.kruskalWallis>) =>
    inference.kruskalWallis(...groups),
});
/** Test paired or one-sample signed ranks. */
export const wilcoxonExpression = /* @__PURE__ */ mathTyped('wilcoxon', {
  any: inference.wilcoxon,
  'any, any': inference.wilcoxon,
});
