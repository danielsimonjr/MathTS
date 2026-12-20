/**
 * mathjs 15.3.0 `matrix` / `sparse` factory arity and overload routing (#1785).
 */

import { isUnit } from '@danielsimonjr/mathts-core';
import { withCompatErrors } from '../errors/error-mapping.js';
import { hasSparseArrayCells } from './sparse-structural-zero.js';
import {
  setFunctionMetadata,
  withLazyTypedSurface,
  withTypedSurface,
} from '../function-metadata.js';
import { clone } from '@danielsimonjr/mathts-core/internal';
import {
  numeric,
  type BridgeMatrix,
  type sparse as FactorySparse,
} from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import type {
  CollectionMatrix,
  CompatMatrixFactory,
  MathCollection,
  MathScalarType,
  MatrixStorageFormat,
} from '../types/collection-types.js';
import {
  SparseMatrix as NativeSparseMatrix,
  isDenseMatrix,
  isSparseMatrix,
  type DenseMatrix as NativeDenseInstance,
  type SparseMatrix as NativeSparseInstance,
} from '@danielsimonjr/mathts-matrix';
import {
  installCompatTypedErrors,
  isCompatIdentifierValue,
  type TypedRegistryLike,
} from '../errors/typed-errors.js';
import { isCompatWrappedMatrix } from './compat-matrix-ownership.js';
import {
  promoteToCompatMatrix,
  readMatrixDatatype,
  stampMatrixDatatype,
  type CompatMatrixCtors,
} from './compat-matrix-promotion.js';

function promoteMatrix(value: unknown, ctors: CompatMatrixCtors, datatype?: string): unknown {
  const out = promoteToCompatMatrix(value, ctors);
  const dt = datatype ?? readMatrixDatatype(value);
  if (dt !== undefined) stampMatrixDatatype(out, dt);
  return out;
}

type MatrixFn = (...args: unknown[]) => unknown;
type SparseFn = (...args: unknown[]) => unknown;

function typeName(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (Array.isArray(value)) return 'Array';
  return (value as { constructor?: { name?: string } }).constructor?.name ?? typeof value;
}

function isCompatMatrixValue(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  if ((value as { isMatrix?: boolean }).isMatrix === true) return true;
  return isDenseMatrix(value) || isSparseMatrix(value);
}

function isNativeMathtsMatrix(value: unknown): boolean {
  return (isDenseMatrix(value) || isSparseMatrix(value)) && !isCompatWrappedMatrix(value);
}

function convertNativeMatrixFormat(
  data: unknown,
  parsed: 'sparse' | 'dense' | undefined,
  ctors: CompatMatrixCtors
): unknown {
  if (isSparseMatrix(data)) {
    if (parsed === undefined || parsed === 'sparse') return data;
    return (data as NativeSparseInstance).toDense();
  }
  if (isDenseMatrix(data)) {
    if (parsed === undefined || parsed === 'dense') return data;
    if (parsed === 'sparse') {
      return promoteMatrix(NativeSparseMatrix.fromDense(data as NativeDenseInstance), ctors);
    }
  }
  return data;
}

function validateSparseDatatype(datatype: string | undefined): void {
  if (datatype !== undefined && datatype !== 'Complex') numeric(0, datatype);
}

function matrixFormat(format: unknown): 'sparse' | 'dense' | undefined {
  if (format === undefined) return undefined;
  if (typeof format !== 'string' && typeof format !== 'boolean') {
    throw new TypeError(
      'Unexpected type of argument in function matrix (expected: string or boolean, actual: ' +
        typeName(format) +
        ', index: 1)'
    );
  }
  const name = String(format);
  if (name === 'sparse') return 'sparse';
  if (name === 'dense' || name === 'default') return 'dense';
  throw new TypeError('Unknown matrix type ' + JSON.stringify(name) + '.');
}

function rejectInvalidMatrixArg(value: unknown): void {
  // The native bridge accepts explicit dense or CSC storage descriptors.
  const invalidObject =
    typeof value === 'object' &&
    value?.constructor === Object &&
    !isCompatMatrixValue(value) &&
    !('data' in value || 'index' in value || '_index' in value);
  if (invalidObject || value instanceof Date || isUnit(value)) {
    const actual = invalidObject ? 'Object' : typeName(value);
    throw new TypeError(
      `Unexpected type of argument in function matrix (expected: string or Array or Matrix or boolean, actual: ${actual}, index: 0)`
    );
  }
}

let matrixArgumentDiagnostic: MatrixFn | undefined;

function createMatrixTyped(construct: MatrixFn = () => undefined): MatrixFn {
  const typed = factory_compatBridge.createCompatTyped();
  typed.addTypes([{ name: 'identifier', test: isCompatIdentifierValue }], 'string');
  typed.addConversion({ from: 'boolean', to: 'string', convert: String }, { override: true });
  installCompatTypedErrors(typed as typeof typed & TypedRegistryLike);
  const fromData = (data: unknown, format: unknown, datatype: unknown) =>
    construct(data, format, datatype);
  const fromOne = (data: unknown) => construct(data);
  return typed('matrix', {
    '': () => construct(),
    string: fromOne,
    'string, string': (format: string, datatype: string) => construct(format, datatype),
    Array: fromOne,
    Matrix: (data: { storage(): string }) => fromData(data, data.storage(), undefined),
    'Array | Matrix, string': fromData,
    'Array | Matrix, string, string': fromData,
  });
}

/** Expose typed calls through the same tolerance-scoped matrix constructor. */
export function withMatrixConstructorSignatures<T extends (...args: never[]) => unknown>(
  construct: T
): T {
  const matrix = setFunctionMetadata(
    withCompatErrors(construct.bind(undefined) as T),
    'name',
    'matrix'
  );
  let typed: MatrixFn | undefined;
  return withLazyTypedSurface(
    matrix,
    () =>
      (typed ??= createMatrixTyped((...args: unknown[]) => Reflect.apply(matrix, undefined, args)))
  );
}

/**
 * Route `matrix()` calls like mathjs typed dispatch (empty / format-only / data / clone).
 */
export function createCompatMatrixFactory(
  factoryMatrix: MatrixFn,
  ctors: CompatMatrixCtors
): CompatMatrixFactory {
  const { DenseMatrix, SparseMatrix } = ctors;
  function compatMatrix(format?: MatrixStorageFormat): CollectionMatrix;
  function compatMatrix<T extends MathScalarType>(
    data: MathCollection<T>,
    format?: MatrixStorageFormat
  ): CollectionMatrix<T>;
  function compatMatrix(data?: unknown, format?: string, datatype?: string): BridgeMatrix;
  function compatMatrix(...args: unknown[]): unknown {
    const data = args[0];
    const format = args[1];
    const datatype = typeof args[2] === 'string' ? args[2] : undefined;
    if (args.length > 3) {
      return (matrixArgumentDiagnostic ??= createMatrixTyped())(...args);
    }
    if (args.length === 0) {
      return promoteMatrix(new DenseMatrix([]), ctors);
    }
    if (
      (args.length === 1 || (args.length === 2 && typeof format === 'string')) &&
      (data === 'dense' || data === 'sparse' || data === 'default')
    ) {
      const Matrix = data === 'sparse' ? SparseMatrix : DenseMatrix;
      const emptyDatatype = typeof format === 'string' ? format : undefined;
      if (data === 'sparse') validateSparseDatatype(emptyDatatype);
      return promoteMatrix(new Matrix([], emptyDatatype), ctors, emptyDatatype);
    }
    if (args.length === 1 && isCompatMatrixValue(data)) {
      if (isNativeMathtsMatrix(data)) return data;
      if (isCompatWrappedMatrix(data)) return (data as { clone(): unknown }).clone();
    }
    rejectInvalidMatrixArg(data);
    if (isCompatMatrixValue(data) && args.length === 2) {
      if (format === undefined && (isCompatWrappedMatrix(data) || isNativeMathtsMatrix(data))) {
        return data;
      }
      const parsed = matrixFormat(format);
      if (isNativeMathtsMatrix(data)) {
        return convertNativeMatrixFormat(data, parsed, ctors);
      }
      const storage = (data as { storage?: () => string }).storage?.();
      const dt = readMatrixDatatype(data);
      const arr = clone((data as { toArray(): unknown }).toArray());
      const size = clone((data as { size(): number[] }).size());
      const Matrix =
        parsed === 'sparse' || (parsed === undefined && storage === 'sparse')
          ? SparseMatrix
          : DenseMatrix;
      if (Matrix === SparseMatrix && size.length > 2) {
        return promoteMatrix(new SparseMatrix(data, dt), ctors, dt);
      }
      return promoteMatrix(new Matrix({ data: arr, size }, dt), ctors, dt);
    }
    if (
      format === 'sparse' &&
      (hasSparseArrayCells(data) ||
        (datatype !== undefined && (Array.isArray(data) || isCompatMatrixValue(data))))
    ) {
      validateSparseDatatype(datatype);
      return promoteMatrix(new SparseMatrix(data, datatype), ctors, datatype);
    }
    if (datatype !== undefined) {
      return promoteMatrix(factoryMatrix(data, format, datatype), ctors, datatype);
    }
    return promoteMatrix(factoryMatrix(data, format), ctors);
  }
  return compatMatrix;
}

/**
 * Route `sparse()` calls like mathjs typed dispatch.
 */
export function createCompatSparseFactory(
  factorySparse: SparseFn,
  ctors: CompatMatrixCtors
): typeof FactorySparse {
  const { SparseMatrix } = ctors;
  const typed = /* #__PURE__ */ factory_compatBridge.createCompatTyped();
  typed.addTypes([{ name: 'identifier', test: isCompatIdentifierValue }], 'string');
  installCompatTypedErrors(typed as typeof typed & TypedRegistryLike);
  typed.addConversion({ from: 'boolean', to: 'string', convert: String }, { override: true });

  function fromData(data: unknown, datatype?: string): unknown {
    validateSparseDatatype(datatype);
    if (isCompatMatrixValue(data)) {
      const dt = datatype ?? readMatrixDatatype(data);
      return promoteMatrix(new SparseMatrix(data, dt), ctors, dt);
    }
    if (Array.isArray(data) && (datatype !== undefined || hasSparseArrayCells(data))) {
      return promoteMatrix(new SparseMatrix(data, datatype), ctors, datatype);
    }
    if (datatype !== undefined) {
      return promoteMatrix(factorySparse(data, datatype), ctors, datatype);
    }
    return promoteMatrix(factorySparse(data), ctors);
  }

  const impl = typed('sparse', {
    '': () => fromData([]),
    string: (datatype: string) => fromData([], datatype),
    'Array | Matrix': fromData,
    'Array | Matrix, string': fromData,
  });

  function sparse(
    data: NativeDenseInstance | NativeSparseInstance,
    datatype?: undefined
  ): NativeSparseInstance;
  function sparse(data?: unknown, datatype?: string): BridgeMatrix;
  function sparse(...args: unknown[]): unknown {
    return Reflect.apply(impl, undefined, args);
  }
  return withTypedSurface(sparse, impl);
}
