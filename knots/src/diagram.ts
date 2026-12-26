/** Clockwise from the incoming overpass. Negative labels enter and positive labels leave. */
export type Crossing = readonly [number, number, number, number];
/** Each edge label occurs once with each sign. Circles without crossings are counted separately. */
export interface PlanarDiagram {
  readonly crossings: readonly Crossing[];
  readonly circles?: number;
}

/** Combinatorial data obtained by tracing the arcs and faces of a planar diagram. */
export interface DiagramAnalysis {
  /** Oriented lists of unsigned edge labels. Free circles are empty lists at the end. */
  components: number[][];
  signs: (1 | -1)[];
  writhe: number;
  /** Face count on the sphere for each connected projection, including free circles. */
  faces: number[];
}

const limit = 4096;
function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new RangeError(message);
}

/** Pair the two half-edges of each arc and verify the rotation system on each sphere. */
export function inspect(diagram: PlanarDiagram): { peer: number[]; analysis: DiagramAnalysis } {
  const { crossings, circles = 0 } = diagram;
  check(
    Array.isArray(crossings) &&
      crossings.length <= limit &&
      Number.isInteger(circles) &&
      circles >= 0 &&
      circles <= limit,
    'Expected at most 4096 crossings and 4096 isolated circles'
  );
  const n = 4 * crossings.length;
  const peer: number[] = new Array(n);
  const index = new Map<number, number>();
  const signs: (1 | -1)[] = [];
  for (const c of crossings) {
    check(
      Array.isArray(c) && c.length === 4 && c[0] < 0 && c[2] > 0 && c[1] < 0 !== c[3] < 0,
      'Expected clockwise oriented crossing with incoming overpass first'
    );
    for (const edge of c) {
      check(
        Number.isSafeInteger(edge) && edge !== 0 && !index.has(edge),
        'Expected distinct signed nonzero safe edge labels'
      );
      index.set(edge, index.size);
    }
    signs.push(c[1] < 0 ? 1 : -1);
  }
  for (const [edge, i] of index) {
    const j = index.get(-edge);
    check(j !== undefined, 'Every edge needs an incoming and outgoing end');
    peer[i] = j;
  }
  // Traverse faces by crossing the arc, then turning one clockwise position.
  // Counting separately keeps the Euler test valid for disconnected projections.
  const faces: number[] = [];
  const reached = new Uint8Array(crossings.length);
  const walked = new Uint8Array(n);
  for (let root = 0; root < crossings.length; root++) {
    if (reached[root]) continue;
    const stack = [root];
    let vertices = 0,
      count = 0;
    while (stack.length) {
      const v = stack.pop()!;
      if (reached[v]) continue;
      reached[v] = 1;
      vertices++;
      for (let i = 4 * v; i < 4 * v + 4; i++) {
        stack.push(peer[i] >> 2);
        if (walked[i]) continue;
        count++;
        let j = i;
        while (!walked[j]) {
          walked[j] = 1;
          const k = peer[j];
          j = (k & ~3) | ((k + 1) & 3);
        }
      }
    }
    // A four-valent projection has E = 2V, including loops and parallel edges.
    check(count === vertices + 2, 'Nonplanar cyclic crossing order');
    faces.push(count);
  }
  const components: number[][] = [];
  walked.fill(0);
  for (const [edge, i] of index) {
    if (edge > 0 || walked[i]) continue;
    const path: number[] = [];
    let j = i;
    while (!walked[j]) {
      walked[j] = 1;
      path.push(-crossings[j >> 2][j & 3]);
      j = peer[j ^ 2];
    }
    components.push(path);
  }
  for (let i = 0; i < circles; i++) {
    components.push([]);
    faces.push(2);
  }
  return {
    peer,
    analysis: { signs, components, faces, writhe: signs.reduce<number>((sum, s) => sum + s, 0) },
  };
}

/**
 * Validate the oriented planar diagram, then trace components, crossing signs and faces.
 * @example analyzeDiagram(braidClosure(2,[1,1])).components.length // 2
 */
export function analyzeDiagram(diagram: PlanarDiagram): DiagramAnalysis {
  return inspect(diagram).analysis;
}

/**
 * Sum the oriented crossing signs, counting self-crossings as well.
 * @example writhe(braidClosure(2,[-1])) // -1
 */
export function writhe(diagram: PlanarDiagram): number {
  return analyzeDiagram(diagram).writhe;
}

/**
 * Half the signed crossing sum between two distinct zero-based components.
 * @example linkingNumber(braidClosure(2,[1,1])) // 1
 */
export function linkingNumber(diagram: PlanarDiagram, first = 0, second = 1): number {
  const { components, signs } = analyzeDiagram(diagram);
  check(
    first !== second &&
      [first, second].every((i) => Number.isInteger(i) && i >= 0 && i < components.length),
    'Expected two distinct component indices'
  );
  const a = new Set(components[first]),
    b = new Set(components[second]);
  let sum = 0;
  diagram.crossings.forEach(([over, under], i) => {
    const u = Math.abs(under);
    if ((a.has(-over) && b.has(u)) || (b.has(-over) && a.has(u))) sum += signs[i];
  });
  return sum / 2;
}

/**
 * Exchange overpasses and underpasses while preserving oriented arcs.
 * @example writhe(mirrorDiagram(braidClosure(2,[1]))) // -1
 */
export function mirrorDiagram(diagram: PlanarDiagram): PlanarDiagram {
  analyzeDiagram(diagram);
  return {
    ...diagram,
    crossings: diagram.crossings.map(([a, b, c, d]) => (b < 0 ? [b, c, d, a] : [d, a, b, c])),
  };
}

/**
 * Splice one oriented arc of each knot. Reject links with multiple components.
 * @example writhe(connectedSum(torusLink(2,3),torusLink(2,-3))) // 0
 */
export function connectedSum(a: PlanarDiagram, b: PlanarDiagram): PlanarDiagram {
  const left = analyzeDiagram(a),
    right = analyzeDiagram(b);
  check(
    left.components.length === 1 && right.components.length === 1,
    'Connected sum requires two knots'
  );
  if (!a.crossings.length) return b;
  if (!b.crossings.length) return a;
  check(a.crossings.length + b.crossings.length <= limit, 'Connected sum exceeds crossing limit');
  const edges = [left.components[0], right.components[0]];
  const ids = edges.map(
    (path, i) => new Map(path.map((e, j) => [e, 1 + j + (i ? edges[0].length : 0)]))
  );
  const crossings = [a, b].flatMap((knot, i) => {
    function rename(e: number): number {
      if (e === -edges[i][0]) return -ids[1 - i].get(edges[1 - i][0])!;
      return Math.sign(e) * ids[i].get(Math.abs(e))!;
    }
    return knot.crossings.map(([p, q, r, s]): Crossing => [
      rename(p),
      rename(q),
      rename(r),
      rename(s),
    ]);
  });
  return { crossings };
}

/** Validate a signed braid word against its strand count. */
export function checkWord(strands: number, word: readonly number[]): void {
  check(
    Number.isInteger(strands) &&
      strands > 0 &&
      strands <= limit &&
      Array.isArray(word) &&
      word.length <= limit,
    'Expected 1 to 4096 strands and at most 4096 generators'
  );
  for (const g of word)
    check(Number.isInteger(g) && g !== 0 && Math.abs(g) < strands, 'Invalid braid generator');
}

/**
 * Cancel adjacent inverse generators. This is free reduction only.
 * @example reduceBraidWord(3,[1,2,-2,-1]) // []
 */
export function reduceBraidWord(strands: number, word: readonly number[]): number[] {
  checkWord(strands, word);
  const result: number[] = [];
  for (const g of word) {
    if (result.at(-1) === -g) result.pop();
    else result.push(g);
  }
  return result;
}

/**
 * Close a downward braid. A positive generator passes the left strand over the right one.
 * @example braidClosure(3,[1]).circles // 1
 */
export function braidClosure(strands: number, word: readonly number[]): PlanarDiagram {
  checkWord(strands, word);
  const ends = Array.from({ length: strands }, (_, i) => i + 1);
  let edge = strands;
  const rows = word.map((g): Crossing => {
    const i = Math.abs(g) - 1;
    const left = ends[i],
      right = ends[i + 1];
    const belowLeft = ++edge,
      belowRight = ++edge;
    ends[i] = belowLeft;
    ends[i + 1] = belowRight;
    return g > 0 ? [-left, -right, belowRight, belowLeft] : [-right, belowRight, belowLeft, -left];
  });
  const close = (e: number) => (e < 0 && -e <= strands ? -ends[-e - 1] : e);
  return {
    crossings: rows.map(([a, b, c, d]) => [close(a), close(b), c, close(d)]),
    circles: ends.filter((e) => e <= strands).length,
  };
}

/**
 * Close the p-strand braid (σ₁ ⋯ σₚ₋₁)^q. Negative powers use the inverse word.
 * @example analyzeDiagram(torusLink(4,6)).components.length // 2
 */
export function torusLink(p: number, q: number): PlanarDiagram {
  checkWord(p, []);
  check(
    Number.isSafeInteger(q) && Math.abs(q) * (p - 1) <= limit,
    'Expected a safe torus exponent within the crossing limit'
  );
  return braidClosure(
    p,
    Array.from({ length: Math.abs(q) * (p - 1) }, (_, i) =>
      q < 0 ? -(p - 1 - (i % (p - 1))) : 1 + (i % (p - 1))
    )
  );
}
