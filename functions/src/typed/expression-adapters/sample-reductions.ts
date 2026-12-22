/**
 * Sampled-data reductions: `logsumexp`, `softmax` (1D/ND with optional `axis`),
 * `log_softmax` / `logSoftmax` (1D/ND with optional `axis`), `cummax`, `cummin`,
 * `cumprod`, and `cumtrapz`.
 *
 * Re-exported verbatim from `@danielsimonjr/mathts-statistics/internal/analysis`
 * so `@danielsimonjr/mathts-statistics` and `@danielsimonjr/mathts-functions`
 * share identical bindings.
 *
 * @packageDocumentation
 */

export {
  logsumexp,
  softmax,
  log_softmax,
  logSoftmax,
  cummax,
  cummin,
  cumprod,
  cumtrapz,
  type SampleNestedNumberArray,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
