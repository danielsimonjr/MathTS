/**
 * @danielsimonjr/mathts-expression
 *
 * Expression parsing and evaluation for MathTS.
 *
 * @packageDocumentation
 */

export * from './factory/types.js';
export type { MathNode, StringOptions } from './node/Node.js';
export type { ParseOptions } from './parsing/parse.js';
export * from './parsing/keywords.js';
export * from './node/operators.js';
export * from './parsing/parse.js';
export * from './parsing/Parser.js';
export { createParser } from './parsing/parser-factory.js';
export * from './help/Help.js';
export { embeddedDocs } from './embeddedDocs/embeddedDocs.js';
// The mathjs name for the embedded-docs map (#1569): same object as `embeddedDocs`.
export { embeddedDocs as docs } from './embeddedDocs/embeddedDocs.js';
// The canonical block-result and node classes (#1567, #1571), in addition to the
// `create<X>` factories. `Parser` comes from the `./parsing/Parser.js` barrel above.
export { ResultSet } from './evaluator/ResultSet.js';
export type { ResultSetJSON } from './evaluator/ResultSet.js';
export * from './node/classes.js';
export { worksheetNodeFor, type WorksheetNodeClass } from './node/WorksheetNode.js';
export {
  isWorksheetNode,
  type SymbolicDirective,
  type WorksheetNodeDetail,
  type WorksheetNodeKind,
  type WorksheetNodeShape,
} from './node/worksheet-node-shape.js';
export * from './worksheet/index.js';
export * from './compiler/index.js';
export * from './evaluator/index.js';
export { defaultMathScope } from './evaluator/default-instance.js';
export { EXPRESSION_SCOPE_OMIT } from './evaluator/default-math-scope.js';

// MathML serialization (alongside node .toTex()/.toHTML()): `toMathML` is a
// per-node method; these are the helpers to wrap a node's fragment in a <math>
// document / report a parse error. (Document/chart/markdown rendering lives in
// the workbook package, where the .mtsw document model is.)
export {
  mathMLDocument,
  mathMLError,
  escapeMathML,
  toMathMLSymbol,
} from './node/serialization/mathml.js';

// Node constructors (for bootstrapping parse outside the expression package)
export { createNode } from './node/create-node.js';
export { createAccessorNode } from './node/AccessorNode.js';
export { createArrayNode } from './node/ArrayNode.js';
export { createAssignmentNode } from './node/AssignmentNode.js';
export { createBlockNode } from './node/BlockNode.js';
export { createConditionalNode } from './node/ConditionalNode.js';
export { createConstantNode } from './node/ConstantNode.js';
export { createFunctionAssignmentNode } from './node/FunctionAssignmentNode.js';
export { createFunctionNode } from './node/FunctionNode.js';
export { createIndexNode } from './node/IndexNode.js';
export { createObjectNode } from './node/ObjectNode.js';
export { createOperatorNode } from './node/OperatorNode.js';
export { createParenthesisNode } from './node/ParenthesisNode.js';
export { createRangeNode } from './node/RangeNode.js';
export { createRelationalNode } from './node/RelationalNode.js';
export { createSymbolNode } from './node/SymbolNode.js';
// One public entry for the shared string-index helpers. functions subset
// imports getStringSubset from this barrel (functions → expression is allowed).
export { getStringSubset, setStringSubset } from './node/subset/stringSubset.js';
export type { IndexLike } from './node/subset/stringSubset.js';

// Scalar expression trees; callers build nodes directly (no formula string).
export {
  SCALAR_BINARY_OPERATOR_NAMES,
  SCALAR_BINARY_OPERATORS,
  SCALAR_NARY_OPERATOR_NAMES,
  SCALAR_NARY_OPERATORS,
  SCALAR_OPERATORS,
  SCALAR_UNARY_OPERATOR_NAMES,
  SCALAR_UNARY_OPERATORS,
  getScalarBinaryOperator,
  getScalarNaryOperator,
  getScalarOperator,
  getScalarOperatorByBridgeFn,
  getScalarUnaryOperator,
  hasScalarBinaryOperator,
  hasScalarNaryOperator,
  hasScalarUnaryOperator,
} from './scalar-tree/scalar-operators.js';
export type {
  CustomScalarOperatorName,
  ScalarBinaryOperatorName,
  ScalarNaryOperatorName,
  ScalarUnaryOperatorName,
} from './scalar-tree/scalar-operators.js';
export type {
  ScalarArgumentDimensionRule,
  ScalarBinaryDimensionRule,
  ScalarBinaryOperatorSpec,
  ScalarBridgeTarget,
  ScalarNaryOperatorSpec,
  ScalarOperatorSpec,
  ScalarOperatorTraits,
  ScalarUnaryDimensionRule,
  ScalarUnaryOperatorSpec,
} from './scalar-tree/scalar-operator-spec.js';
export {
  defineScalarOperator,
  isCustomScalarOperator,
  listCustomScalarOperators,
  removeScalarOperator,
} from './scalar-tree/scalar-custom-operators.js';
export type {
  ScalarOperatorDefinition,
  ScalarOperatorHandle,
} from './scalar-tree/scalar-custom-operators.js';
export {
  createScalarBuilder,
  SCALAR_FUNCTIONS,
  SCALAR_FUNCTION_LOWERING,
  ScalarBuildError,
} from './scalar-tree/scalar-builder.js';
export type {
  LoweredScalarFn,
  ScalarBuilder,
  ScalarFunctionName,
  ScalarNode,
  ScalarOperator,
} from './scalar-tree/scalar-builder.js';
export {
  forEachScalar,
  mapScalar,
  scalarSize,
  scalarDepth,
  scalarComplexity,
  scalarSymbols,
  scalarCanonical,
  scalarCanonicalKey,
  scalarEquals,
} from './scalar-tree/scalar-structure.js';
export type { ScalarComplexityWeights } from './scalar-tree/scalar-structure.js';
export { scalarTuple, scalarTupleParts } from './scalar-tree/scalar-tuple.js';
export { enumerateScalars, scalarGrammarAccepts } from './scalar-tree/scalar-enumerate.js';
export type {
  EnumerationBudget,
  EnumerationStop,
  ScalarGrammar,
} from './scalar-tree/scalar-enumerate.js';

// Expression-language transforms (1-based indices/dims, lazy logical operators).
// Each factory takes its base function as an injected dependency; hosts assemble
// them into their expression evaluation scope (see functions/factories/evaluate).
export * from './transform/index.js';
