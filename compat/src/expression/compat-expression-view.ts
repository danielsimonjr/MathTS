/**
 * Live expression math scope view for compat (#1786).
 *
 * The view is the expression package's own `expressionView` (#2844): one proxy per scope in
 * which the names of `EXPRESSION_SCOPE_OMIT` do not exist and every other access goes to the
 * caller's scope. Compat kept an identical copy before.
 */
export { expressionView as compatExpressionView } from '@danielsimonjr/mathts-expression/internal';
