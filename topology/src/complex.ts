/** Vertex labels are nonnegative safe integers. Orient each face in increasing order. */
export type Simplex = readonly number[];
/** Nonempty faces in ascending dimension. The empty face is implicit. */
export interface SimplicialComplex {
  readonly levels: readonly (readonly Simplex[])[];
}

function canonical(face: Simplex): Simplex {
  const result = Array.from(face).sort((a, b) => a - b);
  if (result.some((v, i) => !Number.isSafeInteger(v) || v < 0 || v === result[i - 1]))
    throw new RangeError('Expected distinct nonnegative vertex labels');
  return Object.freeze(result);
}

/** Delete one vertex at a time in orientation order. */
export function boundaryFaces(face: Simplex): Simplex[] {
  return face.map((_, i) => face.filter((_, j) => j !== i));
}

/** Close a finite collection of facets under faces, capped at 16,384 nonempty faces. */
export function simplicialComplex(facets: Iterable<Simplex>): SimplicialComplex {
  const levels: Simplex[][] = [];
  const seen = new Set<string>();
  function visit(face: Simplex): void {
    if (!face.length || seen.has(face.join())) return;
    if (face.length > 14 || seen.size >= 16384) throw new RangeError('Complex size limit');
    seen.add(face.join());
    (levels[face.length - 1] ??= []).push(Object.freeze(face));
    for (const smaller of boundaryFaces(face)) visit(smaller);
  }
  for (const facet of facets) visit(canonical(facet));
  for (const level of levels) {
    level.sort((a, b) => {
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
      return 0;
    });
    Object.freeze(level);
  }
  return Object.freeze({ levels: Object.freeze(levels) });
}

/** Alternating face count, without the empty face. */
export function simplicialEulerCharacteristic(complex: SimplicialComplex): number {
  return complex.levels.reduce((sum, level, k) => sum + (k % 2 ? -1 : 1) * level.length, 0);
}

/** Restrict to simplices of dimension at most k. */
export function skeleton(complex: SimplicialComplex, k: number): SimplicialComplex {
  if (!Number.isSafeInteger(k) || k < -1) throw new RangeError('Invalid skeleton dimension');
  return Object.freeze({
    levels: Object.freeze(complex.levels.slice(0, k + 1)),
  });
}

function cofaces(complex: SimplicialComplex, face: Simplex): Simplex[] {
  const vertices = canonical(face);
  const found = complex.levels.flat().filter((f) => vertices.every((v) => f.includes(v)));
  if (!found.length && vertices.length) throw new RangeError('Missing face');
  return found;
}

/** All simplices containing a face and their subfaces. */
export function closedStar(complex: SimplicialComplex, face: Simplex): SimplicialComplex {
  return simplicialComplex(cofaces(complex, face));
}

/** Subcomplex of the closed star disjoint from the given face. */
export function simplexLink(complex: SimplicialComplex, face: Simplex): SimplicialComplex {
  return simplicialComplex(cofaces(complex, face).map((f) => f.filter((v) => !face.includes(v))));
}

/** Inclusion-maximal faces of the complex. */
export function facetsOf(complex: SimplicialComplex): Simplex[] {
  const all = complex.levels.flat();
  const proper = new Set(all.flatMap((f) => boundaryFaces(f).map((x) => x.join())));
  return all.filter((f) => !proper.has(f.join()));
}

/** Join complexes with disjoint labels. The empty complex is the identity. */
export function simplicialJoin(a: SimplicialComplex, b: SimplicialComplex): SimplicialComplex {
  const first = facetsOf(a),
    second = facetsOf(b);
  if (!first.length) return b;
  if (!second.length) return a;
  const left = new Set(a.levels[0].flat());
  if (b.levels[0].some(([v]) => left.has(v)))
    throw new RangeError('Join needs disjoint vertex sets');
  if (first.length * second.length > 16384) throw new RangeError('Complex size limit');
  return simplicialComplex(first.flatMap((f) => second.map((g) => [...f, ...g])));
}

/** Join with a single new vertex. */
export function simplexCone(complex: SimplicialComplex, apex: number): SimplicialComplex {
  return simplicialJoin(complex, simplicialComplex([[apex]]));
}

/** Join with two isolated vertices. */
export function simplicialSuspension(
  complex: SimplicialComplex,
  a: number,
  b: number
): SimplicialComplex {
  if (a === b) throw new RangeError('Expected distinct poles');
  return simplicialJoin(complex, simplicialComplex([[a], [b]]));
}

/** Boundary of an (n+1)-simplex, including the two-point zero sphere. */
export function sphereComplex(n: number): SimplicialComplex {
  if (!Number.isInteger(n) || n < 0 || n > 12)
    throw new RangeError('Sphere dimension out of range');
  return simplicialComplex(boundaryFaces(Array.from({ length: n + 2 }, (_, i) => i)));
}

/** Order complex of nonempty faces. New vertex labels index levels.flat(). */
export function barycentricSubdivision(complex: SimplicialComplex): SimplicialComplex {
  const indices = new Map(complex.levels.flat().map((f, i) => [f.join(), i]));
  function* chains(face: Simplex, tail: number[]): Generator<Simplex> {
    if (!face.length) {
      yield tail;
      return;
    }
    const path = [indices.get(face.join())!, ...tail];
    for (const sub of boundaryFaces(face)) yield* chains(sub, path);
  }
  function* maximal(): Generator<Simplex> {
    for (const facet of facetsOf(complex)) yield* chains(facet, []);
  }
  return simplicialComplex(maximal());
}
