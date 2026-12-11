/**
 * Composite barrel of `@danielsimonjr/mathts-functions` (#2682).
 *
 * Plain modules built on factory-made functions (`inv`, `eigs`, `qr`,
 * `quantileSeq`, `median`, `fft`/`ifft`/`complex`): descriptive statistics,
 * structured-matrix constructors, linalg extras, named optimizers, clustering,
 * filter design and numpy.fft-style helpers. They import `factories/`, so they
 * cannot live in `native/` (rule 5 of `functions/ARCHITECTURE.md`); this layer
 * sits above `typed/`, `native/` and `factories/`. `src/index.ts` re-exports it
 * with `export *`.
 *
 * @packageDocumentation
 */

// Gap-analysis Wave A — descriptive-statistics composites (reuse mean/std/quantileSeq).
export {
  gmean,
  hmean,
  moment,
  skewness,
  kurtosis,
  iqr,
  sem,
  zscore,
  cov,
  corrcoef,
  rankdata,
  spearman,
  kendallTau,
  linregress,
  pearsonr,
  spearmanr,
  kendalltau,
  kendallTauTest,
  ptp,
  variation,
  trimmedMean,
  describe,
  histogram,
} from './descriptive-stats.js';
export { nanmedian } from './nan-reductions.js';
export type {
  LinRegressResult,
  CorrelationTestResult,
  KendallTauTestResult,
  DescribeResult,
  HistogramResult,
} from './descriptive-stats.js';

// Gap-analysis Wave C — structured-matrix constructors + logdet + graph Laplacian
// (bridges C2, C5, C6).
export {
  tril,
  triu,
  vander,
  toeplitz,
  circulant,
  companion,
  logdet,
  laplacianMatrix,
  generalizedEig,
  qz,
} from './linalg-extra.js';

// orth: orthonormal column-space basis, built on matrix's svd U.
export { orth } from './linalg-svd-extra.js';
export type { OrthOptions } from './linalg-svd-extra.js';

// Gap-analysis Wave D — named optimizers + nonlinear least squares.
export { nelderMead, gradientDescent, levenbergMarquardt } from './optimization-extra.js';
export type {
  OptimizeResult,
  LMResult,
  LMOptions,
  NelderMeadOptions,
} from './optimization-extra.js';

// Gap-analysis Wave D — clustering (kmeans + spectral, reuse laplacianMatrix + eigs).
export { kmeans, spectralClustering } from './clustering-extra.js';
export type { KMeansResult } from './clustering-extra.js';

// Gap-analysis Wave D — digital filter design + application (vs scipy.signal).
export { firwin, butter, lfilter, lfilterZi, filtfilt } from './signal-filter-extra.js';

// Phase 6 Task 1 — numpy.fft-style helpers (rfft/irfft, fftshift/ifftshift, fftfreq/rfftfreq, fftn).
export { rfft, irfft, fftshift, ifftshift, fftfreq, rfftfreq, fftn } from './fft-helpers.js';

// Gap-analysis 2026-11-04 Batch E1 — signal processing (sinc re-export; other signal modules live in ./native/index.js).
export { sinc } from './signal-filter-extra.js';

// Gap-analysis 2026-11-04 Batch E2 — special matrices, linalg extras, geometry predicates/curves.
export {
  hilbertMatrix,
  invHilbertMatrix,
  hadamardMatrix,
  pascalMatrix,
  dftMatrix,
  hankelMatrix,
  blockDiag,
  khatriRao,
  fiedlerMatrix,
  leslieMatrix,
  helmertMatrix,
} from './linalg-special-matrices.js';
export {
  subspaceAngles,
  signm,
  fractionalMatrixPower,
  choleskyUpdate,
  choleskyDowndate,
} from './linalg-extra2.js';
