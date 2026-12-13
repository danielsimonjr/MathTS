import type {
  CompatArrayNode,
  CompatFunctionNode,
  CompatRelationalNode,
  CompoundNodeConstructors,
  CompatParenthesisNode,
  CompatRangeNode,
  CompatSymbolNode,
  MathNode,
  TypedNodeConstructors,
} from '../types/expression-types.js';
import {
  createCompatResultSet,
  type CompatResultSetClass,
} from '../serialization/compat-result-set.js';
import { defaultSparseBignumber } from '../bignumber/compat-instance-bignumber-source.js';
import { compatJsonTag } from '../serialization/json-type-key.js';
import { wrapCompatSpa } from '../matrix/compat-spa.js';
import { CompatDimensionError } from '../errors/compat-dimension-error.js';
import { CompatArgumentsError } from '../errors/compat-arguments-error.js';
import { CompatIndexError } from '../errors/compat-index-error.js';
import type {
  CollectionMatrix,
  MathArray,
  MathGeneric,
  MathScalarType,
} from '../types/collection-types.js';
import { bindNamedBigNumber, type BigNumber } from '../bignumber/bignumber.js';
import {
  createInstanceBigNumberClass,
  type InstanceBigNumberCtor,
} from '../bignumber/compat-bignumber-instance.js';
import { Range, isNumber, isUnit } from '@danielsimonjr/mathts-core';
import {
  mathjsFractionClass,
  type MathjsFractionConstructor,
} from '../fraction/mathjs-fraction-class.js';
import {
  DimensionError,
  IndexError,
  isObjectWrappingMap,
  type UnitJSON,
} from '@danielsimonjr/mathts-core/internal';
import { Help, num, den } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { isDenseMatrix, isSparseMatrix, isMatrix } from '@danielsimonjr/mathts-matrix';
import { newOperatorGuard } from './constructors-without-new.js';
import { buildCompatMatrixWrappers, wrapCompatIndexClass } from '../matrix/compat-matrix-model.js';
import type { MatrixCtorForCompat } from '../matrix/compat-matrix-ownership.js';
import { bindCompatMatrixPromotion } from '../matrix/compat-matrix-promotion.js';
import {
  mathjsComplexProxy,
  type MathjsComplexConstructor,
} from '../complex/mathjs-complex-class.js';
import { CompatComplexBase } from '../complex/mathjs-complex-prototype.js';
import { createTyped } from '../linear-algebra/typed.js';
import packageMetadata from '../../package.json' with { type: 'json' };

/**
 * The mathjs version the compat instance emulates (#1581). Bump it only in the same
 * commit that moves the `mathjs` devDependency (the oracle pin, S1 of the parity plan).
 */
export const MATHJS_PARITY_VERSION = '15.3.0';

/** The compat package's own version, under a name mathjs does not use (#1581). */
export const compatVersion: string = packageMetadata.version;

const { checks, constructors, factory } = factory_compatBridge;
type IndexClass = (typeof factory_compatBridge)['constructors']['Index'];

const CompatResultSet = /* #__PURE__ */ createCompatResultSet({});

export const compatMatrixConstructors = buildCompatMatrixWrappers(
  {
    isMatrix: (value: unknown) => checks.isMatrix(value) || isMatrix(value),
    isDenseMatrix: (value: unknown) => checks.isDenseMatrix(value) || isDenseMatrix(value),
    isSparseMatrix: (value: unknown) => checks.isSparseMatrix(value) || isSparseMatrix(value),
  },
  {
    DenseMatrix: constructors.DenseMatrix as unknown as MatrixCtorForCompat,
    SparseMatrix: constructors.SparseMatrix as unknown as MatrixCtorForCompat,
    ImmutableDenseMatrix: constructors.ImmutableDenseMatrix as unknown as MatrixCtorForCompat,
    FibonacciHeap: constructors.FibonacciHeap as unknown as MatrixCtorForCompat,
  },
  defaultSparseBignumber
);
/** The Matrix constructor shared by the named and configured surfaces. */
export const Matrix: typeof compatMatrixConstructors.Matrix = compatMatrixConstructors.Matrix;
/** A compatibility matrix whose entries have type T. */
export type Matrix<T = MathGeneric> = CollectionMatrix<T>;
bindCompatMatrixPromotion(compatMatrixConstructors);

/** mathjs callable classes: `Complex(...)` and `BigNumber(...)` build an instance (#1774). */
const CompatBigNumber = /* #__PURE__ */ createInstanceBigNumberClass(
  () => ({ precision: 64 }),
  undefined,
  true
);
bindNamedBigNumber(CompatBigNumber);

const CompatComplex = mathjsComplexProxy(CompatComplexBase, { isNumber, isUnit });

/**
 * mathjs guard classes: a new-less call throws the mathjs SyntaxError, while
 * `new X(...)` constructs normally (#1774). Index, Range, Spa and the error
 * classes follow mathjs 15.3.0's `if (!(this instanceof X)) throw` convention.
 */
/** Build a Range owner without changing the native cache and arithmetic. */
function createCompatRangeClass(): typeof Range {
  class MathjsRange extends Range {
    constructor(...args: ConstructorParameters<typeof Range>) {
      super(...args);
      Reflect.deleteProperty(this, 'type');
      for (const key of ['_cache', '_cacheStart', '_cacheEnd', '_cacheStep']) {
        Object.defineProperty(this, key, { enumerable: false });
      }
    }

    override toJSON() {
      return compatJsonTag(super.toJSON());
    }

    override clone() {
      return MathjsRange.fromJSON(this.toJSON());
    }

    static override parse(text: string) {
      const range = super.parse(text);
      return range === null ? null : new MathjsRange(range.start, range.end, range.step);
    }

    static override fromJSON(json: Parameters<typeof Range.fromJSON>[0]) {
      return new MathjsRange(json.start, json.end, json.step);
    }
  }
  Object.defineProperty(MathjsRange, 'name', { value: Range.name });
  Object.defineProperty(MathjsRange, 'length', { value: 3 });
  const CompatRange = newOperatorGuard(MathjsRange);
  const rangePrototype = MathjsRange.prototype;
  const { clone: cloneRange, toJSON: rangeToJSON } = rangePrototype;
  Reflect.deleteProperty(rangePrototype, 'clone');
  Reflect.deleteProperty(rangePrototype, 'toJSON');
  rangePrototype.constructor = CompatRange;
  for (const [name, value] of [
    ['type', 'Range'],
    ['isRange', true],
    ['clone', cloneRange],
    ...['size', 'min', 'max', 'forEach', 'map', 'toArray', 'valueOf', 'format', 'toString'].map(
      (key) => [key, Reflect.get(Range.prototype, key)] as const
    ),
    ['toJSON', rangeToJSON],
  ] as const) {
    Object.defineProperty(rangePrototype, name, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return CompatRange;
}

const CompatSpa = wrapCompatSpa(
  constructors.Spa,
  compatMatrixConstructors.FibonacciHeap as typeof constructors.FibonacciHeap
);

/** MathJS declares its index token without required members. */
export interface CompatIndexToken {}

type IndexFunction = ((...ranges: unknown[]) => CompatIndexToken) &
  typeof import('@danielsimonjr/mathts-functions').index;
const createIndex = factory_compatBridge.compatFactoryExports().createIndex;
const indexTyped = createTyped({
  BigNumber: CompatBigNumber,
  Complex: CompatComplex,
  DenseMatrix: compatMatrixConstructors.DenseMatrix,
  Fraction: mathjsFractionClass,
}) as Parameters<typeof createIndex>[0]['typed'];

/** Give each full instance its own Range, Index and index dispatcher. */
export function createCompatCollectionSymbols(
  ImmutableDenseMatrix = compatMatrixConstructors.ImmutableDenseMatrix,
  rangeOwner?: typeof Range
): {
  Range: typeof Range;
  Index: IndexClass;
  index: IndexFunction;
} {
  const Index = wrapCompatIndexClass(constructors.Index, ImmutableDenseMatrix);
  return {
    Range: rangeOwner ?? createCompatRangeClass(),
    Index,
    index: createIndex({ typed: indexTyped, Index }) as IndexFunction,
  };
}

const collections = createCompatCollectionSymbols();
export const compatIndex: IndexFunction = collections.index;

type FractionPartResult = {
  (value: number | BigNumber | bigint | mathjsFractionClass): bigint;
  (values: MathArray<MathScalarType>): MathArray<bigint>;
  (values: CollectionMatrix<MathScalarType>): CollectionMatrix<bigint>;
} & typeof num;

type NativeCompatSymbols = {
  index: typeof compatIndex;
  Help: typeof Help;
  ResultSet: CompatResultSetClass;
  BigNumber: InstanceBigNumberCtor;
  Complex: MathjsComplexConstructor;
  Fraction: MathjsFractionConstructor;
  Unit: typeof factory_compatBridge.constructors.Unit & {
    fromJSON(
      json: Pick<UnitJSON, 'value' | 'unit'> & Partial<Pick<UnitJSON, 'fixPrefix' | 'skipSimp'>>
    ): ReturnType<typeof factory_compatBridge.constructors.Unit.fromJSON>;
  };
  Range: typeof Range;
  Matrix: typeof compatMatrixConstructors.Matrix;
  DimensionError: typeof DimensionError;
  IndexError: typeof IndexError;
  factory: typeof factory_compatBridge.factory;
  PI: number;
  E: number;
  false: false;
  true: true;
  null: null;
  version: string;
  num: FractionPartResult;
  den: FractionPartResult;
  isDenseMatrix(value: unknown): boolean;
  isSparseMatrix(value: unknown): boolean;
  isCollection(value: unknown): boolean;
  isObjectWrappingMap: typeof isObjectWrappingMap;
};

const checkNames = [
  'isArray',
  'isString',
  'isBoolean',
  'isNull',
  'isUndefined',
  'isUnit',
  'isBigInt',
  'isFunction',
  'isObject',
  'isDate',
  'isRegExp',
  'isMap',
  'isRange',
  'isChain',
  'isHelp',
  'isResultSet',
  'isIndex',
  'isPartitionedMap',
  'isNode',
  'isAccessorNode',
  'isArrayNode',
  'isAssignmentNode',
  'isBlockNode',
  'isConditionalNode',
  'isConstantNode',
  'isFunctionAssignmentNode',
  'isFunctionNode',
  'isIndexNode',
  'isObjectNode',
  'isOperatorNode',
  'isParenthesisNode',
  'isRangeNode',
  'isRelationalNode',
  'isSymbolNode',
] as const;

type CompatNodeChecks = {
  [K in keyof CompoundNodeConstructors as `is${K}`]: (
    value: unknown
  ) => value is InstanceType<CompoundNodeConstructors[K]>;
} & {
  isNode(value: unknown): value is MathNode;
  isArrayNode(value: unknown): value is CompatArrayNode;
  isSymbolNode(value: unknown): value is CompatSymbolNode;
  isParenthesisNode(value: unknown): value is CompatParenthesisNode;
  isRangeNode(value: unknown): value is CompatRangeNode;
  isFunctionNode(value: unknown): value is CompatFunctionNode;
  isRelationalNode(value: unknown): value is CompatRelationalNode;
};

type CompatChecks = Pick<
  typeof factory_compatBridge.checks,
  Exclude<(typeof checkNames)[number], keyof CompatNodeChecks | 'isResultSet' | 'isHelp'>
> &
  CompatNodeChecks & {
    isHelp(value: unknown): value is InstanceType<typeof Help>;
    isResultSet(value: unknown): value is { entries: unknown[]; valueOf(): unknown[] };
  };

const compatChecks = Object.fromEntries(
  checkNames.map((name) => [name, checks[name]])
) as CompatChecks;

type FactoryConstructors = typeof factory_compatBridge.constructors;
type FallbackClassName = 'SymbolNode' | 'FunctionNode';
type FallbackNodeClass<C extends FallbackClassName, K extends keyof FactoryConstructors[C]> = Omit<
  FactoryConstructors[C],
  K
> & {
  new (
    ...args: ConstructorParameters<FactoryConstructors[C]>
  ): InstanceType<FactoryConstructors[C]>;
} & Record<K, (name: string) => unknown>;

type FactoryConstructorSurfaces = Omit<
  FactoryConstructors,
  keyof CompoundNodeConstructors | FallbackClassName | 'ResultSet'
> & {
  SymbolNode: FallbackNodeClass<'SymbolNode', 'onUndefinedSymbol'>;
  FunctionNode: FallbackNodeClass<'FunctionNode', 'onUndefinedFunction'>;
} & {
  [K in keyof CompoundNodeConstructors]: Pick<FactoryConstructors[K], keyof FactoryConstructors[K]>;
};

/** Mathjs host API names that are independent of a particular instance. */
export const instanceSymbols: TypedNodeConstructors &
  FactoryConstructorSurfaces &
  NativeCompatSymbols &
  CompatChecks = {
  ...(constructors as typeof constructors & TypedNodeConstructors),
  Matrix,
  DenseMatrix: compatMatrixConstructors.DenseMatrix as typeof constructors.DenseMatrix,
  SparseMatrix: compatMatrixConstructors.SparseMatrix as typeof constructors.SparseMatrix,
  ImmutableDenseMatrix:
    compatMatrixConstructors.ImmutableDenseMatrix as typeof constructors.ImmutableDenseMatrix,
  FibonacciHeap: compatMatrixConstructors.FibonacciHeap as typeof constructors.FibonacciHeap,
  Help,
  Index: collections.Index,
  index: compatIndex,
  Spa: CompatSpa,
  ArgumentsError: CompatArgumentsError,
  // Use the same constructors whose values are returned by the compatibility functions.
  BigNumber: CompatBigNumber,
  Complex: CompatComplex,
  Fraction: mathjsFractionClass,
  Range: collections.Range,
  ResultSet: CompatResultSet,
  DimensionError: CompatDimensionError,
  IndexError: CompatIndexError,
  factory,
  PI: Math.PI,
  E: Math.E,
  false: false,
  true: true,
  null: null,
  version: MATHJS_PARITY_VERSION,
  num: num as FractionPartResult,
  den: den as FractionPartResult,
  ...compatChecks,
  isDenseMatrix: (value: unknown) => isDenseMatrix(value) || checks.isDenseMatrix(value),
  isSparseMatrix: (value: unknown) => isSparseMatrix(value) || checks.isSparseMatrix(value),
  isCollection: (value: unknown) =>
    checks.isArray(value) ||
    checks.isMatrix(value) ||
    value instanceof compatMatrixConstructors.Matrix,
  isObjectWrappingMap,
};
