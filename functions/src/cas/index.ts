/**
 * Computer-algebra barrel of `@danielsimonjr/mathts-functions` (#2682).
 *
 * The CAS sits above the expression evaluator (`factories/evaluate.ts`), which
 * itself reads the `typed/` barrel, so it is its own layer: `cas/` may import
 * `typed/`, `native/`, `factories/` and `shared/`. No other layer may import
 * `cas/` (checker rule `layerImportsCas`); the pre-existing imports of CAS leaves
 * from `typed/` and `algebra/` are baselined until a later #2682 step moves them.
 *
 * @packageDocumentation
 */

export * from './symbolic.js';

export { symbolicIntegral } from './integration.js';

export {
  sturmSequence,
  sturmRootCount,
  descartesSignChanges,
  isolateRealRoots,
  realRoots,
} from './real-roots.js';

// First-order uncertainty propagation: it evaluates expressions with the
// evaluator (`factories/evaluate.ts`) and differentiates them symbolically, so it
// belongs to the CAS layer rather than `native/`.
export {
  propagateUncertainty,
  type UncertaintyExpression,
  type UncertaintyPropagationOptions,
  type UncertaintyPropagationResult,
} from './propagate-uncertainty.js';
