import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  DenseMatrix,
  SparseMatrix,
  isNativeMatrix,
  isSparseMatrix as isNativeSparse,
} from '@danielsimonjr/mathts-matrix';
import {
  denseOfSize,
  sparseOfSize,
  collectionSize,
  vectorMatrixEntries,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { isMatrix } from '@danielsimonjr/mathts-core/internal';
import { factoryIsSparseMatrix as isSparseMatrix } from '@danielsimonjr/mathts-core/factory-substrate';

/** Matrix representation returned by native numerical transforms. */
export type OutputMatrix =
  DenseMatrix | SparseMatrix | ReturnType<typeof denseOfSize> | ReturnType<typeof sparseOfSize>;

/** Whether a transform operand uses boxed or matrix-package storage. */
export function matrixVector(x: unknown): x is VectorMatrix {
  return isMatrix(x) || isNativeMatrix(x);
}

/** Put transformed samples back in the input vector's orientation and storage. */
export function vectorResult(input: VectorMatrix, samples: number[]): OutputMatrix {
  const shape = collectionSize(input);
  if (shape.length === 1) return denseOfSize(samples, [samples.length]);
  const row = shape[0] === 1;
  const dims: [number, number] = row ? [1, samples.length] : [samples.length, 1];
  const data = row ? [samples] : samples.map((x) => [x]);
  return matrixResult(input, data, dims);
}

/** Build a rectangular transform result using the matrix operand's storage. */
export function matrixResult(
  input: VectorMatrix,
  data: number[][],
  dims: [number, number]
): OutputMatrix {
  if (isNativeMatrix(input)) {
    const dense =
      dims[0] && dims[1] ? DenseMatrix.fromArray(data) : DenseMatrix.zeros(dims[0], dims[1]);
    return isNativeSparse(input) ? SparseMatrix.fromDense(dense) : dense;
  }
  return isSparseMatrix(input) ? sparseOfSize(data, dims) : denseOfSize(data, dims);
}

function copyTypedMetadata<T extends object>(target: T, typed: object): T {
  for (const key of Object.getOwnPropertyNames(typed)) {
    if (key === 'length' || key === 'name' || key === 'prototype') continue;
    const descriptor = Object.getOwnPropertyDescriptor(typed, key);
    if (descriptor !== undefined) Object.defineProperty(target, key, descriptor);
  }
  return target;
}

/** Dispatch sample vectors to the Array kernel and preserve storage for a sequence of output samples.
 * Structured spectra and scalar measurements retain their kernel result type.
 */
export function signalVectorFunction<
  Input extends readonly number[] | Float64Array,
  Args extends unknown[],
  Result,
>(
  name: string,
  signatures: string[],
  kernel: ((samples: Input, ...args: Args) => Result) &
    ((samples: number[], ...args: Args) => Result)
) {
  const run = (input: Input | VectorMatrix, ...args: Args) => {
    if (!matrixVector(input)) return kernel(input, ...args);
    const value = kernel(vectorMatrixEntries(name, input) as number[], ...args);
    return Array.isArray(value) ? vectorResult(input, value) : value;
  };
  const typed = mathTyped(
    name,
    Object.fromEntries(signatures.map((signature) => [signature, run]))
  );
  function signal(samples: Input, ...args: Args): Result;
  function signal(
    samples: VectorMatrix,
    ...args: Args
  ): Result extends number[] ? OutputMatrix : Result;
  function signal(samples: Input | VectorMatrix, ...args: Args): unknown {
    return typed(samples, ...args);
  }
  return copyTypedMetadata(signal, typed);
}
type Unary<Extra extends (number | string)[]> = (a: number[], ...extra: Extra) => number[];
type Binary<Extra extends number[]> = (a: number[], b: number[], ...extra: Extra) => number[];

/** A typed public transform uses the existing array kernel for each vector representation. */
export function unaryVectorTransform<
  Extra extends (number | string)[],
  Kernel extends Unary<Extra>,
>(
  name: string,
  kernel: Unary<Extra> & Kernel,
  ...parameters: { [K in keyof Extra]: Extra[K] extends number ? 'number' : 'string' }
) {
  const typed = mathTyped(name, {
    [['any', ...parameters].join(', ')]: (a: number[] | VectorMatrix, ...extra: Extra) =>
      matrixVector(a)
        ? vectorResult(a, kernel(vectorMatrixEntries(name, a) as number[], ...extra))
        : kernel(a, ...extra),
  });
  function unary(a: number[], ...extra: Extra): number[];
  function unary(a: VectorMatrix, ...extra: Extra): OutputMatrix;
  function unary(a: number[] | VectorMatrix, ...extra: Extra): unknown {
    return typed(a, ...extra);
  }
  return copyTypedMetadata(Object.assign(unary, kernel), typed);
}

/** A vector transform with one optional argument uses the kernel's default when omitted. */
export function optionalVectorTransform<Option>(
  name: string,
  optionType: 'number' | 'string' | 'Object',
  kernel: (values: readonly number[], option?: Option) => number[]
) {
  const run = (values: readonly number[] | VectorMatrix, option?: Option) =>
    matrixVector(values)
      ? vectorResult(values, kernel(vectorMatrixEntries(name, values) as number[], option))
      : kernel(values, option);
  return mathTyped(name, {
    any: run,
    ['any, ' + optionType + ' | undefined']: run,
  }) as typeof kernel & ((values: VectorMatrix, option?: Option) => OutputMatrix);
}

/** A binary vector transform takes its result kind from the first matrix operand. */
export function binaryVectorTransform<Extra extends number[], Kernel extends Binary<Extra>>(
  name: string,
  kernel: Binary<Extra> & Kernel,
  ...parameters: { [K in keyof Extra]: 'number' }
) {
  const typed = mathTyped(name, {
    [['any', 'any', ...parameters].join(', ')]: (
      a: number[] | VectorMatrix,
      b: number[] | VectorMatrix,
      ...extra: Extra
    ) => {
      const left = matrixVector(a);
      const right = matrixVector(b);
      const samples = kernel(
        left ? (vectorMatrixEntries(name, a) as number[]) : a,
        right ? (vectorMatrixEntries(name, b) as number[]) : b,
        ...extra
      );
      if (left) return vectorResult(a, samples);
      return right ? vectorResult(b, samples) : samples;
    },
  });
  function binary(a: Parameters<Kernel>[0], b: Parameters<Kernel>[1], ...extra: Extra): number[];
  function binary(
    a: VectorMatrix,
    b: Parameters<Kernel>[1] | VectorMatrix,
    ...extra: Extra
  ): OutputMatrix;
  function binary(a: Parameters<Kernel>[0], b: VectorMatrix, ...extra: Extra): OutputMatrix;
  function binary(
    a: Parameters<Kernel>[0] | VectorMatrix,
    b: Parameters<Kernel>[1] | VectorMatrix,
    ...extra: Extra
  ): unknown {
    return typed(a, b, ...extra);
  }
  return copyTypedMetadata(Object.assign(binary, kernel), typed);
}
