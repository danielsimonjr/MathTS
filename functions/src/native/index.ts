/**
 * Native plain TypeScript mathematical modules over `number[]` / `Float64Array`
 * without `mathTyped` dispatch overhead (#2682).
 *
 * @packageDocumentation
 */

export type {
  SolveODESolution,
  ODEMatrixSolution,
  ODEOptions,
  ForcingFunction,
  SolveODEFunction,
} from './numeric/solveODE.js';

export { clamp, sigmoid } from './numeric/numeric-extra.js';

export type { VectorField, NumericJacobianOptions } from './numeric/numeric-jacobian.js';

export { newton, secant, halley } from './numeric/open-root-finders.js';
export type { NewtonOptions, SecantOptions, HalleyOptions } from './numeric/open-root-finders.js';

export { fsolve, root } from './numeric/fsolve.js';
export type { FsolveOptions } from './numeric/fsolve.js';

export { cg, minres, gmres, bicgstab, incompleteLU, incompleteCholesky } from './numeric/krylov.js';
export type {
  LinearOperatorInput,
  Preconditioner,
  KrylovOptions,
  GmresOptions,
  KrylovResult,
} from './numeric/krylov.js';

export { eigsh } from './numeric/eigsh.js';
export type { EigshOperatorInput, EigshOptions, EigshResult } from './numeric/eigsh.js';

export { svds } from './numeric/svds.js';
export type { SvdsOptions, SvdsResult } from './numeric/svds.js';

export { thomasSolve, solveBanded, toeplitzSolve, ldl } from './numeric/structured-solvers.js';
export type { LDLResult } from './numeric/structured-solvers.js';

export { funm, cosm, sinm, complexCos, complexSin } from './numeric/matrix-functions.js';
export type {
  ComplexValue,
  ComplexMatrix,
  ScalarComplexFunction,
} from './numeric/matrix-functions.js';

export { dlyap, care, dare } from './numeric/control-equations.js';

export { minimizeScalar } from './numeric/minimize-scalar.js';
export type { MinimizeScalarOptions, MinimizeScalarResult } from './numeric/minimize-scalar.js';

export { quad } from './numeric/adaptive-quad.js';
export type { QuadOptions, QuadResult } from './numeric/adaptive-quad.js';

export { interpn } from './numeric/interpn.js';
export type { NDArrayInput } from './numeric/interpn.js';

export { bsplineFit, bsplineEval } from './numeric/bspline.js';
export type { BSplineFitOptions, BSplineTuple } from './numeric/bspline.js';

export { monteCarloIntegrate } from './numeric/monte-carlo.js';
export type { Bound, MonteCarloOptions, MonteCarloResult } from './numeric/monte-carlo.js';

export { bfgs } from './numeric/bfgs.js';
export type { BfgsOptions, BfgsResult } from './numeric/bfgs.js';

export { nnls, lsqBounded } from './numeric/nnls.js';
export type {
  NnlsOptions,
  NnlsResult,
  LsqBoundedOptions,
  LsqBoundedResult,
} from './numeric/nnls.js';

export { solveBoxLcp } from './numeric/box-lcp.js';
export type { BoxLcpOptions, BoxLcpResult } from './numeric/box-lcp.js';

export { rootsLegendre } from './numeric/gauss-nodes.js';
export type { RootsLegendreResult } from './numeric/gauss-nodes.js';

export { interval, Interval } from './numeric/interval.js';

export { differentialEvolution, simulatedAnnealing } from './numeric/global-optimizers.js';
export type {
  GlobalOptimizeOptions,
  GlobalOptimizeResult,
  SimulatedAnnealingOptions,
} from './numeric/global-optimizers.js';

export { minimizeConstrained } from './numeric/constrained.js';
export type { ConstrainedOptions, ConstrainedResult } from './numeric/constrained.js';

export {
  rootsHermite,
  rootsLaguerre,
  rootsChebyshevT,
  rootsChebyshevU,
  rootsJacobi,
  gaussHermiteIntegrate,
  gaussLaguerreIntegrate,
} from './numeric/gauss-nodes-extra.js';
export type { GaussRule } from './numeric/gauss-nodes-extra.js';

export { tanhSinh, clenshawCurtis, dblquad, tplquad } from './numeric/quadrature-extra.js';
export type { TanhSinhOptions, Limit1, Limit2 } from './numeric/quadrature-extra.js';

export { finiteDifferenceCoefficients, ridders, fixedPoint } from './numeric/finite-differences.js';
export type { ScalarSolveOptions, FixedPointOptions } from './numeric/finite-differences.js';
