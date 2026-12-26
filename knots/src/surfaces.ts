import { analyzeDiagram, inspect, type PlanarDiagram } from './diagram.js';

/**
 * Trace oriented Seifert smoothings, returning cycles of unsigned edge labels.
 * @example seifertCircles(torusLink(2,3)).length // 2
 */
export function seifertCircles(diagram: PlanarDiagram): number[][] {
  analyzeDiagram(diagram);
  const next = new Map<number, number>();
  for (const [a, b, c, d] of diagram.crossings) {
    next.set(-a, Math.max(b, d));
    next.set(-Math.min(b, d), c);
  }
  const circles: number[][] = [];
  for (const first of next.keys()) {
    const path: number[] = [];
    let i = first;
    while (next.has(i)) {
      path.push(i);
      const j = next.get(i)!;
      next.delete(i);
      i = j;
    }
    circles.push(path);
  }
  for (let i = 0; i < (diagram.circles ?? 0); i++) circles.push([]);
  return circles;
}

/**
 * Upper bound on knot genus given by the orientable surface from Seifert's algorithm.
 * @example seifertGenusBound(torusLink(2,5)) // 2
 */
export function seifertGenusBound(diagram: PlanarDiagram): number {
  if (analyzeDiagram(diagram).components.length !== 1)
    throw new RangeError('Genus bound requires a knot');
  return (1 + diagram.crossings.length - seifertCircles(diagram).length) / 2;
}

/** Symmetric form constructed from a checkerboard shading. */
export interface GoeritzForm {
  matrix: bigint[][];
  correction: number;
}

/**
 * Reduced Goeritz matrix and Gordon–Litherland correction, component by component.
 * @example goeritzMatrix(torusLink(2,3)).matrix // [[3n]]
 */
export function goeritzMatrix(diagram: PlanarDiagram): GoeritzForm {
  const { peer, analysis } = inspect(diagram);
  if (peer.length > 4 * 128) throw new RangeError('Goeritz limit is 128 crossings');
  // Sector i lies just before port i in clockwise order. Colour it opposite
  // both the next sector at that vertex and the sector at the opposite port
  // of the same arc. Omit one white face from each connected projection.
  const colour = new Int8Array(peer.length);
  const omitted = new Set<number>();
  for (let start = 0; start < peer.length; start++) {
    if (colour[start]) continue;
    colour[start] = 1;
    omitted.add(start);
    const stack = [start];
    while (stack.length) {
      const i = stack.pop()!;
      for (const j of [peer[i], (i & ~3) | ((i + 1) & 3)]) {
        if (colour[j]) continue;
        colour[j] = -colour[i];
        stack.push(j);
      }
    }
  }
  const face = new Int32Array(peer.length).fill(-2);
  let size = 0;
  for (let start = 0; start < peer.length; start++) {
    if (colour[start] < 0 || face[start] !== -2) continue;
    const index = omitted.has(start) ? -1 : size++;
    let i = start;
    while (face[i] === -2) {
      face[i] = index;
      const j = peer[i];
      i = (j & ~3) | ((j + 1) & 3);
    }
  }
  const matrix = Array.from({ length: size }, () => Array<bigint>(size).fill(0n));
  let correction = 0;
  analysis.signs.forEach((sign, i) => {
    const eta = colour[4 * i];
    if (eta === sign) correction += eta;
    const corner = 4 * i + (eta === 1 ? 0 : 1);
    const a = face[corner],
      b = face[corner + 2];
    if (a >= 0) matrix[a][a] += BigInt(eta);
    if (b >= 0) matrix[b][b] += BigInt(eta);
    if (a >= 0 && b >= 0) {
      matrix[a][b] -= BigInt(eta);
      matrix[b][a] -= BigInt(eta);
    }
  });
  return { matrix, correction };
}

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}

// Symmetric elimination by congruence. Scale each Schur complement by a
// positive integer and remove common content to control coefficient growth.
function signature(a: bigint[][]): number {
  let result = 0;
  while (a.length) {
    let pivot = a.findIndex((row, i) => row[i] !== 0n);
    if (pivot === -1) {
      // All diagonal entries vanish. A nonzero off-diagonal entry makes e_i+e_j
      // a nonisotropic vector and can be used to expose a pivot.
      pivot = a.findIndex((row) => row.some((x) => x !== 0n));
      if (pivot < 0) break;
      const j = a[pivot].findIndex((x) => x !== 0n);
      a[pivot] = a[pivot].map((x, i) => x + a[j][i]);
      for (const row of a) row[pivot] += row[j];
    }
    const p = a[pivot][pivot],
      sign = p > 0n ? 1 : -1;
    result += sign;
    const rest = a.map((_, i) => i).filter((i) => i !== pivot);
    let content = 0n;
    const b = rest.map((i) =>
      rest.map((j) => {
        const x = BigInt(sign) * (p * a[i][j] - a[i][pivot] * a[pivot][j]);
        content = gcd(content, x);
        return x;
      })
    );
    a = content > 1n ? b.map((row) => row.map((x) => x / content)) : b;
  }
  return result;
}

/**
 * Ordinary oriented link signature, with the right-handed trefoil assigned −2.
 * @example linkSignature(torusLink(2,3)) // -2
 */
export function linkSignature(diagram: PlanarDiagram): number {
  const { matrix, correction } = goeritzMatrix(diagram);
  return signature(matrix) - correction;
}
