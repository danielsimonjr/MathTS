/**
 * Graph of the skeleton of a binary image (#1661).
 *
 * @packageDocumentation
 */

import type { NativeMatrixInput } from '../../matrix-functions/acceleration/native-matrix-rows.js';
import type { Graph } from '../parity-1659/graph-object.js';
import type { GraphEdge, GraphNode } from '../parity-1659/types.js';
import { finiteMatrixRows } from '../parity-1660/graph-families.js';
import { makeGraph } from '../parity-1660/graph-internals.js';

/** Options for {@link morphologicalGraph}. */
export interface MorphologicalGraphOptions {
  /** Pixels above this value are foreground (default 0). */
  readonly threshold?: number;
  /** `false` takes the image as a skeleton already and does not thin it. Default `true`. */
  readonly thin?: boolean;
}

/** Offsets of the eight neighbours, counterclockwise from the right. */
const AROUND: readonly (readonly [number, number])[] = [
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
];

/** Foreground flags with a border of background pixels. */
interface PaddedImage {
  readonly on: Uint8Array;
  readonly width: number;
  /** Index offsets of the eight neighbours, as in `AROUND`. */
  readonly step: readonly number[];
}

/**
 * Thinning of Guo and Hall (1989) in the form of Lam, Lee and Suen (1992): two alternating passes
 * delete border pixels that no path needs, until nothing changes. The number of 8-connected
 * components stays the same.
 */
function thinInPlace({ on, step }: PaddedImage): void {
  const b = new Uint8Array(8);
  const removable = (at: number, pass: number): boolean => {
    for (let i = 0; i < 8; i++) b[i] = on[at + step[i]];
    let crossings = 0;
    let n1 = 0;
    let n2 = 0;
    for (let i = 0; i < 8; i += 2) {
      if (b[i] === 0 && (b[i + 1] === 1 || b[(i + 2) % 8] === 1)) crossings++;
      n1 += b[i] | b[i + 1];
      n2 += b[i + 1] | b[(i + 2) % 8];
    }
    if (crossings !== 1) return false;
    const few = Math.min(n1, n2);
    if (few < 2 || few > 3) return false;
    // The second pass uses the condition of the first one turned by 180 degrees.
    const t = pass * 4;
    return !((b[1 + t] === 1 || b[2 + t] === 1 || b[(7 + t) % 8] === 0) && b[t] === 1);
  };
  for (let changed = true; changed;) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      const gone: number[] = [];
      for (let at = 0; at < on.length; at++) if (on[at] === 1 && removable(at, pass)) gone.push(at);
      for (const at of gone) on[at] = 0;
      if (gone.length > 0) changed = true;
    }
  }
}

/**
 * Graph of the branches of the shapes in a binary image (Wolfram `MorphologicalGraph`).
 *
 * The shapes are thinned to lines one pixel wide. End pixels, isolated pixels and groups of
 * touching branch pixels become the vertices, and each line of pixels between them an edge. A closed
 * line without a branch becomes one vertex with a loop. Pixels touch across their sides and corners.
 *
 * @param image - Matrix of pixel values, row 0 at the top
 * @param options - Threshold, and whether to thin
 * @returns An undirected graph, possibly with loops and parallel edges. A vertex has its pixels
 *   (`[row, column]`) in the attribute `pixels` and the mean position in `coordinates` as
 *   `[column + 1/2, rows - row - 1/2]`. An edge has its number of pixels as the weight and the
 *   pixels in order in the attribute `pixels`.
 *
 * @example
 * morphologicalGraph([[1, 0, 1], [0, 1, 0], [0, 1, 0]]).degree(); // [1, 1, 1, 3]
 */
export function morphologicalGraph(
  image: NativeMatrixInput<number[][]>,
  options: MorphologicalGraphOptions = {}
): Graph {
  const rows = finiteMatrixRows('morphologicalGraph', image);
  const threshold = options.threshold ?? 0;
  if (typeof threshold !== 'number' || Number.isNaN(threshold)) {
    throw new TypeError('morphologicalGraph: threshold must be a number');
  }
  const height = rows.length;
  const width = (height === 0 ? 0 : rows[0].length) + 2;
  const on = new Uint8Array(width * (height + 2));
  rows.forEach((row, r) => {
    row.forEach((x, c) => {
      if (x > threshold) on[(r + 1) * width + c + 1] = 1;
    });
  });
  const picture: PaddedImage = { on, width, step: AROUND.map(([r, c]) => r * width + c) };
  if (options.thin !== false) thinInPlace(picture);
  return traceSkeleton(picture, height);
}

function traceSkeleton({ on, width, step }: PaddedImage, height: number): Graph {
  const touching = (at: number): number[] => step.map((d) => at + d).filter((p) => on[p] === 1);
  const pixels = [...on.keys()].filter((at) => on[at] === 1);
  const isLine = new Uint8Array(on.length);
  for (const at of pixels) if (touching(at).length === 2) isLine[at] = 1;

  // Vertices: connected groups of pixels that are not on a line.
  const owner = new Int32Array(on.length).fill(-1);
  const groups: number[][] = [];
  const addGroup = (seed: number): void => {
    const group = [seed];
    owner[seed] = groups.length;
    for (let head = 0; head < group.length; head++) {
      for (const p of touching(group[head])) {
        if (isLine[p] === 0 && owner[p] === -1) {
          owner[p] = groups.length;
          group.push(p);
        }
      }
    }
    groups.push(group);
  };
  for (const at of pixels) if (isLine[at] === 0 && owner[at] === -1) addGroup(at);

  const place = (at: number): [number, number] => [Math.floor(at / width) - 1, (at % width) - 1];
  const edges: GraphEdge[] = [];
  const used = new Uint8Array(on.length);
  const follow = (start: number, from: number): void => {
    // A line pixel has two neighbours, so the way on is always the other one.
    const line = [from];
    used[from] = 1;
    let before = start;
    let at = from;
    for (;;) {
      const [a, b] = touching(at);
      const next = a === before ? b : a;
      before = at;
      at = next;
      if (owner[at] !== -1) break;
      used[at] = 1;
      line.push(at);
    }
    edges.push({
      from: owner[start],
      to: owner[at],
      weight: line.length,
      attributes: { pixels: line.map(place) },
    });
  };
  const followAll = (id: number): void => {
    for (const at of groups[id]) {
      for (const p of touching(at)) if (isLine[p] === 1 && used[p] === 0) follow(at, p);
    }
  };
  const branched = groups.length;
  for (let id = 0; id < branched; id++) followAll(id);
  // What is left are closed lines.
  for (const at of pixels) {
    if (isLine[at] === 0 || used[at] === 1) continue;
    isLine[at] = 0;
    owner[at] = groups.length;
    groups.push([at]);
    followAll(groups.length - 1);
  }
  const nodes: GraphNode[] = groups.map((group, id) => {
    const own = group.sort((a, b) => a - b).map(place);
    const row = own.reduce((acc, p) => acc + p[0], 0) / own.length;
    const column = own.reduce((acc, p) => acc + p[1], 0) / own.length;
    return {
      id,
      attributes: { pixels: own, coordinates: [column + 0.5, height - row - 0.5] },
    };
  });
  return makeGraph(false, nodes, edges);
}
