import { HermiteReduce, SmithDecomposition } from '@danielsimonjr/mathts-matrix';

/** Direct sum of free copies of Z and finite cyclic factors of the indicated orders. */
export interface AbelianInvariants {
  readonly freeRank: number;
  readonly torsion: readonly bigint[];
}

/** Integer column map A, with each basis vector listed separately. */
export interface IntegerModuleMap {
  readonly rank: number;
  readonly kernelBasis: readonly (readonly bigint[])[];
  readonly imageBasis: readonly (readonly bigint[])[];
  readonly cokernel: AbelianInvariants;
}

/**
 * Describe A: Z^n -> Z^m. Smith gives the null columns of V via UAV=S.
 * The nonzero Hermite rows of the transpose generate the original column lattice.
 * Give sourceRank explicitly to describe a zero-row matrix with n nonzero.
 */
export function integerModuleMap(
  matrix: readonly (readonly (bigint | number)[])[],
  sourceRank = matrix[0]?.length ?? 0
): IntegerModuleMap {
  const m = matrix.length;
  if (
    !Number.isInteger(sourceRank) ||
    sourceRank < 0 ||
    sourceRank > 128 ||
    m > 128 ||
    matrix.some((row) => row.length !== sourceRank)
  )
    throw new RangeError('Expected a rectangular integer matrix up to 128 by 128');
  if (!m || !sourceRank) {
    const kernelBasis = Array.from({ length: sourceRank }, (_, i) =>
      Array.from({ length: sourceRank }, (_, j) => (i === j ? 1n : 0n))
    );
    return { rank: 0, kernelBasis, imageBasis: [], cokernel: { freeRank: m, torsion: [] } };
  }
  const { S, V } = SmithDecomposition(matrix);
  const diagonal = S.flatMap((row, i) => (row[i] ? [row[i]] : []));
  const rank = diagonal.length;
  const kernelBasis = Array.from({ length: sourceRank - rank }, (_, j) =>
    V.map((row) => row[j + rank])
  );
  const transpose = Array.from({ length: sourceRank }, (_, i) => matrix.map((row) => row[i]));
  const imageBasis = HermiteReduce(transpose).filter((row) => row.some((x) => x !== 0n));
  return {
    rank,
    kernelBasis,
    imageBasis,
    cokernel: { freeRank: m - rank, torsion: diagonal.filter((x) => x > 1n) },
  };
}
