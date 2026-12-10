import type { CompatFactoryInput } from './compat-types.js';
import type { MathJSConfig } from './config-types.js';
import { createCompatInstance, type MathInstance } from './instance-core.js';

export type { MathJsFunctionName } from './instance-core.js';

export type {
  MathArray,
  MathCollection,
  MathGeneric,
  MathNumericType,
  MathScalarType,
  MathType,
  MatrixStorageFormat,
  MatrixFromFunctionCallback,
  NoLiteralType,
} from './collection-types.js';
export type {
  EvalFunction,
  MapLike,
  MathExpression,
  MathNode,
  MathNodeCommon,
  MathScope,
  ObjectWrappingMap,
  OperatorNodeMap,
  OperatorNodeOp,
  OperatorNodeFn,
  ParseFunction,
  PartitionedMap,
  Simplify,
  SimplifyContext,
  SimplifyRule,
} from './expression-types.js';
export { default } from './public-exports.js';
export * from './public-exports.js';
export { help } from './named-help.js';

/** Create a compatibility instance from a selection of factories or from all factories. */
export function create(
  factories?: CompatFactoryInput,
  config?: Partial<MathJSConfig>
): MathInstance {
  return createCompatInstance(factories, config);
}

export type {
  LUDecomposition,
  QRDecomposition,
  SchurDecomposition,
  SLUDecomposition,
} from './mathjs-linalg/named.js';
