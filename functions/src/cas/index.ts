/**
 * Computer-algebra barrel of `@danielsimonjr/mathts-functions` (#2682).
 *
 * The CAS sits above the expression evaluator (`factories/evaluate.ts`), which
 * itself reads the `typed/` barrel, so it is its own layer: `cas/` may import
 * `typed/`, `native/`, `factories/` and `shared/`; no layer imports `cas/index.ts`.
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
