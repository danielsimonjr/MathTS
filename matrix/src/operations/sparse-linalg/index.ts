/**
 * Sparse Linear Algebra, Constructors, Ordering, Operators & Solvers
 *
 * Barrel exporting all sparse constructors, structural ordering/analysis,
 * direct sparse solvers, matrix-free operators, iterative Krylov solvers,
 * norm estimation, matrix-exponential actions, and sparse eigensolvers.
 *
 * @packageDocumentation
 */

export {
  diags,
  spdiags,
  spones,
  spalloc,
  sprand,
  sprandn,
  sprandsym,
  nonzeros,
  spfun,
  sparseEye,
  sparseBlockDiag,
  sparseKron,
  sparseKronsum,
  sparseHstack,
  sparseVstack,
  sparseBmat,
  sparseFind,
  nnz,
  density,
} from './sparse-construct.js';
export type {
  SparseFindResult,
  SparseRngSeed,
  SprandsymOptions,
  SparseBlockEntry,
} from './sparse-construct.js';

export {
  symrcm,
  symamd,
  colamd,
  colperm,
  dissect,
  etree,
  symbfact,
  sprank,
  dmperm,
  spbandwidth,
  isSptriangular,
  equilibrate,
  spaugment,
  unmesh,
  sparseConnectedComponents,
} from './sparse-ordering.js';
export type {
  EtreeMode,
  SymbfactResult,
  DmpermResult,
  SpbandwidthResult,
  IsSptriangularResult,
  EquilibrateResult,
  UnmeshResult,
  ConnectedComponentsOptions,
  ConnectedComponentsResult,
} from './sparse-ordering.js';

export {
  SuperLU,
  splu,
  spilu,
  spsolve,
  spsolveTriangular,
  factorized,
  spnorm,
  sparseInv,
  sparseMatrixPower,
  sparseExpm,
} from './sparse-direct.js';
export type {
  PermcSpec,
  SparseSolveTrans,
  SpluOptions,
  SpiluOptions,
  SpsolveTriangularOptions,
  SparseNormOrd,
  SparseRhs,
} from './sparse-direct.js';

export {
  LinearOperator,
  isLinearOperator,
  aslinearoperator,
  LaplacianNd,
} from './linear-operator.js';
export type {
  LinearOperatorConfig,
  LinearOperatorLike,
  LaplacianBoundaryCondition,
  LaplacianNdOptions,
} from './linear-operator.js';

export {
  bicg,
  bicgstabl,
  cgs,
  qmr,
  tfqmr,
  symmlq,
  lgmres,
  gcrotmk,
  pcg,
  lsqr,
  lsmr,
} from './krylov-solvers.js';
export type {
  SparseOperatorInput,
  SparsePreconditioner,
  SparseKrylovOptions,
  SparseKrylovResult,
  BicgstablOptions,
  QmrOptions,
  LgmresOptions,
  GcrotmkOptions,
  PcgOptions,
  LsqrOptions,
  LsqrResult,
  LsmrOptions,
  LsmrResult,
} from './krylov-solvers.js';

export {
  onenormest,
  expmMultiply,
  funmMultiplyKrylov,
  lobpcg,
  eigsSparse,
} from './matrix-action-and-eigen.js';
export type {
  OneNormEstOptions,
  OneNormEstResult,
  ExpmMultiplyOptions,
  FunmMultiplyKrylovOptions,
  LobpcgOptions,
  LobpcgResult,
  EigsSparseWhich,
  SparseComplexValue,
  EigsSparseOptions,
  EigsSparseResult,
} from './matrix-action-and-eigen.js';

export {
  parseMatrixMarketHeader,
  readMatrixMarket,
  readMatrixMarketStream,
  writeMatrixMarket,
  writeMatrixMarketStream,
} from './matrix-market.js';
export type {
  MatrixMarketFormat,
  MatrixMarketField,
  MatrixMarketSymmetry,
  MatrixMarketHeader,
  ComplexMatrixMarketData,
  MatrixMarketReadOptions,
  MatrixMarketReadResult,
  MatrixMarketWriteOptions,
} from './matrix-market.js';
