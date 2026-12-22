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
