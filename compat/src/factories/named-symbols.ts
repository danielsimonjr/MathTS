import { namedUnitClass } from './named-instance-exports.js';
import type { BigNumber as CompatBigNumber } from '../bignumber/bignumber.js';
import type { CompatComplexValue } from '../complex/complex-class.js';
import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  compatVersion,
  instanceSymbols,
  type CompatIndexToken,
} from '../instance/instance-symbols.js';
import { wrapFactoryCreator } from '../errors/error-mapping.js';

// Direct imports share the constructors and predicates used by configured instances.
const compatAccessorNode: (typeof instanceSymbols)['AccessorNode'] = instanceSymbols.AccessorNode;
const compatArgumentsError: (typeof instanceSymbols)['ArgumentsError'] =
  instanceSymbols.ArgumentsError;
const compatArrayNode: (typeof instanceSymbols)['ArrayNode'] = instanceSymbols.ArrayNode;
const compatAssignmentNode: (typeof instanceSymbols)['AssignmentNode'] =
  instanceSymbols.AssignmentNode;
const compatBigNumber = instanceSymbols.BigNumber;
type compatBigNumber = CompatBigNumber;
const compatBlockNode: (typeof instanceSymbols)['BlockNode'] = instanceSymbols.BlockNode;
const compatComplex: (typeof instanceSymbols)['Complex'] = instanceSymbols.Complex;
type compatComplex = CompatComplexValue;
const compatConditionalNode: (typeof instanceSymbols)['ConditionalNode'] =
  instanceSymbols.ConditionalNode;
const compatConstantNode: (typeof instanceSymbols)['ConstantNode'] = instanceSymbols.ConstantNode;
const compatDimensionError: (typeof instanceSymbols)['DimensionError'] =
  instanceSymbols.DimensionError;
const compatFibonacciHeap: (typeof instanceSymbols)['FibonacciHeap'] =
  instanceSymbols.FibonacciHeap;
const compatFunctionAssignmentNode: (typeof instanceSymbols)['FunctionAssignmentNode'] =
  instanceSymbols.FunctionAssignmentNode;
const compatFunctionNode: (typeof instanceSymbols)['FunctionNode'] = instanceSymbols.FunctionNode;
const compatImmutableDenseMatrix: (typeof instanceSymbols)['ImmutableDenseMatrix'] =
  instanceSymbols.ImmutableDenseMatrix;
const compatIndex: (typeof instanceSymbols)['Index'] = instanceSymbols.Index;
type compatIndex = CompatIndexToken;
const compatIndexError: (typeof instanceSymbols)['IndexError'] = instanceSymbols.IndexError;
const compatIndexNode: (typeof instanceSymbols)['IndexNode'] = instanceSymbols.IndexNode;
const compatNode: (typeof instanceSymbols)['Node'] = instanceSymbols.Node;
const compatObjectNode: (typeof instanceSymbols)['ObjectNode'] = instanceSymbols.ObjectNode;
const compatOperatorNode: (typeof instanceSymbols)['OperatorNode'] = instanceSymbols.OperatorNode;
const compatParenthesisNode: (typeof instanceSymbols)['ParenthesisNode'] =
  instanceSymbols.ParenthesisNode;
const compatRange: (typeof instanceSymbols)['Range'] = instanceSymbols.Range;
const compatRangeNode: (typeof instanceSymbols)['RangeNode'] = instanceSymbols.RangeNode;
const compatRelationalNode: (typeof instanceSymbols)['RelationalNode'] =
  instanceSymbols.RelationalNode;
const compatResultSet: (typeof instanceSymbols)['ResultSet'] = instanceSymbols.ResultSet;
type compatResultSet = InstanceType<(typeof instanceSymbols)['ResultSet']>;
const compatSpa: (typeof instanceSymbols)['Spa'] = instanceSymbols.Spa;
const compatSymbolNode: (typeof instanceSymbols)['SymbolNode'] = instanceSymbols.SymbolNode;
const compatUnit: (typeof instanceSymbols)['Unit'] = namedUnitClass;
type compatUnit = UnitInstance;

export { Matrix } from '../instance/instance-symbols.js';

/** The name, scale, and scientific notation flag of an individual unit prefix. */
export type { PrefixDef as UnitPrefix } from '@danielsimonjr/mathts-core/internal';
/** Type injected dependencies from the public instance and preserve native factory metadata. */
type NamedFactory = <
  T,
  TDeps extends readonly import('../instance/instance-core.js').MathJsFunctionName[],
>(
  name: string,
  dependencies: TDeps,
  create: (
    injected: Pick<
      import('../instance/instance-core.js').MathJsInstance,
      // An intersection stays one type; `Extract` makes one conditional type per function name (TS2859).
      TDeps[number] & keyof import('../instance/instance-core.js').MathJsInstance
    >
  ) => T,
  meta?: import('@danielsimonjr/mathts-core/internal').FactoryMeta
) => import('../types/config-types.js').FactoryFunction<T> &
  Pick<ReturnType<typeof instanceSymbols.factory>, 'meta' | 'fn' | 'dependencies' | 'isFactory'>;
/** Factory surface matching mathjs's `create` and `factory` helpers. */
export interface MathJsFactory {
  create: (
    factories: import('../types/config-types.js').FactoryFunctionMap,
    config?: import('../types/config-types.js').CompatConfig
  ) => import('../instance/instance-core.js').MathJsInstance;
  factory: NamedFactory;
}
const compatFactory: NamedFactory & (typeof instanceSymbols)['factory'] =
  /* #__PURE__ */ wrapFactoryCreator(instanceSymbols.factory);
const compatIsAccessorNode: (typeof instanceSymbols)['isAccessorNode'] =
  instanceSymbols.isAccessorNode;
const compatIsArray: (typeof instanceSymbols)['isArray'] = instanceSymbols.isArray;
const compatIsArrayNode: (typeof instanceSymbols)['isArrayNode'] = instanceSymbols.isArrayNode;
const compatIsAssignmentNode: (typeof instanceSymbols)['isAssignmentNode'] =
  instanceSymbols.isAssignmentNode;
const compatIsBigInt: (typeof instanceSymbols)['isBigInt'] = instanceSymbols.isBigInt;
const compatIsBlockNode: (typeof instanceSymbols)['isBlockNode'] = instanceSymbols.isBlockNode;
const compatIsBoolean: (typeof instanceSymbols)['isBoolean'] = instanceSymbols.isBoolean;
const compatIsChain: (typeof instanceSymbols)['isChain'] = instanceSymbols.isChain;
const compatIsCollection: (typeof instanceSymbols)['isCollection'] = instanceSymbols.isCollection;
const compatIsConditionalNode: (typeof instanceSymbols)['isConditionalNode'] =
  instanceSymbols.isConditionalNode;
const compatIsConstantNode: (typeof instanceSymbols)['isConstantNode'] =
  instanceSymbols.isConstantNode;
const compatIsDate: (typeof instanceSymbols)['isDate'] = instanceSymbols.isDate;
const compatIsDenseMatrix: (typeof instanceSymbols)['isDenseMatrix'] =
  instanceSymbols.isDenseMatrix;
const compatIsFunction: (typeof instanceSymbols)['isFunction'] = instanceSymbols.isFunction;
const compatIsFunctionAssignmentNode: (typeof instanceSymbols)['isFunctionAssignmentNode'] =
  instanceSymbols.isFunctionAssignmentNode;
const compatIsFunctionNode: (typeof instanceSymbols)['isFunctionNode'] =
  instanceSymbols.isFunctionNode;
const compatIsHelp: (typeof instanceSymbols)['isHelp'] = instanceSymbols.isHelp;
const compatIsIndex: (typeof instanceSymbols)['isIndex'] = instanceSymbols.isIndex;
const compatIsIndexNode: (typeof instanceSymbols)['isIndexNode'] = instanceSymbols.isIndexNode;
const compatIsMap: (typeof instanceSymbols)['isMap'] = instanceSymbols.isMap;
const compatIsNode: (typeof instanceSymbols)['isNode'] = instanceSymbols.isNode;
const compatIsNull: (typeof instanceSymbols)['isNull'] = instanceSymbols.isNull;
const compatIsObject: (typeof instanceSymbols)['isObject'] = instanceSymbols.isObject;
const compatIsObjectNode: (typeof instanceSymbols)['isObjectNode'] = instanceSymbols.isObjectNode;
const compatIsObjectWrappingMap: (typeof instanceSymbols)['isObjectWrappingMap'] =
  instanceSymbols.isObjectWrappingMap;
const compatIsOperatorNode: (typeof instanceSymbols)['isOperatorNode'] =
  instanceSymbols.isOperatorNode;
const compatIsParenthesisNode: (typeof instanceSymbols)['isParenthesisNode'] =
  instanceSymbols.isParenthesisNode;
const compatIsPartitionedMap: (typeof instanceSymbols)['isPartitionedMap'] =
  instanceSymbols.isPartitionedMap;
const compatIsRange: (typeof instanceSymbols)['isRange'] = instanceSymbols.isRange;
const compatIsRangeNode: (typeof instanceSymbols)['isRangeNode'] = instanceSymbols.isRangeNode;
const compatIsRegExp: (typeof instanceSymbols)['isRegExp'] = instanceSymbols.isRegExp;
const compatIsRelationalNode: (typeof instanceSymbols)['isRelationalNode'] =
  instanceSymbols.isRelationalNode;
const compatIsResultSet: (typeof instanceSymbols)['isResultSet'] = instanceSymbols.isResultSet;
const compatIsSparseMatrix: (typeof instanceSymbols)['isSparseMatrix'] =
  instanceSymbols.isSparseMatrix;
const compatIsString: (typeof instanceSymbols)['isString'] = instanceSymbols.isString;
const compatIsSymbolNode: (typeof instanceSymbols)['isSymbolNode'] = instanceSymbols.isSymbolNode;
const compatIsUndefined: (typeof instanceSymbols)['isUndefined'] = instanceSymbols.isUndefined;
const compatIsUnit: (typeof instanceSymbols)['isUnit'] = function isUnit(value: unknown) {
  return instanceSymbols.isUnit(value);
};
const compatVersionExport: (typeof instanceSymbols)['version'] = instanceSymbols.version;

export {
  compatAccessorNode as AccessorNode,
  compatArgumentsError as ArgumentsError,
  compatArrayNode as ArrayNode,
  compatAssignmentNode as AssignmentNode,
  compatBigNumber as BigNumber,
  compatBlockNode as BlockNode,
  compatComplex as Complex,
  compatConditionalNode as ConditionalNode,
  compatConstantNode as ConstantNode,
  compatDimensionError as DimensionError,
  compatFibonacciHeap as FibonacciHeap,
  compatFunctionAssignmentNode as FunctionAssignmentNode,
  compatFunctionNode as FunctionNode,
  compatImmutableDenseMatrix as ImmutableDenseMatrix,
  compatIndex as Index,
  compatIndexError as IndexError,
  compatIndexNode as IndexNode,
  compatNode as Node,
  compatObjectNode as ObjectNode,
  compatOperatorNode as OperatorNode,
  compatParenthesisNode as ParenthesisNode,
  compatRange as Range,
  compatRangeNode as RangeNode,
  compatRelationalNode as RelationalNode,
  compatResultSet as ResultSet,
  compatSpa as Spa,
  compatSymbolNode as SymbolNode,
  compatUnit as Unit,
  compatFactory as factory,
  compatIsAccessorNode as isAccessorNode,
  compatIsArray as isArray,
  compatIsArrayNode as isArrayNode,
  compatIsAssignmentNode as isAssignmentNode,
  compatIsBigInt as isBigInt,
  compatIsBlockNode as isBlockNode,
  compatIsBoolean as isBoolean,
  compatIsChain as isChain,
  compatIsCollection as isCollection,
  compatIsConditionalNode as isConditionalNode,
  compatIsConstantNode as isConstantNode,
  compatIsDate as isDate,
  compatIsDenseMatrix as isDenseMatrix,
  compatIsFunction as isFunction,
  compatIsFunctionAssignmentNode as isFunctionAssignmentNode,
  compatIsFunctionNode as isFunctionNode,
  compatIsHelp as isHelp,
  compatIsIndex as isIndex,
  compatIsIndexNode as isIndexNode,
  compatIsMap as isMap,
  compatIsNode as isNode,
  compatIsNull as isNull,
  compatIsObject as isObject,
  compatIsObjectNode as isObjectNode,
  compatIsObjectWrappingMap as isObjectWrappingMap,
  compatIsOperatorNode as isOperatorNode,
  compatIsParenthesisNode as isParenthesisNode,
  compatIsPartitionedMap as isPartitionedMap,
  compatIsRange as isRange,
  compatIsRangeNode as isRangeNode,
  compatIsRegExp as isRegExp,
  compatIsRelationalNode as isRelationalNode,
  compatIsResultSet as isResultSet,
  compatIsSparseMatrix as isSparseMatrix,
  compatIsString as isString,
  compatIsSymbolNode as isSymbolNode,
  compatIsUndefined as isUndefined,
  compatIsUnit as isUnit,
  compatVersionExport as version,
  compatVersion,
};

export { compatIndex as index } from '../instance/instance-symbols.js';
