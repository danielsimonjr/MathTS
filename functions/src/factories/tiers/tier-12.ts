import {
  createUnitClass,
  factoryScope,
  createFibonacciHeapClass,
  createImmutableDenseMatrixClass,
  add,
  multiply,
  createPinv,
  createCumSum,
  arithmeticFactories,
  createDivide,
  type CoreUnit,
  type MathNode,
  type BridgeMatrix,
  type DenseMatrix,
  SparseMatrix,
  createIfft,
  type CoreComplex,
  createIndexClass,
  createChain,
  createCreateUnit,
  createUnitFunction,
} from '../dependencies.js';
import { type FactoryCallable, type ScalarValue } from './tier-01.js';

// ---------------------------------------------------------------------------
// Tier 12: subtract, divide, and dependent types
// ---------------------------------------------------------------------------

// Need type constructors for downstream factories
const _Unit = createUnitClass(factoryScope as Parameters<typeof createUnitClass>[0]);
factoryScope.Unit = _Unit;

const _FibonacciHeap: ReturnType<typeof createFibonacciHeapClass> = createFibonacciHeapClass(
  factoryScope as Parameters<typeof createFibonacciHeapClass>[0]
);
factoryScope.FibonacciHeap = _FibonacciHeap;

const _ImmutableDenseMatrix: ReturnType<typeof createImmutableDenseMatrixClass> =
  createImmutableDenseMatrixClass(
    factoryScope as Parameters<typeof createImmutableDenseMatrixClass>[0]
  );
factoryScope.ImmutableDenseMatrix = _ImmutableDenseMatrix;

// Upgrade add/multiply from scalar stubs to full typed implementations
factoryScope.add = add;
factoryScope.multiply = multiply;

// pinv: the typed/ layer owns the public `pinv` export (Slice 5.2). Keep the factory
// internal so the factoryScope wiring still works. It is created after add and multiply
// are upgraded: it calls them on an Array or a matrix, and a scalar stub throws there
// (`divide(scalar, matrix)` failed with "Class constructor Complex ..." and then with
// "Unexpected type of argument in function addScalar").
const pinv_factory = createPinv(factoryScope as Parameters<typeof createPinv>[0]);
factoryScope.pinv = pinv_factory;

// cumsum and pow also call add or multiply on an Array or a matrix, so they are created after
// the upgrade too. cumsum of a 2-D array and pow of a square matrix threw on the scalar stubs.
export const factory_cumsum = createCumSum(factoryScope as Parameters<typeof createCumSum>[0]);
factoryScope.cumsum = factory_cumsum;
export const factory_pow = arithmeticFactories.pow;
factoryScope.pow = factory_pow;

export const factory_subtract = arithmeticFactories.subtract;

export const factory_divide = createDivide(
  factoryScope as Parameters<typeof createDivide>[0]
) as FactoryCallable<
  typeof createDivide,
  {
    (a: number, b: number): number;
    (
      ...args: unknown[]
    ):
      | ScalarValue
      | bigint
      | CoreUnit
      | MathNode
      | unknown[]
      | BridgeMatrix
      | DenseMatrix
      | SparseMatrix;
  }
>;
factoryScope.divide = factory_divide;

export const ifft = createIfft(factoryScope as Parameters<typeof createIfft>[0]) as FactoryCallable<
  typeof createIfft,
  {
    (values: readonly (number | CoreComplex)[] | Float64Array, length?: number): CoreComplex[];
    (values: readonly (readonly (number | CoreComplex)[])[], length?: number): CoreComplex[][];
    (values: BridgeMatrix, length?: number): BridgeMatrix;
    (values: unknown, length?: number): unknown[] | BridgeMatrix;
  }
>;
factoryScope.ifft = ifft;

const _Index: ReturnType<typeof createIndexClass> = createIndexClass(
  factoryScope as Parameters<typeof createIndexClass>[0]
);
factoryScope.Index = _Index;

export const chain = createChain(factoryScope as Parameters<typeof createChain>[0]);
factoryScope.chain = chain;

export const factory_createUnit = createCreateUnit(
  factoryScope as Parameters<typeof createCreateUnit>[0]
);
factoryScope.createUnit = factory_createUnit;

export const unit = createUnitFunction(factoryScope as Parameters<typeof createUnitFunction>[0]);
factoryScope.unit = unit;

export { _FibonacciHeap, _ImmutableDenseMatrix, _Index };
