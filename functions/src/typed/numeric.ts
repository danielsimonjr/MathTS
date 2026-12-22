/**
 * Typed Numerical Methods Functions
 *
 * Root finding, optimization, integration, interpolation, curve fitting,
 * ODE solvers, and linear algebra utilities. All implementations are
 * pure TypeScript.
 *
 * Most numerical kernels use plain exports. Matrix-aware callback optimizers
 * dispatch on the objective and coordinate input to preserve result storage.
 *
 * @packageDocumentation
 */

// Evaluate dependencies in the original order before the solver exports and typed registrations.
import '@danielsimonjr/mathts-core';
import '@danielsimonjr/mathts-core/internal';
import '../matrix-functions/acceleration/native-matrix-rows.js';
import '@danielsimonjr/mathts-matrix';
import '@danielsimonjr/mathts-matrix/internal';
import '@danielsimonjr/mathts-arithmetic/internal';
import '../shared/vector-transform.js';
import '../numeric/optimizers/inputs.js';
import '../numeric/root-finding/numeric-jacobian.js';
import '../numeric/ode/solveODE.js';
import '../numeric/ode/rms-norm.js';
import '../numeric/ode/step-limit.js';
import '../numeric/quadrature/adaptive-quad.js';
import '../numeric/optimizers/local-optimizers.js';
import '../numeric/matrix-numerics/solve-pivoted.js';

export {
  rationalNullspace,
  type RationalNullspaceOptions,
  type RationalNullspaceResult,
} from '../numeric/matrix-numerics/rational-nullspace.js';

// General 1-D parabolic PDE via method-of-lines onto the BDF stiff solver (new
// public entry, distinct from the legacy explicit-Euler heat-only `solvePDE`).
export {
  solveParabolicPDE,
  type NumericSolveParabolicPDEOptions,
  type SolveParabolicPDEOptions,
  type ParabolicPDESolution,
  type UnitParabolicPDESolution,
  type ParabolicBC,
  type SpaceCoefficient,
  type BoundaryDatum,
  type ParabolicSource,
  type ParabolicInitial,
} from '../numeric/ode/solveParabolicPDE.js';

// Semi-explicit index-1 DAE solver (BDF + coupled Newton on the algebraic constraint).
export {
  solveDAE,
  type SolveDAEOptions,
  type DAESolution,
  type DAEDifferential,
  type DAEConstraint,
  type DAEJacobianBlocks,
} from '../numeric/ode/solveDAE.js';

// Constant-delay DDE solver (method of steps: adaptive BS23 + cubic-Hermite continuous extension).
export {
  solveDDE,
  type SolveDDEOptions,
  type DDESolution,
  type DDEForcing,
  type DDEHistory,
} from '../numeric/ode/solveDDE.js';

// Symplectic 2-stage Gauss–Legendre RK (order 4). Not quadrature (`gaussQuad`).
export {
  gaussLegendre4,
  GL4_A,
  GL4_B,
  GL4_C,
  GL4ConvergenceError,
  type GaussLegendre4Options,
  type GaussLegendre4Solution,
} from '../numeric/ode/gauss-legendre4.js';

export * from './numeric/root-finding.js';
export * from './numeric/optimization.js';
export * from './numeric/integration.js';
export * from './numeric/interpolation.js';
export * from './numeric/curve-fitting.js';
export * from './numeric/ode.js';
export * from './numeric/other.js';
