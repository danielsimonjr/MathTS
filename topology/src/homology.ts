import { integerModuleMap, type AbelianInvariants } from '@danielsimonjr/mathts-algebra';
import { cancelSimplices } from './reduction.js';
import { boundaryFaces, type Simplex, type SimplicialComplex } from './complex.js';

/** A differential from a free module on columns to one on rows. */
export interface ChainMap {
  readonly columns: number;
  readonly matrix: readonly (readonly bigint[])[];
}

/** Ordered by degree starting with the map to the zero group in degree -1. */
export type FiniteChains = readonly ChainMap[];
/** Integer, rational, or prime-field coefficients. */
export type Coefficients = 'Z' | 'Q' | number;

/** Build oriented simplicial boundary matrices, optionally quotienting by a subcomplex. */
export function simplicialChains(
  complex: SimplicialComplex,
  relative?: SimplicialComplex
): FiniteChains {
  const skip = new Set(relative?.levels.flat().map((f) => f.join()));
  let rows = new Map<string, number>();
  const result = complex.levels.map((level) => {
    const keep = level.filter((f) => !skip.delete(f.join()));
    if (keep.length > 128) throw new RangeError('Chain rank exceeds 128');
    const matrix = Array.from({ length: rows.size }, () => Array<bigint>(keep.length).fill(0n));
    keep.forEach((face: Simplex, j) =>
      boundaryFaces(face).forEach((facet, i) => {
        const row = rows.get(facet.join());
        if (row !== undefined) matrix[row][j] = i % 2 ? -1n : 1n;
      })
    );
    rows = new Map(keep.map((f, i) => [f.join(), i]));
    return { columns: keep.length, matrix };
  });
  if (skip.size) throw new RangeError('Expected a subcomplex');
  return result;
}

/** Check sizes and d² = 0 exactly over Z or modulo a supplied prime. */
export function validateChains(chains: FiniteChains, coefficients: Coefficients = 'Z'): void {
  let modulus = 0n;
  if (typeof coefficients === 'number') {
    if (!Number.isInteger(coefficients) || coefficients < 2 || coefficients > 2147483647)
      throw new RangeError('Expected a prime up to 2^31-1');
    for (let d = 2; d * d <= coefficients; d++)
      if (coefficients % d === 0) throw new RangeError('Composite modulus');
    modulus = BigInt(coefficients);
  } else if (coefficients !== 'Z' && coefficients !== 'Q')
    throw new TypeError('Unknown coefficients');
  let prior: ChainMap = { columns: 0, matrix: [] };
  for (const { matrix, columns } of chains) {
    if (
      !Number.isInteger(columns) ||
      columns < 0 ||
      columns > 128 ||
      matrix.length !== prior.columns ||
      matrix.some((row) => row.length !== columns || row.some((v) => typeof v !== 'bigint'))
    )
      throw new RangeError('Invalid chain dimensions or entries');
    for (const row of prior.matrix)
      for (let col = 0; col < columns; col++) {
        const v = row.reduce((sum, x, i) => sum + x * matrix[i][col], 0n);
        if (modulus ? v % modulus : v) throw new RangeError('Boundary squared is nonzero');
      }
    prior = { matrix, columns };
  }
}

/**
 * Compute homology in ascending degree. The torsion in coker(d[k+1]) survives
 * in H[k] because its quotient is im(d[k]), a free abelian group.
 * Modulo p each Smith factor divisible by p drops the rank by one.
 */
export function chainHomology(
  chains: FiniteChains,
  coefficients: Coefficients = 'Z'
): AbelianInvariants[] {
  validateChains(chains, coefficients);
  const maps = chains.map(({ columns, matrix }) => {
    const {
      rank,
      cokernel: { torsion },
    } = integerModuleMap(matrix, columns);
    const drop =
      typeof coefficients === 'number'
        ? torsion.filter((t) => t % BigInt(coefficients) === 0n).length
        : 0;
    return { rank: rank - drop, torsion };
  });
  return chains.map(({ columns }, k) => ({
    freeRank: columns - maps[k].rank - (maps[k + 1]?.rank ?? 0),
    torsion: coefficients === 'Z' ? (maps[k + 1]?.torsion ?? []) : [],
  }));
}

/** Cohomology of the dual complex, in ascending degree. */
export function chainCohomology(
  chains: FiniteChains,
  coefficients: Coefficients = 'Z'
): AbelianInvariants[] {
  validateChains(chains, coefficients);
  const dual = chains.map(({ columns }, k) => {
    const next = chains[k + 1];
    return {
      columns,
      matrix: Array.from({ length: next?.columns ?? 0 }, (_, j) =>
        next.matrix.map((row) => row[j])
      ),
    };
  });
  return chainHomology(dual.reverse(), coefficients).reverse();
}

/** Unreduced simplicial homology. A number selects the prime characteristic. */
export function simplicialHomology(
  complex: SimplicialComplex,
  coefficients: Coefficients = 'Z',
  relative?: SimplicialComplex
): AbelianInvariants[] {
  return chainHomology(cancelSimplices(complex, relative), coefficients);
}
