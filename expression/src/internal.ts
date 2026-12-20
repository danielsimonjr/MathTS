/**
 * Internal entry point of `@danielsimonjr/mathts-expression` (`./internal`).
 *
 * Helpers that `@danielsimonjr/mathts-compat` shares with the expression package, so compat
 * does not keep its own copy of them (#2844). Not part of the public API.
 *
 * @packageDocumentation
 */

export { expressionView } from './evaluator/default-math-scope.js';
export { isExpressionFunction } from './guards/is.js';
