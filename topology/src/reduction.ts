import { boundaryFaces, type SimplicialComplex } from './complex.js';

interface Cell {
  readonly up: Map<Cell, bigint>;
  readonly down: Map<Cell, bigint>;
  removed: boolean;
  queued: boolean;
}

/**
 * Cancel contractible summands before allocating dense integer matrices.
 * This internal basis is for homology only. Induced maps need the original bases.
 */
export function cancelSimplices(
  complex: SimplicialComplex,
  relative?: SimplicialComplex
): { columns: number; matrix: bigint[][] }[] {
  const pending: Cell[] = [];
  function enqueue(a: Cell): void {
    if (!a.removed && !a.queued) {
      a.queued = true;
      pending.push(a);
    }
  }
  function write(a: Cell, b: Cell, value: bigint): void {
    if (value === 0n) {
      a.up.delete(b);
      b.down.delete(a);
    } else {
      a.up.set(b, value);
      b.down.set(a, value);
    }
    enqueue(a);
    enqueue(b);
  }
  function remove(a: Cell): void {
    a.removed = true;
    for (const b of a.up.keys()) write(a, b, 0n);
    for (const b of a.down.keys()) write(b, a, 0n);
  }

  const skipped = new Set(relative?.levels.flat().map((f) => f.join()));
  let previous = new Map<string, Cell | null>();
  const levels = complex.levels.map((level, k) => {
    const current = new Map<string, Cell | null>();
    const kept: Cell[] = [];
    for (const face of level) {
      const key = face.join();
      if (
        face.length !== k + 1 ||
        current.has(key) ||
        face.some((v, i) => i > 0 && v <= face[i - 1])
      )
        throw new RangeError('Expected ordered simplices without duplicates');
      const cell: Cell | null = skipped.delete(key)
        ? null
        : { up: new Map(), down: new Map(), removed: false, queued: false };
      current.set(key, cell);
      if (cell) kept.push(cell);
      if (k > 0)
        boundaryFaces(face).forEach((f, i) => {
          const a = previous.get(f.join());
          if (a === undefined || (!cell && a)) throw new RangeError('Expected closure under faces');
          if (a && cell) write(a, cell, i % 2 ? -1n : 1n);
        });
    }
    previous = current;
    return kept;
  });
  if (skipped.size) throw new RangeError('Expected a subcomplex');

  // Use a row or column with at most two unit entries. For pivot p = ±1
  // the new remaining matrix is D - column * p * row. This cannot increase
  // the number of nonzeros. In the adjacent differentials only the cancelled
  // row and column disappear, since consecutive boundaries compose to zero.
  function pivot(links: Map<Cell, bigint>, row: boolean): Cell | undefined {
    if (!links.size || links.size > 2) return;
    let best: Cell | undefined;
    const degree = (c: Cell) => (row ? c.down.size : c.up.size);
    for (const [c, v] of links) {
      if (v !== 1n && v !== -1n) return;
      if (!best || degree(c) < degree(best)) best = c;
    }
    return best;
  }
  let budget = 2_000_000;
  while (pending.length && budget > 0) {
    const c = pending.pop()!;
    c.queued = false;
    if (c.removed) continue;
    const above = pivot(c.up, true);
    const a = above ? c : pivot(c.down, false);
    if (!a) continue;
    const b = above ?? c;
    const p = a.up.get(b)!;
    if ((a.up.size - 1) * (b.down.size - 1) > budget) break;
    for (const [i, v] of b.down)
      if (i !== a)
        for (const [j, w] of a.up)
          if (j !== b) {
            write(i, j, (i.up.get(j) ?? 0n) - v * p * w);
            budget--;
          }
    remove(a);
    remove(b);
  }
  let rows: Cell[] = [];
  return levels.map((level) => {
    const keep = level.filter((c) => !c.removed);
    if (keep.length > 128) throw new RangeError('Chain rank exceeds 128 after cancellation');
    const matrix = rows.map((row) => keep.map((c) => row.up.get(c) ?? 0n));
    rows = keep;
    return { columns: keep.length, matrix };
  });
}
