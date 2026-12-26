import type { FiniteChains } from './homology.js';

/** Product of closed unit intervals along axes and points in all other coordinates. */
export interface GridCell {
  readonly origin: readonly number[];
  readonly axes: readonly number[];
}

/** A grid complex with all faces in increasing dimension. */
export interface CubicalComplex {
  readonly dimension: number;
  readonly levels: readonly (readonly GridCell[])[];
}

function key(cell: GridCell): string {
  return cell.origin.join() + ':' + cell.axes.join();
}

function facets(cell: GridCell, visit: (face: GridCell, coefficient: bigint) => void): void {
  for (const [i, axis] of cell.axes.entries()) {
    const axes = cell.axes.filter((x) => x !== axis);
    const origin = [...cell.origin];
    origin[axis]++;
    const sign = i % 2 ? -1n : 1n;
    visit({ origin, axes }, sign);
    visit({ origin: cell.origin, axes }, -sign);
  }
}

/**
 * Close a collection of unit pixels or voxels under faces, including shared
 * corners. Supply each occupied cell by the coordinates of its lower corner.
 */
export function cubicalComplex(occupied: readonly (readonly number[])[]): CubicalComplex {
  const dimension = occupied[0]?.length ?? 0;
  if (!occupied.length) return { dimension: 0, levels: [] };
  if (![2, 3].includes(dimension) || occupied.length > 16384)
    throw new RangeError('Expected at most 16384 pixels or voxels');
  const levels = Array.from({ length: dimension + 1 }, () => [] as GridCell[]);
  const seen = new Set<string>();
  function add(cell: GridCell): void {
    const id = key(cell);
    if (seen.has(id)) return;
    if (seen.size === 16384) throw new RangeError('Cubical complex exceeds 16384 faces');
    seen.add(id);
    levels[cell.axes.length].push(
      Object.freeze({ origin: Object.freeze(cell.origin), axes: Object.freeze(cell.axes) })
    );
    facets(cell, add);
  }
  for (const point of occupied) {
    const origin = [...point];
    if (
      origin.length !== dimension ||
      origin.some((x) => !Number.isSafeInteger(x) || !Number.isSafeInteger(x + 1))
    )
      throw new RangeError('Expected equal-length safe integer grid coordinates');
    add({ origin, axes: origin.map((_, i) => i) });
  }
  return Object.freeze({
    dimension,
    levels: Object.freeze(levels.map((level) => Object.freeze(level))),
  });
}

/** Integral cellular boundaries, with product orientation in increasing axis order. */
export function cubicalChains(complex: CubicalComplex): FiniteChains {
  let rows = new Map<string, number>();
  return complex.levels.map((level) => {
    if (level.length > 128) throw new RangeError('Chain rank exceeds 128');
    const matrix = Array.from({ length: rows.size }, () => Array<bigint>(level.length).fill(0n));
    level.forEach((cell, j) =>
      facets(cell, (face, sign) => {
        const i = rows.get(key(face));
        if (i === undefined) throw new RangeError('Missing cubical face');
        matrix[i][j] = sign;
      })
    );
    rows = new Map(level.map((cell, i) => [key(cell), i]));
    return { columns: level.length, matrix };
  });
}
