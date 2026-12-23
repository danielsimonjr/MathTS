/**
 * Indexing helpers, element replacement, binning and table lookup in the conventions of NumPy,
 * MATLAB, the Wolfram Language and Mathcad (`#1612`). `where`, `nonzero`, `select` and `choose`
 * live in `../array-ops`, `accumarray`, `discretize` and `histogram` in the statistics package.
 *
 * @packageDocumentation
 */

export {
  unravelIndex,
  ravelMultiIndex,
  sub2ind,
  ind2sub,
  ix,
  diagIndices,
  diagIndicesFrom,
  trilIndices,
  trilIndicesFrom,
  triuIndices,
  triuIndicesFrom,
  maskIndices,
  type IndexingMode,
  type IndexOrder,
  type RavelMultiIndexOptions,
  type UnravelIndexOptions,
} from './index-arithmetic.js';
export {
  argwhere,
  flatnonzero,
  take,
  takeAlongAxis,
  putAlongAxis,
  put,
  arrayPlace,
  putmask,
  compress,
  arrayExtract,
  fillDiagonal,
  applyAlongAxis,
  applyOverAxes,
  arrayPiecewise,
  type ArrayPiecewiseBranch,
  type TakeOptions,
} from './selection.js';
export {
  bincount,
  digitize,
  histogramBinEdges,
  histogram2d,
  histogramdd,
  BinLists,
  type AxisBins,
  type BincountOptions,
  type BinEstimator,
  type BinnedLists,
  type BinSpecification,
  type Histogram2dResult,
  type HistogramNdOptions,
  type HistogramNdResult,
} from './binning.js';
export {
  lookup,
  vlookup,
  hlookup,
  match,
  type LookupKey,
  type LookupModifier,
  type LookupOptions,
} from './table-lookup.js';
