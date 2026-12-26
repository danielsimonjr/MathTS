import { Fraction } from '@danielsimonjr/mathts-core';

/** Integral coordinates of a weight in the fundamental weight basis. */
export type Weight = readonly number[];
/** Root, coroot, metric and Weyl group data for a finite Cartan type. */
export interface CartanData {
  rank: number;
  cartan: number[][];
  edges: { nodes: [number, number]; multiplicity: number; shortNode: number | null }[];
  simpleRoots: number[][];
  positiveRoots: number[][];
  positiveCoroots: number[][];
  highestRoot: number[];
  fundamentalWeights: Fraction[][];
  /** Half the squared simple root lengths, in units where the shortest root has square 2. */
  lengths: number[];
  exponents: number[];
  weylOrder: bigint;
}

/** Throw a range error when an input violates a Lie calculation constraint. */
export function check(value: unknown, message: string): asserts value {
  if (!value) throw new RangeError(message);
}
/** Validate the rank and integral Dynkin labels, requiring dominance by default. */
export function labels(data: CartanData, v: Weight, dominant = true): void {
  check(
    Array.isArray(v) &&
      v.length === data.rank &&
      Array.from(v).every(
        (x) => Number.isInteger(x) && Math.abs(x) <= 10000 && (!dominant || x >= 0)
      ),
    'Expected ' +
      (dominant ? 'dominant ' : '') +
      'integral Dynkin labels of the correct rank with magnitude at most 10000'
  );
}
/** Compute the coordinate pairing by summing products of corresponding entries. */
export function weightDot(a: Weight, b: Weight): number {
  return a.reduce((s, x, i) => s + x * b[i], 0);
}
/** Transpose the Cartan matrix to interchange root and coroot conventions. */
export function transposeCartan(m: number[][]): number[][] {
  return m.map((_, j) => m.map((r) => r[j]));
}
function units(n: number): number[][] {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Number(i === j)));
}

// The columns of C^-1 express the fundamental weights in simple roots.
function weights(c: number[][]): Fraction[][] {
  const eye = units(c.length);
  const a = c.map((row, i) => [...row, ...eye[i]].map((x) => new Fraction(x)));
  for (let i = 0; i < a.length; i++) {
    const p = a[i][i];
    a[i] = a[i].map((x) => x.div(p));
    for (let j = 0; j < a.length; j++) {
      if (j === i || a[j][i].isZero()) continue;
      const scale = a[j][i];
      a[j] = a[j].map((x, k) => x.sub(scale.mul(a[i][k])));
    }
  }
  return c.map((_, j) => a.map((r) => r[c.length + j]));
}

function diagram(type: string): { c: number[][]; lengths: number[] } {
  check(
    typeof type === 'string' && /^[A-G][1-9]\d?$/.test(type),
    'Expected a finite irreducible Cartan type'
  );
  const family = type[0],
    n = Number(type.slice(1));
  const valid =
    family === 'A' ||
    ((family === 'B' || family === 'C') && n >= 2) ||
    (family === 'D' && n >= 4) ||
    (family === 'E' && [6, 7, 8].includes(n)) ||
    type === 'F4' ||
    type === 'G2';
  check(valid && n <= 16, 'Unsupported Cartan type or rank above 16');
  const c = units(n).map((r) => r.map((x) => 2 * x));
  const lengths = Array<number>(n).fill(1);
  function edge(i: number, j: number) {
    c[i - 1][j - 1] = c[j - 1][i - 1] = -1;
  }
  if (family === 'E') {
    edge(1, 3);
    edge(2, 4);
    for (let i = 3; i < n; i++) edge(i, i + 1);
  } else {
    for (let i = 1; i < n; i++) edge(i, i + 1);
    if (family === 'D') {
      c[n - 2][n - 1] = c[n - 1][n - 2] = 0;
      edge(n - 2, n);
    }
  }
  if (family === 'B') {
    lengths.fill(2, 0, n - 1);
    c[n - 1][n - 2] = -2;
  } else if (family === 'C') {
    lengths[n - 1] = 2;
    c[n - 2][n - 1] = -2;
  } else if (type === 'F4') {
    lengths[0] = lengths[1] = 2;
    c[2][1] = -2;
  } else if (type === 'G2') {
    lengths[1] = 3;
    c[0][1] = -3;
  }
  return { c, lengths };
}

/**
 * Bourbaki numbering with C[i,j] = ⟨αᵢ∨, αⱼ⟩. Root and coroot coordinates use their own simple bases.
 * @example cartanData('E8').positiveRoots.length // 120
 */
export function cartanData(type: string): CartanData {
  const { c, lengths } = diagram(type);
  const n = c.length,
    dual = transposeCartan(c);
  const edges: CartanData['edges'] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (c[i][j]) {
        edges.push({
          nodes: [i + 1, j + 1],
          multiplicity: c[i][j] * c[j][i],
          shortNode: lengths[i] === lengths[j] ? null : lengths[i] < lengths[j] ? i + 1 : j + 1,
        });
      }
  const simpleRoots = units(n);
  const pairs = simpleRoots.map((root) => ({ root: [...root], coroot: [...root] }));
  const seen = new Set(pairs.map((x) => x.root.join()));
  // A positive root other than the simple root remains positive under a simple reflection.
  for (const { root, coroot } of pairs) {
    for (let i = 0; i < n; i++) {
      const r = root.slice();
      r[i] -= weightDot(c[i], root);
      if (r[i] < 0 || seen.has(r.join())) continue;
      const h = coroot.slice();
      h[i] -= weightDot(dual[i], coroot);
      seen.add(r.join());
      pairs.push({ root: r, coroot: h });
    }
  }
  const height = (v: Weight) => v.reduce((a, b) => a + b, 0);
  pairs.sort((a, b) => height(a.root) - height(b.root));
  const positiveRoots = pairs.map((x) => x.root);
  const highestRoot = positiveRoots.at(-1)!.slice();
  // The partition of root heights is dual to the partition of exponents.
  const counts = Array<number>(height(highestRoot) + 2).fill(0);
  for (const root of positiveRoots) counts[height(root)]++;
  const exponents: number[] = [];
  for (let i = 1; i < counts.length - 1; i++)
    for (let j = counts[i + 1]; j < counts[i]; j++) exponents.push(i);
  return {
    rank: n,
    cartan: c,
    edges,
    simpleRoots,
    positiveRoots,
    positiveCoroots: pairs.map((x) => x.coroot),
    highestRoot,
    fundamentalWeights: weights(c),
    lengths,
    exponents,
    weylOrder: exponents.reduce((a, e) => a * BigInt(e + 1), 1n),
  };
}

/** Weyl action on simple roots together with a reduced expression. */
export interface WeylElement {
  /** Columns are images of simple roots in simple-root coordinates. */
  matrix: number[][];
  reducedWord: number[];
  length: number;
}

/**
 * Multiply one-based simple reflections, rightmost acting first. Use 'longest' for the longest element.
 * @example weylElement('A2',[1,2,1,2]).length // 2
 */
export function weylElement(type: string, word: Weight | 'longest'): WeylElement {
  const { rank, cartan } = cartanData(type);
  const rows = units(rank);
  function multiply(i: number) {
    for (const row of rows) {
      const a = row[i];
      for (let j = 0; j < rank; j++) row[j] -= a * cartan[i][j];
    }
  }
  function descent(sign: number): number {
    return cartan.findIndex((_, j) => rows.some((r) => r[j] * sign > 0));
  }
  if (word === 'longest') {
    let i;
    while ((i = descent(1)) >= 0) multiply(i);
  } else {
    check(Array.isArray(word) && word.length <= 10000, 'Invalid Weyl word');
    for (const i of word) {
      check(Number.isInteger(i) && i >= 1 && i <= rank, 'Invalid reflection index');
      multiply(i - 1);
    }
  }
  const matrix = rows.map((r) => r.slice());
  const reducedWord: number[] = [];
  let i;
  while ((i = descent(-1)) >= 0) {
    multiply(i);
    reducedWord.push(i + 1);
  }
  return { matrix, reducedWord: reducedWord.reverse(), length: reducedWord.length };
}

/**
 * Enumerate a weight orbit in Dynkin labels, up to 50,000 distinct weights.
 * @example weylOrbit('A2',[1,0]) // [[1,0],[-1,1],[0,-1]]
 */
export function weylOrbit(type: string, weight: Weight): number[][] {
  const data = cartanData(type);
  labels(data, weight, false);
  const orbit = [[...weight]];
  const seen = new Set([weight.join()]);
  for (const v of orbit)
    for (let i = 0; i < v.length; i++) {
      if (!v[i]) continue;
      const image = v.map((x, j) => x - v[i] * data.cartan[j][i]);
      const key = image.join();
      if (seen.has(key)) continue;
      check(seen.size < 50000, 'Weyl orbit limit exceeded');
      seen.add(key);
      orbit.push(image);
    }
  return orbit;
}
