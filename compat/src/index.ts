import type { CompatFactoryInput } from './types/compat-types.js';
import type { MathJSConfig } from './types/config-types.js';
import { createCompatInstance, type MathInstance } from './instance/instance-core.js';

export type { MathJsFunctionName } from './instance/instance-core.js';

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
} from './types/collection-types.js';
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
} from './types/expression-types.js';
export { default } from './public-exports.js';
export * from './public-exports.js';
export { help } from './help/named-help.js';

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
} from './linear-algebra/named.js';
