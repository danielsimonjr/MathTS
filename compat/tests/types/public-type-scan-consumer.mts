type MustBeFalse<T extends false> = T;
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
  all,
  create,
  factory,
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

// Exercise the instance and the named factory through the installed package.
const math = create(all);
export const angle: number = math.atan2(3, -3) / math.pi;
export const diagonal: Matrix = math.diag(math.range(1, 4));
export const filled: Matrix = math.matrix(math.ones([2, 3]));
export const chained: MathJsChain<Matrix> = math.chain(math.matrix([[1, 2]])).abs();
export const quantiles: number[] = math.quantileSeq([1, 2, 3], [0.25, 0.75]);
export const negativeSquare = factory(
  'negativeSquare',
  ['multiply', 'unaryMinus'],
  ({ multiply, unaryMinus }) =>
    (x: number): number =>
      unaryMinus(multiply(x, x))
);
export function narrow(
  value: unknown
): BigNumber | Fraction | Matrix | Unit | MathJsChain | undefined {
  if (
    math.isBigNumber(value) ||
    math.isFraction(value) ||
    math.isUnit(value) ||
    math.isDenseMatrix(value) ||
    math.isSparseMatrix(value) ||
    math.isChain(value)
  )
    return value;
  return undefined;
}
const binding = math.evaluate('f(x) = x ^ a', { a: 3 });
export const evaluated: unknown = binding(2);
const quoted = math.evaluate("'f(x) = 1'");
export const quotedNeedsNarrowing: unknown extends typeof quoted ? true : false = true;
export const rowSum: Matrix<number> = math.sum(math.matrix<1 | 2>([[1, 2]]), 0);
export const logarithm: number = math.chain(1).log(2).done();
const scope: MathScope = { a: 3 };
math.evaluate('f(x) = x ^ a', scope);
export const fromScope: unknown = scope.f(2);
const numericScope: MathScope<number> = { a: 3 };
export type NumericScopeBindingIsNotCallable = MustBeFalse<
  (typeof numericScope)['a'] extends (...args: never[]) => unknown ? true : false
>;
const parser = math.parser();
parser.evaluate('f(x,y) = x^y');
export const fromParser: unknown = parser.get('f')(3, 3);

const cube = [[[1, 2]], [[3, 4]]];
const deviation = math.std(cube, 0);
const variance = math.variance(cube, 2, 'biased');
type Dispersion = MathNumericType | MathArray<MathNumericType>;
type MatchesDispersion<T> = [T, Dispersion] extends [Dispersion, T] ? true : false;
export const deviationMatches: MatchesDispersion<typeof deviation> = true;
export const varianceMatches: MatchesDispersion<typeof variance> = true;
