import type { CompatFactoryInput } from './compat-types.js';
import type { MathJSConfig } from './config-types.js';
import { createCompatInstance, type MathInstance } from './instance-core.js';

export type { MathJsFunctionName } from './instance-core.js';

export type {
  CollectionMatrix,
  MathArray,
  MathCollection,
  MathGeneric,
  MathNumericType,
  MathScalarType,
  MathType,
  MatrixStorageFormat,
  MatrixFromFunctionCallback,
} from './collection-types.js';
export type {
  EvalFunction,
  MapLike,
  MathNode,
  MathNodeCommon,
  MathScope,
  OperatorNodeMap,
  OperatorNodeOp,
  OperatorNodeFn,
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
