import { analyzeDiagram, type PlanarDiagram } from './diagram.js';

interface ArcSystem {
  count: number;
  /** Under-in, over, under-out at a positive crossing. Negative crossings exchange under-ports. */
  relations: [number, number, number][];
}

// Continue along the overpass, cutting only at undercrossings. Allocate an arc even
// on a component that never goes under another strand.
function arcs(diagram: PlanarDiagram): ArcSystem {
  const { components } = analyzeDiagram(diagram);
  const over = new Set(diagram.crossings.map(([a]) => -a));
  const ids = new Map<number, number>();
  let count = 0;
  for (const edges of components) {
    if (!edges.length) {
      count++;
      continue;
    }
    const end = edges.findIndex((x) => !over.has(x));
    count++;
    for (let i = 1; i <= edges.length; i++) {
      const e = edges[(end + i) % edges.length];
      ids.set(e, count - 1);
      if (!over.has(e) && i < edges.length) count++;
    }
  }
  return {
    count,
    relations: diagram.crossings.map(([a, b, , d]) => {
      const left = ids.get(Math.abs(b))!,
        right = ids.get(Math.abs(d))!,
        top = ids.get(-a)!;
      // For a negative crossing b already leaves and d enters.
      return [left, top, right];
    }),
  };
}

/** Generators and crossing relations for the fundamental group of the link complement. */
export interface WirtingerPresentation {
  generators: number;
  relators: number[][];
}

/**
 * Present the group of a link complement on meridians of the diagram arcs.
 * @example wirtingerPresentation(torusLink(2,3)).generators // 3
 */
export function wirtingerPresentation(diagram: PlanarDiagram): WirtingerPresentation {
  const { count, relations } = arcs(diagram);
  return {
    generators: count,
    relators: relations.map(([x, y, z]) => [y + 1, x + 1, -y - 1, -z - 1]),
  };
}

function foxMatrix(diagram: PlanarDiagram): { rows: number[][]; count: number } {
  if (diagram.crossings.length > 128) throw new RangeError('Fox matrix limit is 128 crossings');
  const { count, relations } = arcs(diagram);
  const rows = relations.map(([x, y, z]) => {
    const row = Array<number>(count).fill(0);
    row[x]++;
    row[z]++;
    row[y] -= 2;
    return row;
  });
  return { rows, count };
}

/**
 * Count all Fox p-colourings, including constant ones, by modular rank for prime p.
 * @example foxColourings(torusLink(2,3),3) // 9n
 */
export function foxColourings(diagram: PlanarDiagram, p: number): bigint {
  if (!Number.isInteger(p) || p < 2 || p > 65521)
    throw new RangeError('Expected a prime from 2 to 65521');
  for (let i = 2; i * i <= p; i++)
    if (p % i === 0) throw new RangeError('Expected a prime modulus');
  const { rows, count } = foxMatrix(diagram);
  let rank = 0;
  for (let j = 0; j < count && rank < rows.length; j++) {
    const i = rows.findIndex((r, k) => k >= rank && r[j] % p !== 0);
    if (i < 0) continue;
    [rows[rank], rows[i]] = [rows[i], rows[rank]];
    const pivot = rows[rank];
    for (let k = rank + 1; k < rows.length; k++) {
      const r = rows[k],
        factor = r[j];
      if (factor % p === 0) continue;
      for (let t = j; t < count; t++) r[t] = (r[t] * pivot[j] - factor * pivot[t]) % p;
    }
    rank++;
  }
  return BigInt(p) ** BigInt(count - rank);
}

/**
 * Absolute determinant from a cofactor of the integer Fox colouring matrix.
 * @example linkDeterminant(braidClosure(3,[1,-2,1,-2])) // 5n
 */
export function linkDeterminant(diagram: PlanarDiagram): bigint {
  const { rows, count } = foxMatrix(diagram);
  if (count <= 1) return 1n;
  if (rows.length !== count) return 0n;
  const n = count - 1;
  const a = rows.slice(0, n).map((r) => r.slice(0, n).map(BigInt));
  let previous = 1n;
  // Fraction-free Bareiss elimination. Row swaps do not affect the absolute value.
  for (let i = 0; i < n - 1; i++) {
    const k = a.findIndex((r, j) => j >= i && r[i] !== 0n);
    if (k < 0) return 0n;
    [a[i], a[k]] = [a[k], a[i]];
    const pivot = a[i][i];
    for (let r = i + 1; r < n; r++)
      for (let j = i + 1; j < n; j++) a[r][j] = (a[r][j] * pivot - a[r][i] * a[i][j]) / previous;
    previous = pivot;
  }
  const result = a[n - 1][n - 1];
  return result < 0n ? -result : result;
}

function inverseTable(table: readonly (readonly number[])[]): number[][] {
  const n = table.length;
  if (!Array.isArray(table) || !n || n > 32)
    throw new RangeError('Expected a quandle of size 1 to 32');
  const inverse = Array.from({ length: n }, () => Array<number>(n).fill(-1));
  for (let i = 0; i < n; i++) {
    const row = table[i];
    if (!Array.isArray(row) || row.length !== n || row[i] !== i)
      throw new RangeError('Expected an idempotent square table');
    for (let j = 0; j < n; j++) {
      const k = row[j];
      if (!Number.isInteger(k) || k < 0 || k >= n || inverse[k][j] !== -1)
        throw new RangeError('Expected bijective right translations');
      inverse[k][j] = i;
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++)
      for (let k = 0; k < n; k++) {
        if (table[table[i][j]][k] !== table[table[i][k]][table[j][k]])
          throw new RangeError('Expected right self-distributivity');
      }
  return inverse;
}

/**
 * Count colourings by a finite quandle given as a zero-based right operation table.
 * @example quandleColourings(torusLink(2,3),[[0,2,1],[2,1,0],[1,0,2]]) // 9n
 */
export function quandleColourings(
  diagram: PlanarDiagram,
  table: readonly (readonly number[])[]
): bigint {
  const inverse = inverseTable(table);
  if (diagram.crossings.length > 64) throw new RangeError('Quandle limit is 64 crossings');
  const { count, relations } = arcs(diagram);
  const active = [...new Set(relations.flat())];
  let budget = 2_000_000;
  function search(colours: number[]): bigint {
    let changed;
    do {
      changed = false;
      for (const [x, y, z] of relations) {
        if (--budget < 0) throw new RangeError('Quandle search limit exceeded');
        const a = colours[x],
          b = colours[y],
          c = colours[z];
        if (b < 0) continue;
        if (a >= 0) {
          const target = table[a][b];
          if (c >= 0 && c !== target) return 0n;
          if (c < 0) {
            colours[z] = target;
            changed = true;
          }
        } else if (c >= 0) {
          colours[x] = inverse[c][b];
          changed = true;
        }
      }
    } while (changed);
    const next = active.find((i) => colours[i] < 0);
    if (next === undefined) return 1n;
    let result = 0n;
    for (let i = 0; i < table.length; i++) {
      const branch = colours.slice();
      branch[next] = i;
      result += search(branch);
    }
    return result;
  }
  return (
    search(Array<number>(active.length).fill(-1)) *
    BigInt(table.length) ** BigInt(count - active.length)
  );
}
