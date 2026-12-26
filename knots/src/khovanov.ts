import { chainHomology } from '@danielsimonjr/mathts-topology';
import { inspect, type PlanarDiagram } from './diagram.js';

/** Nonzero summand of unreduced even Khovanov homology in bidegree (i,j). */
export interface KhovanovGroup {
  readonly i: number;
  readonly j: number;
  readonly freeRank: number;
  readonly torsion: readonly bigint[];
}

interface Resolution {
  degree: number;
  circles: number;
  component: number[];
  basis: { j: number; index: number }[];
}

function ones(n: number): number {
  let total = 0;
  for (; n; n &= n - 1) total++;
  return total;
}

// A zero bit pairs 0 with 3. A one bit pairs 0 with 1.
function resolution(peer: number[], mask: number, free: number): Resolution {
  const component = peer.map(() => -1);
  let circles = free;
  for (let k = 0; k < peer.length; k++)
    if (component[k] === -1) {
      let i = k;
      do {
        const j = i ^ ((mask >> (i >> 2)) & 1 ? 1 : 3);
        component[i] = component[j] = circles;
        i = peer[j];
      } while (i !== k);
      circles++;
    }
  return { degree: ones(mask), component, circles, basis: [] };
}

// A set bit denotes X in Z[X]/X². On a merge use multiplication.
// On a split use Δ(1) = 1⊗X + X⊗1 and Δ(X) = X⊗X.
function saddle(from: Resolution, to: Resolution, free: number): (bits: number) => number[] {
  const images = Array.from({ length: from.circles }, (_, i) => (i < free ? 1 << i : 0));
  for (const [i, x] of from.component.entries()) images[x] |= 1 << to.component[i];
  const split = images.findIndex((mask) => ones(mask) === 2);
  return (bits) => {
    let output = 0;
    for (const [i, mask] of images.entries())
      if (bits & (1 << i)) {
        if (output & mask) return [];
        output |= mask;
      }
    if (split < 0 || bits & (1 << split)) return [output];
    const both = images[split],
      first = both & -both;
    return [output | first, output | (both ^ first)];
  };
}

/**
 * Unreduced even Khovanov homology over Z or Q, sorted by homological
 * degree i then quantum degree j. The unknot has generators in (0,±1).
 */
export function khovanovHomology(
  diagram: PlanarDiagram,
  coefficients: 'Z' | 'Q' = 'Z'
): KhovanovGroup[] {
  const { peer, analysis } = inspect(diagram);
  const n = diagram.crossings.length,
    free = diagram.circles ?? 0;
  if (n > 8 || free > 8 || !['Z', 'Q'].includes(coefficients))
    throw new RangeError('Expected at most eight crossings and eight free circles over Z or Q');
  const negative = (n - analysis.writhe) / 2;
  const ranks = new Map<number, number[]>();
  let work = 0;
  const states = Array.from({ length: 1 << n }, (_, mask) => {
    const s = resolution(peer, mask, free);
    work += 2 ** s.circles;
    if (work > 4096) throw new RangeError('Khovanov basis exceeds 4096 enhanced states');
    for (let bits = 0; bits < 2 ** s.circles; bits++) {
      const j = s.degree + n - 3 * negative + s.circles - 2 * ones(bits);
      if (!ranks.has(j)) ranks.set(j, Array<number>(n + 1).fill(0));
      const index = ranks.get(j)![s.degree]++;
      if (index >= 128) throw new RangeError('Khovanov rank exceeds 128 in one bidegree');
      s.basis.push({ j, index });
    }
    return s;
  });
  const cubes = new Map(
    [...ranks].map(([j, dims]) => [
      j,
      dims.map((columns, i) => ({
        columns,
        matrix: Array.from({ length: dims[i + 1] ?? 0 }, () => Array<bigint>(columns).fill(0n)),
      })),
    ])
  );
  for (const [mask, s] of states.entries())
    for (let k = 0; k < n; k++) {
      const bit = 1 << k;
      if (mask & bit) continue;
      const target = states[mask | bit];
      const apply = saddle(s, target, free);
      const sign = ones(mask & (bit - 1)) % 2 ? -1n : 1n;
      for (const [bits, { j, index }] of s.basis.entries())
        for (const next of apply(bits)) {
          const row = target.basis[next].index;
          cubes.get(j)![s.degree].matrix[row][index] += sign;
        }
    }
  const result: KhovanovGroup[] = [];
  for (const [j, cube] of cubes) {
    // Cube edges raise degree. Reverse for the decreasing chain convention.
    const groups = chainHomology(cube.reverse(), coefficients).reverse();
    for (const [degree, g] of groups.entries())
      if (g.freeRank || g.torsion.length) result.push({ i: degree - negative, j, ...g });
  }
  return result.sort((a, b) => a.i - b.i || a.j - b.j);
}
