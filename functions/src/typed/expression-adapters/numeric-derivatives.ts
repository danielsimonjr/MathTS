import type { VectorSignatures } from '../../shared/vector-transform.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  DenseMatrix,
  SparseMatrix,
  isNativeMatrix,
  isSparseMatrix as isNativeSparse,
} from '@danielsimonjr/mathts-matrix';
import { hessian as hessianArray } from '../../numeric/elementwise-and-fitting/gradient-and-hessian.js';
import { numericJacobian as jacobianArray } from '../../numeric/root-finding/numeric-jacobian.js';
import {
  denseOfSize,
  sparseOfSize,
  vectorCoordinates,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { factoryIsSparseMatrix as isSparseMatrix } from '@danielsimonjr/mathts-core/factory-substrate';

function derivativeMatrix(input: VectorMatrix, data: number[][], columns: number) {
  const shape = [data.length, columns];
  if (isNativeMatrix(input)) {
    const dense =
      data.length && columns
        ? DenseMatrix.fromArray(data)
        : DenseMatrix.zeros(data.length, columns);
    return isNativeSparse(input) ? SparseMatrix.fromDense(dense) : dense;
  }
  return isSparseMatrix(input) ? sparseOfSize(data, shape) : denseOfSize(data, shape);
}

function matrixDerivative<Field, Options>(
  name: string,
  kernel: (f: Field, point: readonly number[], options?: Options) => number[][]
) {
  function run(f: Field, point: readonly number[], options?: Options): number[][];
  function run(
    f: Field,
    point: VectorMatrix,
    options?: Options
  ): ReturnType<typeof derivativeMatrix>;
  function run(f: Field, point: readonly number[] | VectorMatrix, options?: Options) {
    if (!('toArray' in point)) return kernel(f, point, options);
    const coordinates = vectorCoordinates(name, point);
    return derivativeMatrix(point, kernel(f, coordinates, options), coordinates.length);
  }
  return mathTyped<VectorSignatures<number[][]>>(name, {
    'function, any': run,
    'function, any, any': run,
  }) as typeof run;
}

/** Finite-difference Jacobian of a vector field, preserving the starting point's storage. */
const jacobianAtPoint = matrixDerivative('numericJacobian', jacobianArray);

/** Finite-difference Hessian of a scalar field, preserving the starting point's storage. */
const hessianAtPoint = matrixDerivative('hessian', hessianArray);
export { jacobianAtPoint as numericJacobian, hessianAtPoint as hessian };
