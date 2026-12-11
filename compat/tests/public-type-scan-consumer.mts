/**
 * Packed-consumer `import type` guard for all 80 usable-as-type capitalized
 * mathjs 15.3.0 public type names (Refs #2484, Refs #1855).
 *
 * Explicitly excluded from the 95 capitalized names in `mathjs@15.3.0` `types/index.d.ts`
 * (see `compat/docs/baseline/issue-2484-declaration-audit-2026-12-10.md`):
 * - 15 node `*Ctor` aliases (unshipped unless a mathjs 15.3.0 consumer import is cited):
 *   AccessorNodeCtor, ArrayNodeCtor, AssignmentNodeCtor, BlockNodeCtor,
 *   ConditionalNodeCtor, ConstantNodeCtor, FunctionAssignmentNodeCtor,
 *   FunctionNodeCtor, IndexNodeCtor, ObjectNodeCtor, OperatorNodeCtor,
 *   ParenthesisNodeCtor, RangeNodeCtor, RelationalNodeCtor, SymbolNodeCtor
 */
import type {
  AccessorNode,
  ArrayNode,
  AssignmentNode,
  BaseUnit,
  BigNumber,
  BlockNode,
  Complex,
  ConditionalNode,
  ConfigOptions,
  ConstantNode,
  CreateUnitOptions,
  Distribution,
  EvalFunction,
  FactoryDependencies,
  FactoryFunction,
  FactoryFunctionMap,
  FormatOptions,
  Fraction,
  FractionDefinition,
  FunctionAssignmentNode,
  FunctionNode,
  Help,
  ImportObject,
  ImportOptions,
  Index,
  IndexNode,
  LUDecomposition,
  MapLike,
  MathArray,
  MathCollection,
  MathExpression,
  MathGeneric,
  MathJSON,
  MathJsChain,
  MathJsFactory,
  MathJsFunctionName,
  MathJsInstance,
  MathJsStatic,
  MathNode,
  MathNodeCommon,
  MathNumericType,
  MathScalarType,
  MathScope,
  MathType,
  Matrix,
  MatrixCtor,
  MatrixFromFunctionCallback,
  MatrixStorageFormat,
  NoLiteralType,
  NodeCtor,
  ObjectNode,
  ObjectWrappingMap,
  OperatorNode,
  OperatorNodeFn,
  OperatorNodeMap,
  OperatorNodeOp,
  ParenthesisNode,
  ParseFunction,
  ParseOptions,
  Parser,
  PartitionedMap,
  PolarCoordinates,
  QRDecomposition,
  RangeNode,
  RelationalNode,
  ResultSet,
  SLUDecomposition,
  SchurDecomposition,
  Simplify,
  SimplifyContext,
  SimplifyOptions,
  SimplifyRule,
  SymbolNode,
  Unit,
  UnitComponent,
  UnitCtor,
  UnitDefinition,
  UnitPrefix,
  UnitStatic,
  UnitSystemName,
} from '@danielsimonjr/mathts-compat';
import {
  ConstantNode as ConstantNodeClass,
  FunctionNode as FunctionNodeClass,
  RelationalNode as RelationalNodeClass,
  ResultSet as ResultSetClass,
  SymbolNode as SymbolNodeClass,
  evaluate,
  help,
  isFunctionNode,
  isHelp,
  isRelationalNode,
  isResultSet,
} from '@danielsimonjr/mathts-compat';

export type PackedPublicTypeScan =
  | AccessorNode
  | ArrayNode
  | AssignmentNode
  | BaseUnit
  | BigNumber
  | BlockNode
  | Complex
  | ConditionalNode
  | ConfigOptions
  | ConstantNode
  | CreateUnitOptions
  | Distribution
  | EvalFunction
  | FactoryDependencies
  | FactoryFunction<number>
  | FactoryFunctionMap
  | FormatOptions
  | Fraction
  | FractionDefinition
  | FunctionAssignmentNode
  | FunctionNode
  | Help
  | ImportObject
  | ImportOptions
  | Index
  | IndexNode
  | LUDecomposition
  | MapLike
  | MathArray
  | MathCollection
  | MathExpression
  | MathGeneric
  | MathJSON
  | MathJsChain
  | MathJsFactory
  | MathJsFunctionName
  | MathJsInstance
  | MathJsStatic
  | MathNode
  | MathNodeCommon
  | MathNumericType
  | MathScalarType
  | MathScope
  | MathType
  | Matrix
  | MatrixCtor
  | MatrixFromFunctionCallback<number>
  | MatrixStorageFormat
  | NoLiteralType<1>
  | NodeCtor
  | ObjectNode
  | ObjectWrappingMap<string, number>
  | OperatorNode
  | OperatorNodeFn
  | OperatorNodeMap
  | OperatorNodeOp
  | ParenthesisNode
  | ParseFunction
  | ParseOptions
  | Parser
  | PartitionedMap<string, number>
  | PolarCoordinates
  | QRDecomposition
  | RangeNode
  | RelationalNode
  | ResultSet
  | SLUDecomposition
  | SchurDecomposition
  | Simplify
  | SimplifyContext
  | SimplifyOptions
  | SimplifyRule
  | SymbolNode
  | Unit
  | UnitComponent
  | UnitCtor
  | UnitDefinition
  | UnitPrefix
  | UnitStatic
  | UnitSystemName;

// The four runtime classes whose type was missing (value-only until Slice 3) now merge
// a type into the same export: constructing the value yields that type, and each guard
// narrows to it.
const callee: SymbolNode = new SymbolNodeClass('sin');
const call: FunctionNode<SymbolNode, [ConstantNode]> = new FunctionNodeClass(callee, [
  new ConstantNodeClass(1),
]);
const byName: FunctionNode = new FunctionNodeClass('cos', []);
const comparison: RelationalNode<[ConstantNode, SymbolNode]> = new RelationalNodeClass(
  ['smaller'],
  [new ConstantNodeClass(1), new SymbolNodeClass('x')]
);
const doc: Help = help('sin');
const blocks: unknown = evaluate('1; 2');
const results: ResultSet = new ResultSetClass([1, 2]);
export const mergedValueTypes: [
  SymbolNode,
  FunctionNode,
  string[],
  string,
  string,
  unknown[],
  boolean,
  boolean,
] = [
  call.fn,
  byName,
  comparison.conditionals,
  doc.toString(),
  byName.fn.name,
  isResultSet(blocks) ? blocks.entries : results.valueOf(),
  isHelp(doc) && isFunctionNode(call),
  isRelationalNode(comparison),
];
