import type { AbelianInvariants } from '@danielsimonjr/mathts-algebra';
import type { FiniteChains } from './homology.js';

/**
 * Identify the face opposite i in tetrahedron a with the face opposite p[i]
 * in tetrahedron b by vertex permutation p. List each pair once.
 */
export type FacePairing = readonly [a: number, i: number, b: number, p: readonly number[]];

/** A connected closed triangulation. Edge indices follow 01, 02, 03, 12, 13, 23. */
export interface PairedTriangulation {
  readonly chains: FiniteChains;
  readonly edges: readonly (readonly number[])[];
  readonly orientations: readonly number[] | null;
  readonly branched: boolean;
  readonly vertexLinks: readonly { vertices: number; edges: number; triangles: number }[];
}

const corners = [0, 1, 2, 3];
const localEdges = corners.flatMap((i) => corners.slice(i + 1).map((j) => [i, j]));

function partition(n: number) {
  const roots = Array.from({ length: n }, (_, i) => i);
  function find(i: number): number {
    while (roots[i] !== i) {
      roots[i] = roots[roots[i]];
      i = roots[i];
    }
    return i;
  }
  return {
    find,
    join(a: number, b: number) {
      roots[find(b)] = find(a);
    },
  };
}

function sign(p: readonly number[]): number {
  let s = 1;
  for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) if (p[j] > p[i]) s = -s;
  return s;
}

function zeros(rows: number, columns: number): bigint[][] {
  return Array.from({ length: rows }, () => Array<bigint>(columns).fill(0n));
}

/**
 * Check closed face pairings, edge orientations and spherical vertex links.
 * Return integer boundary matrices and coherent tetrahedron signs if orientable.
 */
export function pairedTriangulation(pairs: readonly FacePairing[]): PairedTriangulation {
  const n = pairs.length / 2;
  if (!Number.isInteger(n) || n < 1 || n > 64)
    throw new RangeError('Expected two pairs per tetrahedron, up to 64 tetrahedra');
  const vertices = partition(4 * n),
    arrows = partition(16 * n);
  const arrow = (t: number, i: number, j: number) => 16 * t + 4 * i + j;
  const incident = Array.from({ length: n }, () => [] as number[][]);
  const boundary3 = zeros(2 * n, n);
  const used = new Set<number>();
  let branched = true;
  for (const [r, [a, i, b, p]] of pairs.entries()) {
    if (
      ![a, b].every((t) => Number.isInteger(t) && t >= 0 && t < n) ||
      !corners.includes(i) ||
      p.length !== 4 ||
      !corners.every((j) => p.includes(j))
    )
      throw new RangeError('Invalid face pairing or permutation');
    for (const id of [4 * a + i, 4 * b + p[i]]) {
      if (used.has(id)) throw new RangeError('Face is paired more than once');
      used.add(id);
    }
    const face = corners.filter((j) => j !== i);
    const image = face.map((j) => p[j]);
    if (image.some((x, j) => j > 0 && image[j - 1] > x)) branched = false;
    for (const u of face) {
      vertices.join(4 * a + u, 4 * b + p[u]);
      for (const v of face) if (u !== v) arrows.join(arrow(a, u, v), arrow(b, p[u], p[v]));
    }
    boundary3[r][a] += i % 2 ? -1n : 1n;
    boundary3[r][b] += BigInt(sign(image) * (p[i] % 2 ? -1 : 1));
    const relative = -sign(p);
    incident[a].push([b, relative]);
    incident[b].push([a, relative]);
  }
  const orientations = [1],
    queue = [0];
  let orientable = true;
  for (const a of queue)
    for (const [b, s] of incident[a]) {
      if (!orientations[b]) {
        orientations[b] = s * orientations[a];
        queue.push(b);
      }
      if (orientations[b] !== s * orientations[a]) orientable = false;
    }
  if (queue.length !== n) throw new RangeError('Disconnected triangulation');
  const cornersByVertex = new Map<number, number>();
  const links: { directions: Set<number>; triangles: number }[] = [];
  const vertex = (t: number, i: number) => cornersByVertex.get(vertices.find(4 * t + i))!;
  for (let t = 0; t < n; t++)
    for (const i of corners) {
      const root = vertices.find(4 * t + i);
      if (!cornersByVertex.has(root)) {
        cornersByVertex.set(root, links.length);
        links.push({ directions: new Set(), triangles: 0 });
      }
      const link = links[vertex(t, i)];
      link.triangles++;
      for (const j of corners) if (j !== i) link.directions.add(arrows.find(arrow(t, i, j)));
    }
  const directed = new Map<number, number>();
  const ends: number[][] = [];
  const edges = incident.map((_, t) =>
    localEdges.map(([i, j]) => {
      const forward = arrows.find(arrow(t, i, j)),
        back = arrows.find(arrow(t, j, i));
      if (forward === back) throw new RangeError('Edge identified to itself in reverse');
      if (!directed.has(forward)) {
        ends.push([vertex(t, i), vertex(t, j)]);
        directed.set(forward, ends.length);
        directed.set(back, -ends.length);
      }
      return Math.abs(directed.get(forward)!) - 1;
    })
  );
  // Each corner contributes a link triangle. Paired sides give closed links,
  // and each directed edge class gives one cyclic fan at a link vertex.
  const vertexLinks = links.map(({ directions, triangles }) => {
    const vertices = directions.size,
      edges = (3 * triangles) / 2;
    if (vertices - edges + triangles !== 2) throw new RangeError('Vertex link is not a sphere');
    return { vertices, edges, triangles };
  });
  const boundary1 = zeros(links.length, ends.length);
  for (const [j, [a, b]] of ends.entries()) {
    boundary1[a][j]--;
    boundary1[b][j]++;
  }
  const boundary2 = zeros(ends.length, pairs.length);
  for (const [j, [a, i]] of pairs.entries()) {
    const face = corners.filter((k) => k !== i);
    for (let k = 0; k < 3; k++) {
      const id = directed.get(arrows.find(arrow(a, face[k], face[(k + 1) % 3])))!;
      boundary2[Math.abs(id) - 1][j] += id < 0 ? -1n : 1n;
    }
  }
  return {
    orientations: orientable ? orientations : null,
    edges,
    branched,
    vertexLinks,
    chains: [
      { columns: links.length, matrix: [] },
      { columns: ends.length, matrix: boundary1 },
      { columns: pairs.length, matrix: boundary2 },
      { columns: n, matrix: boundary3 },
    ],
  };
}

/** Five tetrahedra of the Poincaré homology sphere, Regina 7.4 signature fvPQcdecedekrsnrs. */
export function poincareSphere(): PairedTriangulation {
  return pairedTriangulation([
    [0, 0, 1, [0, 3, 2, 1]],
    [0, 1, 2, [3, 0, 1, 2]],
    [0, 2, 3, [3, 2, 0, 1]],
    [0, 3, 4, [3, 1, 2, 0]],
    [1, 1, 2, [2, 1, 0, 3]],
    [1, 2, 4, [2, 3, 1, 0]],
    [1, 3, 3, [2, 0, 3, 1]],
    [2, 2, 3, [1, 2, 3, 0]],
    [2, 3, 4, [3, 0, 1, 2]],
    [3, 2, 4, [1, 2, 3, 0]],
  ]);
}

function residue(p: number, q: number): bigint {
  if (!Number.isSafeInteger(p) || p < 0 || !Number.isSafeInteger(q))
    throw new RangeError('Expected safe integers with p nonnegative');
  let a = BigInt(p),
    b = BigInt(Math.abs(q));
  while (b) [a, b] = [b, a % b];
  if (a !== 1n) throw new RangeError('Expected coprime lens parameters');
  return p ? ((BigInt(q) % BigInt(p)) + BigInt(p)) % BigInt(p) : 0n;
}

/** Integral homology of L(p,q), with L(0,±1) = S² × S¹. */
export function lensSpaceHomology(p: number, q = 1): AbelianInvariants[] {
  residue(p, q);
  return [1, p === 0 ? 1 : 0, p === 0 ? 1 : 0, 1].map((freeRank, i) => ({
    freeRank,
    torsion: i === 1 && p > 1 ? [BigInt(p)] : [],
  }));
}

/** Classify L(p,q) and L(p,qPrime) up to homeomorphism, optionally preserving orientation. */
export function lensSpacesHomeomorphic(
  p: number,
  q: number,
  qPrime: number,
  oriented = false
): boolean {
  const x = residue(p, q),
    y = residue(p, qPrime);
  if (p <= 1) return true;
  const m = BigInt(p);
  return (
    x === y || (x * y) % m === 1n || (!oriented && ((x + y) % m === 0n || (x * y + 1n) % m === 0n))
  );
}

/**
 * Triangulate L(p,q) by the quotient of a join of two p-gons under rotations
 * by one and q steps. A representative joins the first edge to the j-th edge.
 */
export function lensSpaceTriangulation(p: number, q = 1): PairedTriangulation {
  const step = Number(residue(p, q));
  if (p > 64) throw new RangeError('Lens triangulation exceeds 64 tetrahedra');
  // Regina 7.4 Example3.s2xs1(), signature cMcabbjaj.
  if (!p)
    return pairedTriangulation([
      [0, 0, 0, [3, 0, 1, 2]],
      [0, 1, 1, [0, 1, 2, 3]],
      [0, 2, 1, [0, 1, 2, 3]],
      [1, 0, 1, [3, 0, 1, 2]],
    ]);
  const pairs: FacePairing[] = [];
  for (let j = 0; j < p; j++) {
    pairs.push([j, 0, (j + p - step) % p, [1, 0, 2, 3]], [j, 2, (j + 1) % p, [0, 1, 3, 2]]);
  }
  return pairedTriangulation(pairs);
}
