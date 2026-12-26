import { freeReduce, type GroupPresentation } from '@danielsimonjr/mathts-algebra';
import {
  type SimplicialComplex,
  simplicialComplex,
  simplexLink,
  simplicialEulerCharacteristic,
  boundaryFaces,
} from './complex.js';

/** Triangulate a square grid with periodic edges, reversing one gluing for the Klein bottle. */
export function squareSurface(kind: 'torus' | 'klein'): SimplicialComplex {
  if (kind !== 'torus' && kind !== 'klein') throw new RangeError('Expected torus or klein');
  const id = (x: number, y: number) =>
    3 * (y % 3) + (y === 3 && kind === 'klein' ? (3 - x) % 3 : x % 3);
  const facets: number[][] = [];
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 3; x++) {
      const a = id(x, y),
        b = id(x + 1, y),
        c = id(x + 1, y + 1),
        d = id(x, y + 1);
      facets.push([a, b, c], [a, c, d]);
    }
  return simplicialComplex(facets);
}

/** Minimal six-vertex triangulation of the real projective plane. */
export function projectivePlaneComplex(): SimplicialComplex {
  return simplicialComplex(
    ['123', '124', '135', '146', '156', '236', '245', '256', '345', '346'].map((s) =>
      [...s].map(Number)
    )
  );
}

function forest(complex: SimplicialComplex) {
  const [vertices = [], edges = []] = complex.levels;
  const parent = new Map(vertices.map(([v]) => [v, v]));
  function root(x: number) {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x)!)!);
      x = parent.get(x)!;
    }
    return x;
  }
  let components = vertices.length;
  const generators = new Map<string, number>();
  for (const [a, b] of edges) {
    const u = root(a),
      v = root(b);
    if (u === v) generators.set([a, b].join(), generators.size + 1);
    else {
      parent.set(u, v);
      components--;
    }
  }
  return { components, generators };
}

/** Collapse a spanning tree, then read the oriented triangle relations. */
export function fundamentalPresentation(complex: SimplicialComplex): GroupPresentation {
  const { components, generators } = forest(complex);
  if (components !== 1) throw new RangeError('Expected a connected complex');
  let relators = (complex.levels[2] ?? []).map(([a, b, c]) =>
    [
      generators.get([a, b].join()) ?? 0,
      generators.get([b, c].join()) ?? 0,
      -(generators.get([a, c].join()) ?? 0),
    ].filter((x) => x !== 0)
  );
  // Tietze elimination. A relation u g v = 1 gives g = (v u)^-1.
  // Bound the substitution work so large presentations remain usable as-is.
  let count = generators.size;
  const inverse = (word: number[]) =>
    word
      .slice()
      .reverse()
      .map((x) => -x);
  for (let step = 0; step < 128 && relators.length <= 128; step++) {
    const index = relators.findIndex(
      (w) =>
        w.length > 0 &&
        w.length <= 3 &&
        w.every((x) => Math.abs(x) !== 0) &&
        new Set(w.map(Math.abs)).size === w.length
    );
    if (index === -1) break;
    const [letter, ...rest] = relators[index];
    const g = Math.abs(letter);
    const positive = letter > 0 ? inverse(rest) : rest;
    const negative = inverse(positive);
    const next = relators
      .filter((_, i) => i !== index)
      .map((w) =>
        freeReduce(w.flatMap((x) => (x === g ? positive : x === -g ? negative : [x]))).map((x) =>
          Math.abs(x) > g ? x - Math.sign(x) : x
        )
      )
      .filter((w) => w.length);
    if (next.reduce((n, w) => n + w.length, 0) > 4096) break;
    relators = next;
    count--;
  }
  return { generators: count, relators };
}

/** For a nonorientable surface genus counts crosscaps. */
export interface SurfaceType {
  readonly orientable: boolean;
  readonly genus: number;
  readonly boundaryComponents: number;
}

/** Require connectedness, one or two triangles at each edge and path or circle links. */
export function classifySurface(complex: SimplicialComplex): SurfaceType {
  if (complex.levels.length !== 3 || forest(complex).components !== 1)
    throw new RangeError('Expected a connected surface');
  const [vertices, edges, triangles] = complex.levels;
  const incident = new Map<string, { triangle: number; sign: number }[]>();
  triangles.forEach((face, triangle) =>
    boundaryFaces(face).forEach((edge, i) => {
      const key = edge.join();
      const list = incident.get(key) ?? [];
      list.push({ triangle, sign: i % 2 ? -1 : 1 });
      incident.set(key, list);
    })
  );
  const boundary = [];
  const neighbors = triangles.map(() => new Map<number, number>());
  for (const edge of edges) {
    const uses = incident.get(edge.join()) ?? [];
    if (uses.length === 1) boundary.push(edge);
    else if (uses.length === 2) {
      const [a, b] = uses;
      neighbors[a.triangle].set(b.triangle, -a.sign * b.sign);
      neighbors[b.triangle].set(a.triangle, -a.sign * b.sign);
    } else throw new RangeError('Invalid edge incidence');
  }
  for (const v of vertices)
    if (forest(simplexLink(complex, v)).components !== 1)
      throw new RangeError('Disconnected vertex link');
  const boundaryComponents = forest(simplicialComplex(boundary)).components;
  const orientation = new Map([[0, 1]]);
  let orientable = true;
  for (const [i, sign] of orientation) {
    for (const [j, s] of neighbors[i]) {
      if (!orientation.has(j)) orientation.set(j, s * sign);
      else if (orientation.get(j) !== s * sign) orientable = false;
    }
  }
  return {
    orientable,
    boundaryComponents,
    genus: (2 - boundaryComponents - simplicialEulerCharacteristic(complex)) / (orientable ? 2 : 1),
  };
}
