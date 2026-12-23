/**
 * Batched Linear Algebra, MATLAB Page Operations & Wolfram Array Algebra (#1703)
 *
 * @packageDocumentation
 */

export {
  registerPageTensorBoxer,
  isTensorBoxLike,
  type TensorBoxLike,
  type PageArrayInput,
  type PageAxisOrder,
  type PageOrderOptions,
  type PageTensorBoxer,
} from './tensor-bridge.js';

export {
  pagetranspose,
  pagectranspose,
  pageinv,
  pagemldivide,
  pagemrdivide,
  pagenorm,
  pageeig,
  pagesvd,
  type PageNormOptions,
  type PageEigOptions,
  type PageEigResult,
  type PageSvdOptions,
  type PageSvdResult,
} from './page-ops.js';

export {
  detBatched,
  invBatched,
  solveBatched,
  choleskyBatched,
  eigBatched,
  svdBatched,
  crossBatched,
  matmulBatched,
  type CrossBatchedOptions,
} from './batched-linalg.js';

export {
  ArrayFilter,
  ArrayRules,
  ArrayDot,
  ArrayResample,
  Arrays,
  ArraySymbol,
  ArrayExpand,
  ArraySimplify,
  ComponentExpand,
  type ArrayFilterPadding,
  type ArrayFilterOptions,
  type ArrayRuleEntry,
  type ArrayRulesResult,
  type ArrayRulesOptions,
  type ArrayResampleMethod,
  type ArrayResampleOptions,
  type ArrayDomainName,
  type ArraySymmetryName,
  type ArrayDomainSpec,
  type ArraySymbolExpr,
  type ArrayZeroExpr,
  type ArrayDeltaExpr,
  type ArrayLiteralExpr,
  type ArrayScaleExpr,
  type ArrayAddExpr,
  type ArrayDotExpr,
  type ArrayTransposeExpr,
  type SymbolicArrayExpr,
} from './array-symbolic.js';

export {
  matvec,
  multiDot,
  pagelsqminnorm,
  pagepinv,
  tensorinv,
  tensorsolve,
  vecdot,
  vecmat,
  type PageToleranceOptions,
} from './array-products.js';
export { matrixTranspose, type StackInput } from './stack-transpose.js';
