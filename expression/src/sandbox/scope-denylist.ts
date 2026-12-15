/**
 * The expression denylist, in a module of its own so `sandbox/customs.ts` can read it without
 * importing the default math scope (which imports the compiler, which imports customs).
 */

/**
 * Names that build or evaluate other expressions, or that are the typed-function
 * dispatcher or a node constructor. An expression must never resolve them. This
 * is the single source of the expression denylist: `functions` evaluate, compat
 * import and the parse defaults all read it.
 */
export const EXPRESSION_SCOPE_OMIT: ReadonlySet<string> = new Set([
  'import',
  'createUnit',
  'evaluate',
  'parse',
  'compile',
  'typed',
  'simplify',
  'derivative',
  'help',
  'chain',
  'parser',
  'resolve',
  // compat instance members that compile, import or rebind the evaluator, or
  // that run a callback under another config.
  'compileExpr',
  'importFactory',
  'createInstanceEvaluator',
  'runWithConfig',
  'expression',
  'emit',
  'create',
  'factory',
  'on',
  'off',
  'once',
  'Node',
  'Parser',
  'ConstantNode',
  'SymbolNode',
  'OperatorNode',
  'FunctionNode',
  'AssignmentNode',
  'FunctionAssignmentNode',
  'BlockNode',
  'ArrayNode',
  'ObjectNode',
  'IndexNode',
  'AccessorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'ConditionalNode',
]);
