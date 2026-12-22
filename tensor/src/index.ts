export { Tensor } from './Tensor.js';
export type {
  NestedArray,
  EinsumSpec,
  EinsumOptimizeMode,
  EinsumOptions,
  EinsumPathOptions,
  EinsumPathResult,
  EinsumPathStep,
  AxisReductionOptions,
  CumulativeOptions,
  VarianceOptions,
  SearchSortedSide,
  IndexMode,
  IndexModeOptions,
  SortKind,
  SortOptions,
  TensorStorage,
  TensorFromArrayOptions,
  TensorDtype,
} from './Tensor.js';

// Parity TENSOR-1 (#1707): multi-dtype system, limits, promotion, casting, predicates
export {
  bool,
  int8,
  int16,
  int32,
  int64,
  uint8,
  uint16,
  uint32,
  uint64,
  float16,
  float32,
  float64,
  single,
  double,
  complex64,
  complex128,
  intp,
  uintp,
  longdouble,
  clongdouble,
  promoteTypes,
  resultType,
  canCast,
  commonType,
  finfo,
  iinfo,
  eps,
  realmax,
  realmin,
  flintmax,
  intmax,
  intmin,
  cast,
  typecast,
  idivide,
  isinf,
  allfinite,
  anynan,
  isfloat,
  isinteger,
  isreal,
  isscalar,
  shape,
  ndim,
} from './dtype.js';
export type {
  TensorDtypeAlias,
  TensorDtypeInput,
  TensorTypedArray,
  TensorScalarValue,
  TensorScalarInput,
  NestedTensorValue,
  DtypeKind,
  CastingRule,
  DtypeDescriptor,
  DtypeConstructor,
  ComplexDtypeConstructor,
  FloatInfo,
  IntInfo,
  CastOptions,
  IdivideRounding,
  ResultTypeInput,
  NestedBooleanArray,
} from './dtype.js';

// Parity TENSOR-2 (#1708): ndarray methods/functions, einsum string notation & path,
// Wolfram tensor symmetry descriptors and symbolic/concrete tensor algebra
export {
  all,
  any,
  argmax,
  argmin,
  argsort,
  argpartition,
  partition,
  searchsorted,
  nonzero,
  clip,
  conjugate,
  choose,
  compress,
  put,
  ravel,
  repeat,
  swapaxes,
  take,
  einsum,
  einsumPath,
} from './operations/ndarray/public.js';
export {
  Symmetric,
  Antisymmetric,
  Hermitian,
  Antihermitian,
  ZeroSymmetric,
  symmetric,
  antisymmetric,
  hermitian,
  antihermitian,
  zeroSymmetric,
  tensorSymmetry,
  symmetrizedIndependentComponents,
  symmetrizedDependentComponents,
  symmetrizedArrayRules,
  symmetrizedReplacePart,
} from './operations/symmetry/symmetry-spec.js';
export type {
  TensorSymmetryGenerator,
  AtomicTensorSymmetry,
  TensorSymmetrySpec,
  SymmetrizedDependentComponent,
  SymmetrizedArrayRule,
  SymmetrizedReplaceRule,
  TensorSymmetryOptions,
} from './operations/symmetry/symmetry-spec.js';
export {
  leviCivitaTensor,
  hodgeDual,
  arrayReduce,
  arrayDepth,
  inner,
  tensorDimensions,
  tensorRank,
  tensorTranspose,
  tensorContract,
  tensorSymbol,
  tensorAdd,
  tensorScale,
  tensorProduct,
  tensorExpand,
  tensorReduce,
  evaluateTensorExpr,
} from './operations/symmetry/tensor-algebra.js';
export type {
  LeviCivitaOptions,
  ArrayReducer,
  ArrayReduceOptions,
  TensorTransposeOptions,
  TensorSymbolExpr,
  TensorZeroExpr,
  TensorScaleExpr,
  TensorAddExpr,
  TensorProductExpr,
  TensorTransposeExpr,
  TensorContractExpr,
  TensorExpr,
} from './operations/symmetry/tensor-algebra.js';

// ITensor-parity additions (see docs/roadmap/ITENSOR_PARITY.md)
//   Phase 1: named-Index value type + Tensor.contract / replaceIndex / axisOf
//   Phase 2: tensorSvd — truncated tensor SVD layered on the matrix SVD
//   Phase 3: randomTensor — uniform / normal / orthogonal random constructors
export { Index, idx } from './named-index.js';
export type { IndexOpts } from './named-index.js';
export { tensorSvd, tensorSvdWasm } from './operations/svd.js';
export type { TensorSvdOpts, TensorSvdResult } from './operations/svd.js';
export { randomTensor } from './operations/random.js';
export type { RandomTensorOpts } from './operations/random.js';

// Phase 4: optimal pairwise-contraction order over a tensor network.
export { contractNetwork } from './contraction-sequence.js';
export type { ContractNetworkOpts, ContractNetworkResult } from './contraction-sequence.js';

// Slice 3: tensor decomposition wrappers (QR / LU / Cholesky / Eig)
export { tensorQr } from './operations/qr.js';
export type { TensorQrOpts, TensorQrResult } from './operations/qr.js';
export { tensorLU } from './operations/lu.js';
export type { TensorLUOpts, TensorLUResult } from './operations/lu.js';
export { tensorCholesky } from './operations/cholesky.js';
export type { TensorCholeskyOpts, TensorCholeskyResult } from './operations/cholesky.js';
export { tensorEig, tensorEigWasm } from './operations/eig.js';
export type { TensorEigOpts, TensorEigResult } from './operations/eig.js';

// Slice 2.4: tensorPinv + tensorSolve + tensorKron
export { tensorPinv } from './operations/pinv.js';
export type { TensorPinvOpts } from './operations/pinv.js';
export { tensorSolve } from './operations/solve.js';
export type { TensorSolveOpts, TensorSolveResult } from './operations/solve.js';
export { tensorKron } from './operations/kron.js';
export type { TensorKronOpts } from './operations/kron.js';

// Slice 4.7: indexing primitives — slice, gather, stack, concatenate
export { slice } from './operations/slice.js';
export type { SliceRange } from './operations/slice.js';
export { gather } from './operations/gather.js';
export { stack } from './operations/stack.js';
export type { StackOpts } from './operations/stack.js';
export { concatenate } from './operations/concatenate.js';

// Slice 5.1 (4.7b): scatter, pad, roll, flip
export { scatter } from './operations/scatter.js';
export type { ScatterOpts } from './operations/scatter.js';
export { pad } from './operations/pad.js';
export type { PadOptions } from './operations/pad.js';
export { roll } from './operations/roll.js';
export { flip } from './operations/flip.js';

// Parity LINALG-1-p1 (#1703): Tensor-native page-wise, batched & Wolfram Array* operations
export * from './operations/page-ops/index.js';
