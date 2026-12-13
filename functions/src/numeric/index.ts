export type {
  SolveODESolution,
  ODEMatrixSolution,
  ODEOptions,
  ForcingFunction,
  SolveODEFunction,
} from './solveODE.js';

export { clamp, sigmoid } from './numeric-extra.js';

export type { VectorField, NumericJacobianOptions } from './numeric-jacobian.js';

export { newton, secant, halley } from './open-root-finders.js';
export type { NewtonOptions, SecantOptions, HalleyOptions } from './open-root-finders.js';

export { fsolve, root } from './fsolve.js';
export type { FsolveOptions } from './fsolve.js';

export { cg, minres, gmres, bicgstab, incompleteLU, incompleteCholesky } from './krylov.js';
export type {
  LinearOperatorInput,
  Preconditioner,
  KrylovOptions,
  GmresOptions,
  KrylovResult,
} from './krylov.js';

export { eigsh } from './eigsh.js';
export type { EigshOperatorInput, EigshOptions, EigshResult } from './eigsh.js';

export { svds } from './svds.js';
export type { SvdsOptions, SvdsResult } from './svds.js';

export { thomasSolve, solveBanded, toeplitzSolve, ldl } from './structured-solvers.js';
export type { LDLResult } from './structured-solvers.js';

export { funm, cosm, sinm, complexCos, complexSin } from './matrix-functions.js';
export type { ComplexValue, ComplexMatrix, ScalarComplexFunction } from './matrix-functions.js';

export { dlyap, care, dare } from './control-equations.js';

export { minimizeScalar } from './minimize-scalar.js';
export type { MinimizeScalarOptions, MinimizeScalarResult } from './minimize-scalar.js';

export { quad } from './adaptive-quad.js';
export type { QuadOptions, QuadResult } from './adaptive-quad.js';

export { interpn } from './interpn.js';
export type { NDArrayInput } from './interpn.js';

export { bsplineFit, bsplineEval } from './bspline.js';
export type { BSplineFitOptions, BSplineTuple } from './bspline.js';

export { monteCarloIntegrate } from './monte-carlo.js';
export type { Bound, MonteCarloOptions, MonteCarloResult } from './monte-carlo.js';

export { bfgs } from './bfgs.js';
export type { BfgsOptions, BfgsResult } from './bfgs.js';

export { nnls, lsqBounded } from './nnls.js';
export type { NnlsOptions, NnlsResult, LsqBoundedOptions, LsqBoundedResult } from './nnls.js';

export { solveBoxLcp } from './box-lcp.js';
export type { BoxLcpOptions, BoxLcpResult } from './box-lcp.js';

export { rootsLegendre } from './gauss-nodes.js';
export type { RootsLegendreResult } from './gauss-nodes.js';

export { interval, Interval } from './interval.js';

export { differentialEvolution, simulatedAnnealing } from './global-optimizers.js';
export type {
  GlobalOptimizeOptions,
  GlobalOptimizeResult,
  SimulatedAnnealingOptions,
} from './global-optimizers.js';

export { minimizeConstrained } from './constrained.js';
export type { ConstrainedOptions, ConstrainedResult } from './constrained.js';

export {
  rootsHermite,
  rootsLaguerre,
  rootsChebyshevT,
  rootsChebyshevU,
  rootsJacobi,
  gaussHermiteIntegrate,
  gaussLaguerreIntegrate,
} from './gauss-nodes-extra.js';
export type { GaussRule } from './gauss-nodes-extra.js';

export { tanhSinh, clenshawCurtis, dblquad, tplquad } from './quadrature-extra.js';
export type { TanhSinhOptions, Limit1, Limit2 } from './quadrature-extra.js';

export { finiteDifferenceCoefficients, ridders, fixedPoint } from './finite-differences.js';
export type { ScalarSolveOptions, FixedPointOptions } from './finite-differences.js';

// Gap-analysis Wave D — named optimizers + nonlinear least squares.
export { nelderMead, gradientDescent, levenbergMarquardt } from './optimization-extra.js';
export type {
  OptimizeResult,
  LMResult,
  LMOptions,
  NelderMeadOptions,
} from './optimization-extra.js';
