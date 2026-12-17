import {
  arithmeticFactories,
  createOnes,
  factoryScope,
  type BridgeMatrix,
  type DenseMatrix,
  SparseMatrix,
  createKron,
  createMatrixFromFunction,
  createMatrixFromColumns,
  createMatrixFromRows,
  createCount,
  createTrace,
  acceleratedDet,
  type PublicDet,
} from '../dependencies.js';
import { type FactoryCallable, type MatrixFromVectorsCall } from './tier-01.js';

// ---------------------------------------------------------------------------
// Tier 3: matrix-dependent factories (enabled by matrix bridge)
// ---------------------------------------------------------------------------

// Simple matrix factories (no deep dependency chains)
export const factory_transpose = arithmeticFactories.transpose;

export const factory_ctranspose = arithmeticFactories.ctranspose;

export const identity = arithmeticFactories.identity;

export const zeros = arithmeticFactories.zeros;

export const ones = createOnes(factoryScope as Parameters<typeof createOnes>[0]);
factoryScope.ones = ones;

export const diag = arithmeticFactories.diag;

type KronMatrixOperand = BridgeMatrix | DenseMatrix | SparseMatrix;

export const kron = createKron(factoryScope as Parameters<typeof createKron>[0]) as FactoryCallable<
  typeof createKron,
  {
    (left: readonly unknown[], right: readonly unknown[]): unknown[];
    (
      left: readonly unknown[] | KronMatrixOperand,
      right: readonly unknown[] | KronMatrixOperand
    ): unknown[] | BridgeMatrix;
  }
>;
factoryScope.kron = kron;

export const matrixFromFunction = createMatrixFromFunction(
  factoryScope as Parameters<typeof createMatrixFromFunction>[0]
);
factoryScope.matrixFromFunction = matrixFromFunction;

export const matrixFromColumns = createMatrixFromColumns(
  factoryScope as Parameters<typeof createMatrixFromColumns>[0]
) as FactoryCallable<typeof createMatrixFromColumns, MatrixFromVectorsCall>;
factoryScope.matrixFromColumns = matrixFromColumns;

export const matrixFromRows = createMatrixFromRows(
  factoryScope as Parameters<typeof createMatrixFromRows>[0]
) as FactoryCallable<typeof createMatrixFromRows, MatrixFromVectorsCall>;
factoryScope.matrixFromRows = matrixFromRows;

export const count = createCount(factoryScope as Parameters<typeof createCount>[0]);
factoryScope.count = count;

// Factories that need tier 3 deps (add needs concat which needs isInteger which
// needs equal — too deep for now). Use try/catch for safety.

// trace needs 'add' — provide addScalar as fallback
factoryScope.add = factoryScope.addScalar;
export const trace = createTrace(factoryScope as Parameters<typeof createTrace>[0]);
factoryScope.trace = trace;

// The arithmetic package has already activated det for inv. Its
// internal use of `multiply` is scalar-only (Bareiss/LU over scalar elements),
// so binding `multiply` to `multiplyScalar` is correct for scalar-element
// matrices — full `multiply` would only add block-matrix support.
factoryScope.multiply = factoryScope.multiplyScalar;
const factoryDet = arithmeticFactories.det;
// Public `det` accelerates large numeric square matrices via native Float64Array
// LU (factory path is pure-JS over boxed number[][], ~90ms for 80×80). Falls back
// to the factory for small / non-numeric / non-square inputs. Internal factory
// consumers (e.g. inv) keep using `factoryScope.det` unchanged.
export const det = ((m: unknown) =>
  acceleratedDet(m, factoryDet as unknown as (x: unknown) => unknown)) as PublicDet;

// Arithmetic initializes reshape with its scalar integer check.
export const reshape = arithmeticFactories.reshape;
