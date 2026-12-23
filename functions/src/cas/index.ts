/**
 * Computer-algebra barrel of `@danielsimonjr/mathts-functions` (#2682).
 *
 * The CAS sits above the expression evaluator (`support/evaluate.ts`), which
 * itself reads the `typed/` barrel, so it is its own layer: `cas/` may import
 * domain modules, `typed/`, `factories/` and `shared/`. No other layer may import
 * `cas/` (checker rule `layerImportsCas`). The polynomial leaves that `typed/`
 * and `algebra/` need (`polynomial/render`, `polynomial/size-limits`,
 * `polynomial/canonical-form`, `exact/polynomial-identity`, `polynomial/real-roots`)
 * live in `typed/`.
 *
 * @packageDocumentation
 */

export * from './symbolic-core/symbolic.js';
export * from './formula/index.js';

export { symbolicIntegral } from './integration/symbolic-integral.js';

// First-order uncertainty propagation: it evaluates expressions with the
// evaluator (`support/evaluate.ts`) and differentiates them symbolically, so it
// belongs to the CAS layer.
export {
  propagateUncertainty,
  computeUncertainty,
  type UncertaintyExpression,
  type UncertaintyPropagationOptions,
  type UncertaintyPropagationResult,
} from './symbolic-core/propagate-uncertainty.js';

export {
  functionSingularities,
  type FunctionSingularitiesOptions,
  type FunctionSingularitiesResult,
  type FunctionSingularity,
  type PeriodicSingularity,
  type SingularityKind,
} from './symbolic-core/singularities.js';

export { Wronskian, type WronskianOptions } from './symbolic-core/wronskian.js';
export { RSolve, type RSolveResult } from './equation-solving/rsolve.js';
// Symbolic polynomial algebra, extraction, extended factorization, Groebner/Eliminate, Convergents
export {
  extractSymbolicPolynomial,
  Coefficient,
  CoefficientList,
  Exponent,
  Collect,
  CoefficientArrays,
  Resultant,
  Discriminant,
  PolynomialGCD,
  Decompose,
  type ExtractedSymbolicPoly,
  type NestedCoefficientList,
  type CoefficientTensor,
  type PolynomialGCDOptions,
} from './symbolic-polynomial/poly-extract.js';

export {
  Factor,
  FactorList,
  FactorSquareFree,
  type FactorOptions,
  type FactorListEntry,
} from './symbolic-polynomial/poly-factor-ext.js';

export { GroebnerBasis, Eliminate } from './symbolic-polynomial/groebner-ext.js';
export { Convergents } from './symbolic-polynomial/convergents.js';

// Parametric, multivariate, high-degree complex equation solving and FindInstance
export {
  Solve,
  SolveValues,
  NSolveValues,
  FindInstance,
  type SolveValue,
  type SymbolicSolveOptions,
  type InstanceDomain,
} from './symbolic-solve/parametric-system-solve.js';

// Symbolic linear algebra & unified numeric/symbolic MATLAB matrix functions
export {
  SymbolicMatrix,
  symMatrix,
  symDet,
  symInv,
  symEig,
  symLu,
  symChol,
  symColspace,
  symCond,
  symCtranspose,
  symDiag,
  symExpm,
  symLogm,
  symFunm,
  symRank,
  symJordan,
  adjoint,
  unifiedChol as chol,
  colspace,
  unifiedEig as eig,
  jordan,
  logm,
  lu,
  type SymEntryInput,
  type SymMatrixInput,
  type SymbolicEigResult,
  type SymbolicLuResult,
  type SymbolicJordanResult,
} from './symbolic-matrix/symbolic-matrix.js';

// MATLAB & Mathcad symbolic core toolbox
export {
  SymExpr,
  SymFunction,
  sym,
  syms,
  vpa,
  floatDigits,
  argnames,
  formula,
  has,
  findSymType,
  hasSymType,
  isSymType,
  mapSymType,
  unifiedFold as fold,
  type SymInput,
  type SymFlag,
} from './symbolic-toolbox/sym-core.js';

// MATLAB relational, predicate, array construction, and symbolic-aware operators
export {
  all,
  any,
  eq,
  ne,
  lt,
  le,
  gt,
  ge,
  isequaln,
  isfinite,
  isinf,
  isnan,
  logical,
  symCat,
  unifiedCat as cat,
  unifiedHorzcat as horzcat,
  colon,
  ldivide,
  unifiedMpower as mpower,
  mtimes,
  symMax,
  symMin,
} from './symbolic-toolbox/sym-operators.js';

// Symbolic domains, Boolean algebra, CAD, quantifiers, and theorem proving
export {
  Integers,
  GaussianIntegers,
  Algebraics,
  inDomain,
  symIn,
  type DomainValue,
  type SymbolicDomain,
  type DomainName,
} from './symbolic-logic/domains.js';

export {
  LogicalExpand,
  CylindricalDecomposition,
  Exists,
  ForAll,
  isAlways,
  type QuantifierDomain,
  type IsAlwaysOptions,
} from './symbolic-logic/logic-cad.js';
