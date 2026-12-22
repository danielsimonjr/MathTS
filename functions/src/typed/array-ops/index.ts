/**
 * Elementwise selection, predicates, tolerance comparisons, extrema, rounding options,
 * left division, and string/variable helpers matching NumPy 2.5.5, MATLAB R2026b,
 * PTC Mathcad Prime 12.0.1, and Wolfram Language conventions (`#1608` / `FN-ARR-2`).
 *
 * Sibling-PR deduplication notes:
 * - Row 47 (`signbit`) is owned by sibling PR #2933 (`#1605` in `arithmetic` → `functions`)
 *   and is intentionally omitted here to prevent symbol collision.
 * - Row 12 (`\`) is exported as `leftDivide` (alongside `dotLeftDivide` for `.\`) to avoid
 *   colliding with `mldivide` in sibling `#1636`.
 * - Existing mathjs-compatible `round`, `clamp`, `deepEqual`, `isMatrix`, `isComplex`,
 *   `concat`, `variables`, and `scalarSymbols` remain untouched.
 *
 * @packageDocumentation
 */

export {
  all,
  any,
  nonzero,
  where,
  select,
  choose,
  find,
  findSubscripts,
  type ArrayReductionOptions,
  type ArrayChooseMode,
  type ArrayChooseOptions,
  type ArrayFindDirection,
  type ArrayFindOrder,
  type ArrayFindOptions,
  type ArrayFindSubscriptsResult,
} from './reductions-selection.js';

export {
  clip,
  maximum,
  minimum,
  fmax,
  fmin,
  roundOptions,
  roundSignificant,
  nanToNum,
  dotLeftDivide,
  leftDivide,
  type ArrayRoundType,
  type ArrayRoundTieBreaker,
  type ArrayRoundOptions,
  type ArrayNanToNumOptions,
} from './extrema-rounding.js';

export {
  isclose,
  allclose,
  isapprox,
  arrayEqual,
  arrayEquiv,
  isequaln,
  greater,
  greaterEqual,
  less,
  lessEqual,
  shortCircuitOr,
  type ArrayCloseOptions,
  type ArrayApproxLevel,
  type ArrayApproxOptions,
  type OrderedNumericScalar,
  type ShortCircuitOperand,
} from './comparisons.js';

export {
  length,
  ndims,
  isempty,
  isscalar,
  isvector,
  isrow,
  iscolumn,
  ismatrix,
  ismatrix as isMatlabMatrix,
  isinf,
  isposinf,
  isneginf,
  iscomplex,
  iscomplexobj,
  isreal,
  isrealobj,
  allunique,
  numunique,
  swapbytes,
  type SwapBytesDType,
  type UniqueMode,
} from './predicates-shape.js';

export {
  strConcat,
  num2str,
  str2num,
  strlen,
  substr,
  search,
  search as strSearch,
  str2vec,
  vec2str,
  getVariables,
  hasVariables,
  type Num2StrInput,
  type VariableInspectableNode,
  type VariableQueryInput,
} from './strings-expressions.js';

export type { AnyNumericTypedArray, ArrayOpsScalar, ArrayOpsInput } from './helpers.js';
