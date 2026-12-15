import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../matrix-functions/acceleration/native-matrix-rows.js';
import { matrixVector, matrixResult, type OutputMatrix } from '../shared/vector-transform.js';
import type { VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';

/** A graph statistic has one numeric result for each row of the adjacency matrix. */
export function vertexStatistic<P extends unknown[]>(
  name: string,
  signatures: string[],
  compute: (adj: number[][], ...args: P) => number[]
) {
  const solve = (input: NativeMatrixInput<number[][]>, ...args: P) => {
    const result = compute(nativeMatrixRows(input), ...args);
    return matrixVector(input)
      ? matrixResult(
          input,
          result.map((x) => [x]),
          [result.length, 1]
        )
      : result;
  };
  return mathTyped(name, Object.fromEntries(signatures.map((signature) => [signature, solve]))) as {
    (input: number[][], ...args: P): number[];
    (input: VectorMatrix, ...args: P): OutputMatrix;
  };
}
