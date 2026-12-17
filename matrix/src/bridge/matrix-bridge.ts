/**
 * Matrix Compatibility Bridge
 *
 * Wraps the native MathTS DenseMatrix (Float64Array-backed) with the interface
 * that the activated mathjs-derived factory functions expect:
 *   ._data, ._size, .storage(), .datatype(), .valueOf(), .size(),
 *   .get(), .set(), .map(), .forEach(), .clone(), .subset(), .create()
 *
 * This enables ~89 dormant factory functions to operate on matrices without
 * rewriting each one.
 */

export { BridgeDenseMatrix, denseOfSize } from './dense-bridge.js';
export { BridgeSparseMatrix, isStructuralZero, sparseOfSize } from './sparse-bridge.js';
export { boxedOfNative, createMatrixBridge, factoryMatrix } from './matrix-factory.js';
