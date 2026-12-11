import type { ScalarNode } from '@danielsimonjr/mathts-expression';

/**
 * Injection slot for the algebraic scalar simplifier used by
 * `searchScalars({ simplify: 'algebraic' })`. `native/` must not import
 * `factories/` (functions/ARCHITECTURE.md rule 5), so `factories/index.ts`
 * registers its `simplifyScalar` (the scalar bridge bound to the factory
 * `simplify`) here when it loads. This module has no runtime imports, so it is
 * initialized before any import cycle through `factories/` can read it.
 */
let scalarSimplifier: (node: ScalarNode) => ScalarNode = () => {
  throw new Error('searchScalars: the algebraic simplifier is not registered');
};

/** Register the algebraic scalar simplifier (called by `factories/index.ts`). */
export function setScalarSimplifier(simplifier: (node: ScalarNode) => ScalarNode): void {
  scalarSimplifier = simplifier;
}

/** Simplify `node` with the registered algebraic scalar simplifier. */
export function simplifyScalarAlgebraic(node: ScalarNode): ScalarNode {
  return scalarSimplifier(node);
}
