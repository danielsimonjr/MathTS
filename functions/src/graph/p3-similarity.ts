/**
 * Vertex neighborhood similarity measures (Wolfram Language parity, #1661):
 * - `VertexCorrelationSimilarity`
 * - `VertexCosineSimilarity`
 * - `VertexDiceSimilarity`
 * - `VertexJaccardSimilarity`
 *
 * Each measure accepts either `(graph, u, v)` to return the scalar similarity
 * between vertices `u` and `v`, or `(graph)` alone to return the full `n x n`
 * pairwise similarity matrix.
 *
 * @packageDocumentation
 */

import {
  p3IsEdgeDirected,
  p3NormalizeGraph,
  p3ResolveVertex,
  type P3Graph,
  type P3GraphInput,
  type P3VertexRef,
} from './p3-core.js';

function buildBinaryNeighborhoodMatrix(graph: P3Graph): Uint8Array[] {
  const n = graph.nodes.length;
  const rows: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(n));
  for (const edge of graph.edges) {
    const isDir = p3IsEdgeDirected(graph, edge);
    rows[edge.from][edge.to] = 1;
    if (!isDir) {
      rows[edge.to][edge.from] = 1;
    }
  }
  return rows;
}

function pairIntersectionAndDegrees(
  a: Uint8Array,
  b: Uint8Array
): { readonly inter: number; readonly degA: number; readonly degB: number } {
  let inter = 0;
  let degA = 0;
  let degB = 0;
  for (let k = 0; k < a.length; k++) {
    const av = a[k];
    const bv = b[k];
    degA += av;
    degB += bv;
    if (av === 1 && bv === 1) inter++;
  }
  return { inter, degA, degB };
}

function dicePair(a: Uint8Array, b: Uint8Array, sameVertex: boolean): number {
  const { inter, degA, degB } = pairIntersectionAndDegrees(a, b);
  const denom = degA + degB;
  if (denom === 0) return sameVertex ? 1 : 0;
  return (2 * inter) / denom;
}

function jaccardPair(a: Uint8Array, b: Uint8Array, sameVertex: boolean): number {
  const { inter, degA, degB } = pairIntersectionAndDegrees(a, b);
  const union = degA + degB - inter;
  if (union === 0) return sameVertex ? 1 : 0;
  return inter / union;
}

function cosinePair(a: Uint8Array, b: Uint8Array, sameVertex: boolean): number {
  const { inter, degA, degB } = pairIntersectionAndDegrees(a, b);
  if (degA === 0 || degB === 0) return sameVertex && degA === degB ? 1 : 0;
  return inter / Math.sqrt(degA * degB);
}

function correlationPair(a: Uint8Array, b: Uint8Array, sameVertex: boolean): number {
  const n = a.length;
  if (n === 0) return 0;
  const { inter, degA, degB } = pairIntersectionAndDegrees(a, b);
  const meanA = degA / n;
  const meanB = degB / n;
  const cov = inter - n * meanA * meanB;
  const varA = degA - n * meanA * meanA;
  const varB = degB - n * meanB * meanB;
  const denom = Math.sqrt(Math.max(0, varA * varB));
  if (denom === 0) {
    return sameVertex ? 1 : 0;
  }
  const r = cov / denom;
  return Math.max(-1, Math.min(1, r));
}

function computeSimilarity(
  input: P3GraphInput,
  u: P3VertexRef | undefined,
  v: P3VertexRef | undefined,
  label: string,
  pairFn: (a: Uint8Array, b: Uint8Array, sameVertex: boolean) => number
): number | number[][] {
  const graph = p3NormalizeGraph(input, label);
  const rows = buildBinaryNeighborhoodMatrix(graph);
  const n = rows.length;

  if (u !== undefined || v !== undefined) {
    if (u === undefined || v === undefined) {
      throw new TypeError(`${label}: provide either (graph) or (graph, u, v)`);
    }
    const iu = p3ResolveVertex(graph, u, label);
    const iv = p3ResolveVertex(graph, v, label);
    return pairFn(rows[iu], rows[iv], iu === iv);
  }

  const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    out[i][i] = pairFn(rows[i], rows[i], true);
    for (let j = i + 1; j < n; j++) {
      const val = pairFn(rows[i], rows[j], false);
      out[i][j] = val;
      out[j][i] = val;
    }
  }
  return out;
}

/**
 * Compute Pearson correlation similarity between vertex adjacency profiles.
 *
 * Mirrors Mathematica `VertexCorrelationSimilarity[g, u, v]` (or returns the
 * full `n x n` similarity matrix when called with `(g)` alone).
 *
 * @param input - Graph object or square adjacency matrix
 * @param u - Optional first vertex index or label
 * @param v - Optional second vertex index or label
 * @returns Scalar similarity in `[-1, 1]` when `(u, v)` given, else `n x n` matrix
 */
export function VertexCorrelationSimilarity(input: P3GraphInput): number[][];
export function VertexCorrelationSimilarity(
  input: P3GraphInput,
  u: P3VertexRef,
  v: P3VertexRef
): number;
export function VertexCorrelationSimilarity(
  input: P3GraphInput,
  u?: P3VertexRef,
  v?: P3VertexRef
): number | number[][] {
  return computeSimilarity(input, u, v, 'VertexCorrelationSimilarity', correlationPair);
}

/**
 * Compute cosine similarity between vertex neighborhoods.
 *
 * Mirrors Mathematica `VertexCosineSimilarity[g, u, v]`:
 * `|N(u) ∩ N(v)| / sqrt(|N(u)| * |N(v)|)` (or full `n x n` matrix when `(u, v)` omitted).
 *
 * @param input - Graph object or square adjacency matrix
 * @param u - Optional first vertex index or label
 * @param v - Optional second vertex index or label
 * @returns Scalar similarity in `[0, 1]` when `(u, v)` given, else `n x n` matrix
 */
export function VertexCosineSimilarity(input: P3GraphInput): number[][];
export function VertexCosineSimilarity(input: P3GraphInput, u: P3VertexRef, v: P3VertexRef): number;
export function VertexCosineSimilarity(
  input: P3GraphInput,
  u?: P3VertexRef,
  v?: P3VertexRef
): number | number[][] {
  return computeSimilarity(input, u, v, 'VertexCosineSimilarity', cosinePair);
}

/**
 * Compute Sørensen-Dice similarity between vertex neighborhoods.
 *
 * Mirrors Mathematica `VertexDiceSimilarity[g, u, v]`:
 * `2 * |N(u) ∩ N(v)| / (|N(u)| + |N(v)|)` (or full `n x n` matrix when `(u, v)` omitted).
 *
 * @param input - Graph object or square adjacency matrix
 * @param u - Optional first vertex index or label
 * @param v - Optional second vertex index or label
 * @returns Scalar similarity in `[0, 1]` when `(u, v)` given, else `n x n` matrix
 */
export function VertexDiceSimilarity(input: P3GraphInput): number[][];
export function VertexDiceSimilarity(input: P3GraphInput, u: P3VertexRef, v: P3VertexRef): number;
export function VertexDiceSimilarity(
  input: P3GraphInput,
  u?: P3VertexRef,
  v?: P3VertexRef
): number | number[][] {
  return computeSimilarity(input, u, v, 'VertexDiceSimilarity', dicePair);
}

/**
 * Compute Jaccard similarity between vertex neighborhoods.
 *
 * Mirrors Mathematica `VertexJaccardSimilarity[g, u, v]`:
 * `|N(u) ∩ N(v)| / |N(u) ∪ N(v)|` (or full `n x n` matrix when `(u, v)` omitted).
 *
 * @param input - Graph object or square adjacency matrix
 * @param u - Optional first vertex index or label
 * @param v - Optional second vertex index or label
 * @returns Scalar similarity in `[0, 1]` when `(u, v)` given, else `n x n` matrix
 */
export function VertexJaccardSimilarity(input: P3GraphInput): number[][];
export function VertexJaccardSimilarity(
  input: P3GraphInput,
  u: P3VertexRef,
  v: P3VertexRef
): number;
export function VertexJaccardSimilarity(
  input: P3GraphInput,
  u?: P3VertexRef,
  v?: P3VertexRef
): number | number[][] {
  return computeSimilarity(input, u, v, 'VertexJaccardSimilarity', jaccardPair);
}
