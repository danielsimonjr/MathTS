import { HermiteDecomposition, SmithDecomposition } from '@danielsimonjr/mathts-matrix';
import type { SimplicialComplex } from './complex.js';
import { simplicialChains, type FiniteChains } from './homology.js';

/** Matrix on integral generators. An order of zero denotes an infinite cyclic factor. */
export interface InducedMap {
  readonly sourceOrders: readonly bigint[];
  readonly targetOrders: readonly bigint[];
  readonly matrix: readonly (readonly bigint[])[];
}

type Matrix = readonly (readonly bigint[])[];
function array(n: number, m: number, entry: (i: number, j: number) => bigint): bigint[][] {
  return Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => entry(i, j)));
}
function unit(n: number): bigint[][] {
  return array(n, n, (i, j) => (i === j ? 1n : 0n));
}
function product(a: Matrix, b: Matrix): bigint[][] {
  return array(a.length, b[0]?.length ?? 0, (i, j) =>
    a[i].reduce((s, v, k) => s + v * b[k][j], 0n)
  );
}
function transpose(a: Matrix, columns: number): bigint[][] {
  return array(columns, a.length, (i, j) => a[j][i]);
}

/** Lift cyclic generators to cycles, and project a cycle onto the same generators. */
function generators(chains: FiniteChains, k: number, dual: boolean) {
  const n = chains[k]?.columns ?? 0;
  const outgoing = chains[k]?.matrix ?? [];
  const incoming = chains[k + 1]?.matrix ?? array(n, 0, () => 0n);
  const d = dual ? transpose(incoming, chains[k + 1]?.columns ?? 0) : outgoing;
  const b = dual ? transpose(outgoing, n) : incoming;
  if (!n) return { orders: [], lift: [], project: [] };
  const { S, V } = d.length ? SmithDecomposition(d) : { S: [], V: unit(n) };
  const rank = S.filter((row, i) => row[i]).length;
  const cycles = V.map((row) => row.slice(rank));
  // The Hermite form of any unimodular matrix is I, so its left
  // transformation gives the inverse without any rational arithmetic.
  const coordinates = HermiteDecomposition(V).U.slice(rank);
  if (rank === n) return { orders: [], lift: cycles, project: [] };
  const boundary = product(coordinates, b);
  const { U, S: relations } = boundary[0].length
    ? SmithDecomposition(boundary)
    : { U: unit(n - rank), S: [] };
  const lift = product(cycles, HermiteDecomposition(U).U);
  const project = product(U, coordinates);
  const keep = project.map((_, i) => i).filter((i) => relations[i]?.[i] !== 1n);
  return {
    orders: keep.map((i) => relations[i]?.[i] ?? 0n),
    lift: lift.map((row) => keep.map((i) => row[i])),
    project: keep.map((i) => project[i]),
  };
}

function induced(
  source: SimplicialComplex,
  target: SimplicialComplex,
  map: (vertex: number) => number,
  k: number,
  dual: boolean
): InducedMap {
  if (!Number.isInteger(k) || k < 0) throw new RangeError('Expected a nonnegative degree');
  const a = simplicialChains(source),
    b = simplicialChains(target);
  const images = new Map((source.levels[0] ?? []).map(([v]) => [v, map(v)]));
  const positions = target.levels.map((level) => new Map(level.map((f, i) => [f.join(), i])));
  const rows = b[k]?.columns ?? 0,
    cols = a[k]?.columns ?? 0;
  const matrix = array(rows, cols, () => 0n);
  for (const [d, level] of source.levels.entries())
    for (const [j, face] of level.entries()) {
      const mapped = face.map((v) => images.get(v)!);
      const simplex = [...new Set(mapped)].sort((x, y) => x - y);
      const i = positions[simplex.length - 1]?.get(simplex.join());
      if (i === undefined || simplex.some((x) => !Number.isSafeInteger(x)))
        throw new RangeError('Vertex map does not send faces to faces');
      if (d !== k || mapped.length !== simplex.length) continue;
      let sign = 1n;
      for (let x = 0; x < mapped.length; x++)
        for (let y = 0; y < x; y++) if (mapped[y] > mapped[x]) sign = -sign;
      matrix[i][j] = sign;
    }
  const domain = generators(dual ? b : a, k, dual),
    codomain = generators(dual ? a : b, k, dual);
  const f = dual ? transpose(matrix, cols) : matrix;
  const projected = product(codomain.project, product(f, domain.lift));
  return {
    sourceOrders: domain.orders,
    targetOrders: codomain.orders,
    matrix: projected.map((row, i) => {
      const m = codomain.orders[i];
      return m ? row.map((x) => ((x % m) + m) % m) : row;
    }),
  };
}

/** Push integral homology of the source to that of the target by a simplicial vertex map. */
export function inducedHomologyMap(
  source: SimplicialComplex,
  target: SimplicialComplex,
  map: (vertex: number) => number,
  degree: number
): InducedMap {
  return induced(source, target, map, degree, false);
}

/** Pull integral cohomology of the target back to the source by a simplicial vertex map. */
export function inducedCohomologyMap(
  source: SimplicialComplex,
  target: SimplicialComplex,
  map: (vertex: number) => number,
  degree: number
): InducedMap {
  return induced(source, target, map, degree, true);
}
