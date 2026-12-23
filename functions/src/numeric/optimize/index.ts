/**
 * Barrel exports for the `numeric/optimize` front end (issue #1636):
 * minimize dispatch, unconstrained/constrained solvers, least squares,
 * curve fitting, scalar & vector root finding, Hessian updates, line search,
 * isotonic regression, elliptic PDE solvers, and Bayesian optimization.
 *
 * @packageDocumentation
 */

export type { BoundPair, BoxBoundsInput } from './validation.js';

export { OptimizeResult, RootResults } from './results.js';
export type {
  InverseHessianOperatorLike,
  LagrangeMultipliers,
  OptimizeResultInit,
  RootResultsInit,
  SciPyConstraint,
} from './results.js';

export { Bounds, LinearConstraint, NonlinearConstraint } from './constraint-objects.js';
export type { ConstraintInput, NonlinearConstraintOptions } from './constraint-objects.js';

export { rosen, rosenDer, rosenHess, rosenHessProd } from './rosen.js';

export { bracket, lineSearch, checkGrad, checkGradients } from './line-search.js';
export type {
  BracketOptions,
  BracketResult,
  LineSearchOptions,
  LineSearchResult,
  CheckGradOptions,
  CheckGradientsOptions,
  CheckGradientsResult,
} from './line-search.js';

export { HessianUpdateStrategy, BFGS, SR1, LbfgsInvHessProduct } from './hessian-updates.js';
export type {
  HessianApproxType,
  BfgsStrategyOptions,
  Sr1StrategyOptions,
} from './hessian-updates.js';

export {
  bisect,
  brenth,
  toms748,
  fzero,
  rootScalar,
  golden,
  fminbnd,
  bracketMinimum,
  bracketRoot,
  findMinimum,
  findRootElementwise,
  laguerreRoots,
  LaGuerre,
} from './scalar-roots.js';
export type {
  BracketRootFinderOptions,
  Toms748Options,
  RootScalarMethod,
  RootScalarOptions,
  FzeroOptions,
  FzeroResult,
  GoldenOptions,
  FminbndOptions,
  BracketMinimumOptions,
  BracketMinimumResult,
  BracketRootOptions,
  BracketRootResult,
  ElementwiseSolveOptions,
  ElementwiseSolveResult,
  LaguerreRootsOptions,
} from './scalar-roots.js';

export { fminPowell, fminCg, fminNcg, fminLbfgsB, fminTnc, fminunc } from './unconstrained.js';
export type {
  UnconstrainedOptions,
  FminPowellOptions,
  FminCgOptions,
  FminNcgOptions,
  FminLbfgsBOptions,
  FminTncOptions,
  TrustRegionOptions,
  FminuncOptions,
} from './unconstrained.js';

export { fminSlsqp, fminCobyla, fmincon, fseminf } from './constrained-solvers.js';
export type {
  FminSlsqpOptions,
  FminCobylaOptions,
  TrustConstrOptions,
  FminconOptions,
  SemiInfiniteConstraint,
  FseminfOptions,
} from './constrained-solvers.js';

export { minimizeResult, fminsearch } from './minimize-dispatch.js';
export type {
  MinimizeMethod,
  MinimizeDispatchOptions,
  FminsearchOptions,
} from './minimize-dispatch.js';

export {
  leastSquaresNonlinear,
  lsqnonlin,
  curveFit,
  lsqcurvefit,
  lsqLinear,
  lsqlin,
  minerr,
  unifiedFind as find,
} from './least-squares.js';
export type {
  RobustLoss,
  NonlinearLsqMethod,
  LeastSquaresNonlinearOptions,
  MatlabLsqResult,
  LsqnonlinOptions,
  CurveFitOptions,
  CurveFitResult,
  DenseOrSparseMatrix,
  LsqLinearOptions,
  LsqlinOptions,
  LsqlinResult,
  SolveBlockOptions,
  MinerrResult,
} from './least-squares.js';

export {
  InverseJacobian,
  BroydenFirst,
  KrylovJacobian,
  broyden1,
  broyden2,
  anderson,
  diagbroyden,
  linearmixing,
  excitingmixing,
  newtonKrylov,
  rootResult,
} from './nonlinear-systems.js';
export type {
  JacobianApproximation,
  BroydenFirstOptions,
  KrylovJacobianOptions,
  NonlinSolverOptions,
  AndersonOptions,
  ExcitingMixingOptions,
  NewtonKrylovOptions,
  RootSystemMethod,
  RootSystemOptions,
} from './nonlinear-systems.js';

export { isotonicRegression } from './isotonic.js';
export type { IsotonicRegressionOptions, IsotonicRegressionResult } from './isotonic.js';

export { relax, multigrid } from './poisson-pde.js';
export type { RelaxOptions } from './poisson-pde.js';

export {
  BayesianMinimizationObject,
  BayesianMaximizationObject,
  bayesianMinimization,
  bayesianMaximization,
  BayesianMinimization,
  BayesianMaximization,
  guidedFilter,
  GuidedFilter,
  spherePoints,
  SpherePoints,
} from './bayesian-and-extra.js';
export type {
  BayesianOptOptions,
  GpPrediction,
  GuidedFilterOptions,
} from './bayesian-and-extra.js';

export { getSolveBlockTolerances, setSolveBlockTolerances } from './solve-block-tolerances.js';
export type { SolveBlockTolerances } from './solve-block-tolerances.js';
