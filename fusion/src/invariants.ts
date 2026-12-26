import { CyclotomicNumber as C } from '@danielsimonjr/mathts-algebra';
import { centralChargePhase, channels, power } from './checks.js';
import type { ModularCategory } from './models.js';
import { fusionLabels } from './ring.js';

/**
 * Oriented lens space L(p,q) by positive p/q surgery on the unknot.
 * Use the negative continued fraction, so all pivots are positive.
 * L(0,1) is S¹ × S² and L(1,1) is S³.
 */
export function lensSpaceWRT(m: ModularCategory, p: number, q = 1): C {
  if (
    !Number.isInteger(p) ||
    p < 0 ||
    p > 10000 ||
    !Number.isInteger(q) ||
    q < 1 ||
    q > Math.max(1, p)
  )
    throw new RangeError('Expected 0 ≤ p ≤ 10000 and 1 ≤ q ≤ max(1,p)');
  const coefficients: number[] = [];
  if (p === 0) coefficients.push(0);
  else {
    while (q) {
      if (coefficients.length === 128) throw new RangeError('Lens space chain exceeds 128');
      const a = Math.ceil(p / q);
      coefficients.push(a);
      [p, q] = [q, a * q - p];
    }
    if (p !== 1) throw new RangeError('Expected coprime lens space parameters');
  }
  let row = m.S[0];
  for (const a of coefficients) {
    const twisted = row.map((v, i) => v.mul(power(m.T[i], a)));
    row = row.map((_, j) =>
      twisted.reduce((s, v, i) => s.add(v.mul(m.S[i][j])), new C(m.D.order, []))
    );
  }
  return row[0].mul(power(centralChargePhase(m), p === 0 ? 0 : -coefficients.length));
}

/**
 * Row-action braid matrix in the left-associated fusion basis of identical particles.
 * Generators are one-based, signed and applied in input order.
 */
export function braidRepresentation(
  m: ModularCategory,
  particle: number,
  strands: number,
  total: number,
  word: readonly number[]
): { paths: number[][]; matrix: C[][] } {
  const I = fusionLabels(m.N.length);
  if (
    !I.includes(particle) ||
    !I.includes(total) ||
    !Number.isInteger(strands) ||
    strands < 2 ||
    strands > 32 ||
    word.length > 256 ||
    word.some((i) => !Number.isInteger(i) || !i || Math.abs(i) >= strands)
  )
    throw new RangeError('Invalid braid labels, strands or generators');
  const P = channels(m);
  const paths: number[][] = [];
  function extend(path: number[]): void {
    if (path.length === strands) {
      if (P[path.at(-1)!][particle].includes(total)) paths.push([...path, total]);
      if (paths.length > 64) throw new RangeError('Braid space exceeds 64 paths');
      return;
    }
    for (const x of P[path.at(-1)!][particle])
      if (reach[strands - path.length].includes(x)) extend([...path, x]);
  }
  // Prune branches that cannot reach the requested total.
  const reach = [[total]];
  for (let i = 1; i <= strands; i++)
    reach.push(I.filter((a) => P[a][particle].some((b) => reach[i - 1].includes(b))));
  if (reach[strands].includes(0)) extend([0]);
  const { D, F, R } = m;
  const zero = new C(D.order, []);
  let matrix = paths.map((_, i) => paths.map((_, j) => (i === j ? C.root(D.order, 0) : zero)));
  const index = new Map(paths.map((p, i) => [p.join(), i]));
  const twists = P[particle][particle].map((b) => R(particle, particle, b));
  for (const letter of word) {
    const k = Math.abs(letter);
    const next = matrix.map((row) => row.map(() => zero));
    for (const [i, path] of paths.entries()) {
      const a = path[k - 1],
        e = path[k],
        d = path[k + 1];
      for (const h of P[a][particle]) {
        const target = [...path];
        target[k] = h;
        const j = index.get(target.join());
        if (j === undefined) continue;
        let coeff = zero;
        for (const [l, b] of P[particle][particle].entries()) {
          if (!m.N[a][b][d]) continue;
          const twist = letter > 0 ? twists[l] : twists[l].conjugate();
          coeff = coeff.add(
            F(a, particle, particle, d, e, b)
              .mul(twist)
              .mul(m.inverseF(a, particle, particle, d, b, h))
          );
        }
        for (const [r, row] of matrix.entries())
          if (!row[i].equals(0n)) next[r][j] = next[r][j].add(row[i].mul(coeff));
      }
    }
    matrix = next;
  }
  return { paths, matrix };
}

type Tet = readonly number[];

/** Orient the tetrahedra using opposite induced orientations on paired faces. */
function orientations(tets: readonly Tet[]): number[] {
  const faces = new Map<string, number[][]>();
  const adjacency = tets.map(() => [] as number[][]);
  for (const [i, t] of tets.entries()) {
    if (
      t.length !== 4 ||
      Array.from(t).some((v, j) => !Number.isSafeInteger(v) || v < 0 || v <= t[j - 1])
    )
      throw new RangeError('Expected increasing tetrahedra');
    for (let j = 0; j < 4; j++) {
      const key = t.filter((_, k) => k !== j).join();
      if (!faces.has(key)) faces.set(key, []);
      faces.get(key)!.push([i, j % 2 ? -1 : 1]);
    }
  }
  for (const face of faces.values()) {
    if (face.length !== 2) throw new RangeError('Expected a closed triangulation');
    const [[a, i], [b, j]] = face;
    adjacency[a].push([b, -i * j]);
    adjacency[b].push([a, -i * j]);
  }
  const signs = [1];
  const queue = [0];
  for (const i of queue)
    for (const [j, s] of adjacency[i]) {
      if (!signs[j]) {
        signs[j] = s * signs[i];
        queue.push(j);
      }
      if (signs[j] !== s * signs[i]) throw new RangeError('Expected an orientable triangulation');
    }
  if (queue.length !== tets.length) throw new RangeError('Expected a connected triangulation');
  return signs;
}

/**
 * Turaev–Viro state sum on ordered facets of a closed connected orientable
 * triangulated 3-manifold. Caller supplies manifold vertex links.
 */
export function turaevViro(m: ModularCategory, tetrahedra: readonly Tet[], maxStates = 50000): C {
  if (
    !Number.isInteger(maxStates) ||
    maxStates < 1 ||
    maxStates > 1000000 ||
    !tetrahedra.length ||
    tetrahedra.length > 128 ||
    new Set(tetrahedra.map((t) => t.join())).size !== tetrahedra.length
  )
    throw new RangeError('Expected 1 to 128 distinct tetrahedra and a state limit in [1,1000000]');
  const signs = orientations(tetrahedra);
  const vertices = new Set(tetrahedra.flat());
  const edges = new Map<string, number>();
  function edge(i: number, j: number): number {
    const key = [i, j].join();
    if (!edges.has(key)) edges.set(key, edges.size);
    return edges.get(key)!;
  }
  const tets = tetrahedra.map(([a, b, c, d]) => [
    edge(a, b),
    edge(b, c),
    edge(c, d),
    edge(a, d),
    edge(a, c),
    edge(b, d),
  ]);
  return stateSum(m, tets, signs, vertices.size, edges.size, maxStates);
}

/** Ordered, face-paired tetrahedra with spherical links, as returned by MathTS topology. */
export interface BranchedTriangulation {
  readonly edges: readonly (readonly number[])[];
  readonly orientations: readonly number[] | null;
  readonly vertexLinks: readonly unknown[];
  readonly branched: boolean;
}

/**
 * Turaev–Viro sum on a validated branched triangulation with paired faces.
 * Local edges are listed in order 01, 02, 03, 12, 13, 23. Repeated global
 * edge numbers share one color and contribute just one dimension factor.
 */
export function pairedTuraevViro(
  m: ModularCategory,
  triangulation: BranchedTriangulation,
  maxStates = 50000
): C {
  const { edges, orientations, vertexLinks, branched } = triangulation;
  if (
    !branched ||
    !orientations ||
    !vertexLinks.length ||
    vertexLinks.length > 256 ||
    !edges.length ||
    edges.length > 64 ||
    orientations.length !== edges.length ||
    !Number.isInteger(maxStates) ||
    maxStates < 1 ||
    maxStates > 1000000
  )
    throw new RangeError(
      'Expected a validated orientable branched triangulation and a state limit in [1,1000000]'
    );
  const count = new Set(edges.flat()).size;
  const tets = edges.map((row, i) => {
    if (
      row.length !== 6 ||
      Math.abs(orientations[i]) !== 1 ||
      Array.from(row).some((x) => !Number.isInteger(x) || x < 0 || x >= count)
    )
      throw new RangeError(
        'Expected six local edges, consecutive global indices and an orientation sign'
      );
    const [a, e, d, b, f, c] = row;
    return [a, b, c, d, e, f];
  });
  return stateSum(m, tets, orientations, vertexLinks.length, count, maxStates);
}

function stateSum(
  m: ModularCategory,
  tets: number[][],
  signs: readonly number[],
  vertices: number,
  edges: number,
  maxStates: number
): C {
  const checks = Array.from({ length: edges }, () => [] as number[][]);
  for (const [a, b, c, d, e, f] of tets)
    for (const tri of [
      [a, b, e],
      [e, c, d],
      [b, c, f],
      [a, f, d],
    ])
      checks[Math.max(...tri)].push(tri);
  const colors: number[] = [];
  const I = fusionLabels(m.N.length);
  const inv = m.dimensions.map((d) => d.inverse());
  let sum = new C(m.D.order, []);
  function visit(i: number, weight: C): void {
    if (--maxStates < 0) throw new RangeError('State budget exhausted');
    if (i === edges) {
      for (const [j, tet] of tets.entries()) {
        const [a, b, c, d, e, f] = tet.map((k) => colors[k]);
        const w =
          signs[j] === 1
            ? m.F(a, b, c, d, e, f).mul(inv[e])
            : m.inverseF(a, b, c, d, f, e).mul(inv[f]);
        weight = weight.mul(w);
      }
      sum = sum.add(weight);
      return;
    }
    for (const x of I) {
      colors[i] = x;
      if (checks[i].every(([a, b, c]) => m.N[colors[a]][colors[b]][colors[c]]))
        visit(i + 1, weight.mul(m.dimensions[x]));
    }
  }
  visit(0, C.root(m.D.order, 0));
  return sum.mul(power(m.D, -2 * vertices));
}
