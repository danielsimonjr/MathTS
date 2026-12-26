import { Fraction } from '@danielsimonjr/mathts-core';
import { check } from './roots.js';

/** Matrix input for the finite dimensional Lie algebra calculations. */
export type LieMatrix = readonly (readonly bigint[])[];
/** Structure data computed from the matrix generators. */
export interface LieAnalysis {
  /** structure[i][j][k] is the coefficient of the kth basis vector in [i,j]. */
  structure: Fraction[][][];
  killing: Fraction[][];
  /** Dimensions of successive derived algebras, ending at zero or the first repetition. */
  derivedDimensions: number[];
  solvable: boolean;
  semisimple: boolean;
}

function size(a: LieMatrix): number {
  check(
    Array.isArray(a) &&
      a.length > 0 &&
      a.length <= 32 &&
      Array.from(a).every(
        (row) =>
          Array.isArray(row) &&
          row.length === a.length &&
          Array.from(row).every((x) => typeof x === 'bigint')
      ),
    'Expected a nonempty square bigint matrix of size at most 32'
  );
  return a.length;
}

/**
 * Return XY − YX for square integer matrices.
 * @example matrixLieBracket([[0n,1n],[0n,0n]],[[0n,0n],[1n,0n]]) // [[1n,0n],[0n,-1n]]
 */
export function matrixLieBracket(x: LieMatrix, y: LieMatrix): bigint[][] {
  const n = size(x);
  check(n === size(y), 'Matrix size mismatch');
  return x.map((row, i) =>
    row.map((_, j) => row.reduce((s, a, k) => s + a * y[k][j] - y[i][k] * x[k][j], 0n))
  );
}

const zeros = (n: number) => Array.from({ length: n }, () => new Fraction(0));

interface Pivot {
  index: number;
  vector: Fraction[];
  coefficients: Fraction[];
}

// Preserve an expansion in the original basis during elimination.
function reduce(
  rows: Pivot[],
  input: Fraction[],
  initial: Fraction[]
): { vector: Fraction[]; coefficients: Fraction[] } {
  let vector = input,
    coefficients = initial;
  for (const row of rows) {
    const s = vector[row.index];
    if (s.isZero()) continue;
    vector = vector.map((x, i) => x.sub(s.mul(row.vector[i])));
    coefficients = coefficients.map((x, i) => x.sub(s.mul(row.coefficients[i])));
  }
  return { vector, coefficients };
}

function basis(vectors: Fraction[][]): Pivot[] {
  const rows: Pivot[] = [];
  for (let i = 0; i < vectors.length; i++) {
    const e = zeros(vectors.length);
    e[i] = new Fraction(1);
    const { vector, coefficients } = reduce(rows, vectors[i], e);
    const index = vector.findIndex((x) => !x.isZero());
    if (index < 0) continue;
    const p = vector[index];
    rows.push({
      index,
      vector: vector.map((x) => x.div(p)),
      coefficients: coefficients.map((x) => x.div(p)),
    });
  }
  return rows;
}

function derived(structure: Fraction[][][]): number[] {
  const n = structure.length;
  let space = structure.map((_, i) => zeros(n).map((x, j) => (i === j ? new Fraction(1) : x)));
  const dims = [n];
  while (space.length) {
    const next: Fraction[][] = [];
    for (let i = 0; i < space.length; i++)
      for (let j = 0; j < i; j++) {
        const a = space[i],
          b = space[j];
        let result = zeros(n);
        for (let r = 0; r < n; r++)
          for (let s = 0; s < r; s++) {
            const scale = a[r].mul(b[s]).sub(a[s].mul(b[r]));
            if (!scale.isZero())
              result = result.map((x, k) => x.add(scale.mul(structure[r][s][k])));
          }
        next.push(result);
      }
    const reduced = basis(next);
    dims.push(reduced.length);
    if (reduced.length === space.length) break;
    space = reduced.map((x) => x.vector);
  }
  return dims;
}

/**
 * Compute structure constants and Killing form over Q from a linearly independent, closed matrix basis.
 * @example analyzeLieAlgebra([[[1n]]]).solvable // true
 */
export function analyzeLieAlgebra(matrices: readonly LieMatrix[]): LieAnalysis {
  check(
    Array.isArray(matrices) && matrices.length > 0 && matrices.length <= 10,
    'Expected 1 to 10 basis matrices'
  );
  const n = matrices.length;
  const width = size(matrices[0]);
  check(
    Array.from(matrices).every((a) => size(a) === width),
    'Inconsistent basis matrix dimensions'
  );
  const rows = basis(matrices.map((a) => a.flat().map((x: bigint) => new Fraction(x))));
  check(rows.length === n, 'Dependent matrix basis');
  const structure = matrices.map((x) =>
    matrices.map((y) => {
      const bracket = matrixLieBracket(x, y)
        .flat()
        .map((a) => new Fraction(a));
      const { vector, coefficients } = reduce(rows, bracket, zeros(n));
      check(
        vector.every((z) => z.isZero()),
        'Basis is not closed under brackets'
      );
      return coefficients.map((z) => z.neg());
    })
  );
  // tr(ad X ad Y) in the supplied basis, not the trace of the defining representation.
  const killing = structure.map((a) =>
    structure.map((b) => {
      let trace = new Fraction(0);
      for (let j = 0; j < n; j++)
        for (let k = 0; k < n; k++) trace = trace.add(a[j][k].mul(b[k][j]));
      return trace;
    })
  );
  const derivedDimensions = derived(structure);
  return {
    structure,
    killing,
    derivedDimensions,
    solvable: derivedDimensions.at(-1) === 0,
    semisimple: basis(killing).length === n,
  };
}
