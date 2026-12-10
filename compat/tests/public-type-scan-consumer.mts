/**
 * Packed-consumer `import type` guard for all 76 currently-usable-as-type capitalized
 * mathjs 15.3.0 public type names (Refs #2484, Refs #1855).
 *
 * Explicitly excluded from the 95 capitalized names in `mathjs@15.3.0` `types/index.d.ts`
 * (see `compat/docs/baseline/issue-2484-declaration-audit-2026-12-10.md`):
 * - 4 value-only exports in compat (missing type merge; tracked for Slice 3):
 *   FunctionNode, Help, RelationalNode, ResultSet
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
