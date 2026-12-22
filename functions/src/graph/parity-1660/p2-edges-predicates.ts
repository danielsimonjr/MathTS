/**
 * Edge accessors, edge editing, styling/tagging/labeling metadata, and graph
 * predicates for `#1660` (`FN-GRAPH-1-p2`).
 *
 * Implements Mathematica / Wolfram Language parity for:
 * `EdgeList`, `EdgeRules`, `EdgeIndex`, `EdgeQ`, `EdgeWeight`, `EdgeWeightedGraphQ`,
 * `EdgeTags`, `EdgeTaggedGraphQ`, `EdgeLabels`, `EdgeStyle`, `EdgeShapeFunction`,
 * `EdgeContract`, `EdgeDelete`, `GraphQ`, `EmptyGraphQ`, `LoopFreeGraphQ`,
 * `EulerianGraphQ`, `EdgeCoverQ`, `IndependentEdgeSetQ`, `IndependentVertexSetQ`,
 * `GraphDensity`, and `GraphReciprocity`.
 *
 * @packageDocumentation
 */
import {
  isGraphP2Object,
  p2AssertFinite,
  p2CreateGraph,
  p2EdgeMatches,
  p2NormalizeGraph,
  p2ReadEdgeLabel,
  p2ReadEdgeStyle,
  p2ReadEdgeTag,
  p2ResolveEdgeSpec,
  p2ResolveVertex,
  p2SimpleAdjLists,
  p2WeakComponents,
  type GraphP2Edge,
  type GraphP2EdgeSpec,
  type GraphP2Input,
  type GraphP2Node,
  type GraphP2Object,
  type GraphP2VertexRef,
} from './p2-core.js';

/** Structured edge rule entry returned by {@link edgeRules}. */
export interface GraphP2EdgeRule {
  /** Source vertex index or name. */
  readonly from: GraphP2VertexRef;
  /** Target vertex index or name. */
  readonly to: GraphP2VertexRef;
  /** Whether the edge is directed (`true` -> `u -> v`, `false` -> `u <-> v`). */
  readonly directed: boolean;
  /** Numeric edge weight. */
  readonly weight: number;
  /** Optional edge tag when present. */
  readonly tag?: string | number;
}

/** Options for {@link edgeList} and {@link edgeRules}. */
export interface GraphP2EdgeListOptions {
  /** Include edge tags as a 3rd tuple element `[u, v, tag]` when present (default: auto if edge-tagged). */
  readonly includeTag?: boolean;
  /** Emit vertex string names when defined instead of numeric indices (default `false`). */
  readonly useNames?: boolean;
}

/** Options for {@link edgeIndex}. */
export interface GraphP2EdgeIndexOptions {
  /** Return 1-based index matching Wolfram `EdgeIndex` (default `false`, 0-based). */
  readonly oneBased?: boolean;
}

/** Options for {@link edgeContract}. */
export interface GraphP2EdgeContractOptions {
  /** Remove self-loops created by contraction (default `false`, matching Wolfram `EdgeContract`). */
  readonly removeSelfLoops?: boolean;
  /** Deduplicate parallel edges created by contraction (default `false`). */
  readonly simple?: boolean;
}

/**
 * Return the list of edges of `input` as `[u, v]` (or `[u, v, tag]` for edge-tagged graphs),
 * matching Wolfram `EdgeList[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ includeTag?, useNames? }`.
 * @returns Ordered array of edge tuples.
 * @throws TypeError if `input` is not a valid graph or adjacency matrix.
 */
export function edgeList(
  input: GraphP2Input,
  options: GraphP2EdgeListOptions = {}
): Array<
  [GraphP2VertexRef, GraphP2VertexRef] | [GraphP2VertexRef, GraphP2VertexRef, string | number]
> {
  const g = p2NormalizeGraph('edgeList', input);
  const useNames = options.useNames ?? false;
  const tagged = options.includeTag ?? edgeTaggedGraphQ(input);
  const fmt = (id: number): GraphP2VertexRef =>
    useNames && g.nodes[id].name !== undefined ? g.nodes[id].name : id;

  return g.edges.map((e) => {
    const u = fmt(e.from);
    const v = fmt(e.to);
    const tag = p2ReadEdgeTag(e);
    if (tagged && tag !== undefined) {
      return [u, v, tag];
    }
    return [u, v];
  });
}

/**
 * Return structured edge rules `{ from, to, directed, weight, tag? }` for every edge of `input`,
 * matching Wolfram `EdgeRules[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param options - Optional `{ useNames? }`.
 * @returns Array of {@link GraphP2EdgeRule} objects.
 * @throws TypeError if `input` is not a valid graph or adjacency matrix.
 */
export function edgeRules(
  input: GraphP2Input,
  options: GraphP2EdgeListOptions = {}
): GraphP2EdgeRule[] {
  const g = p2NormalizeGraph('edgeRules', input);
  const useNames = options.useNames ?? false;
  const fmt = (id: number): GraphP2VertexRef =>
    useNames && g.nodes[id].name !== undefined ? g.nodes[id].name : id;
  return g.edges.map((e) => {
    const tag = p2ReadEdgeTag(e);
    return {
      from: fmt(e.from),
      to: fmt(e.to),
      directed: g.directed,
      weight: e.weight,
      ...(tag !== undefined ? { tag } : {}),
    };
  });
}

/**
 * Return the index of `edge` in `input` (0-based by default, or 1-based with `{ oneBased: true }`),
 * returning `-1` if the edge is absent, matching Wolfram `EdgeIndex[g, e]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param edge - Edge tuple `[u, v, tag?]` or `{ from, to, tag? }`.
 * @param options - Optional `{ oneBased? }`.
 * @returns Edge index (`-1` when not found).
 * @throws TypeError if `input` or `edge` has an invalid type.
 * @throws RangeError if vertex endpoints are out of bounds.
 */
export function edgeIndex(
  input: GraphP2Input,
  edge: GraphP2EdgeSpec,
  options: GraphP2EdgeIndexOptions = {}
): number {
  const g = p2NormalizeGraph('edgeIndex', input);
  const { from, to, tag, hasTag } = p2ResolveEdgeSpec('edgeIndex', g, edge);
  const offset = options.oneBased ? 1 : 0;
  for (let i = 0; i < g.edges.length; i++) {
    if (p2EdgeMatches(g.edges[i], from, to, g.directed, hasTag, tag)) {
      return i + offset;
    }
  }
  return -1;
}

/**
 * Test whether `edge` is present in `input`, matching Wolfram `EdgeQ[g, e]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param edge - Edge tuple `[u, v, tag?]` or `{ from, to, tag? }`.
 * @returns `true` if `edge` exists in `input`, `false` otherwise.
 * @throws TypeError if `input` or `edge` has an invalid type.
 */
export function edgeQ(input: GraphP2Input, edge: GraphP2EdgeSpec): boolean {
  const g = p2NormalizeGraph('edgeQ', input);
  try {
    const { from, to, tag, hasTag } = p2ResolveEdgeSpec('edgeQ', g, edge);
    for (let i = 0; i < g.edges.length; i++) {
      if (p2EdgeMatches(g.edges[i], from, to, g.directed, hasTag, tag)) {
        return true;
      }
    }
    return false;
  } catch (err) {
    if (err instanceof RangeError) return false;
    throw err;
  }
}

/**
 * Read edge weights from `input` or return a new graph with updated edge weights,
 * matching Wolfram `EdgeWeight`:
 *
 * - `edgeWeight(g)` -> numeric array of all edge weights in edge order.
 * - `edgeWeight(g, edge)` -> numeric weight of a specific edge `[u, v, tag?]` or `{ from, to, tag? }`.
 * - `edgeWeight(g, edge, weight)` -> new {@link GraphP2Object} with that edge's weight updated.
 * - `edgeWeight(g, weights)` (number array of length `|E|`, or function `(edge, idx) => number`) ->
 *   returns a new {@link GraphP2Object} with updated edge weights and `annotations.edgeWeighted = true`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param edgeOrWeights - Optional edge spec (getter / 3-arg setter) or weights array/callback (setter).
 * @param weight - Optional new finite weight for `edgeOrWeights` (3-arg single-edge setter).
 * @returns Weight array, single weight, or updated {@link GraphP2Object}.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if weight count mismatches `|E|`, any weight is non-finite, or edge is not found.
 */
export function edgeWeight(input: GraphP2Input): number[];
export function edgeWeight(input: GraphP2Input, edge: GraphP2EdgeSpec): number;
export function edgeWeight(
  input: GraphP2Input,
  edge: GraphP2EdgeSpec,
  weight: number
): GraphP2Object;
export function edgeWeight(
  input: GraphP2Input,
  weights: readonly number[] | ((edge: GraphP2Edge, index: number) => number)
): GraphP2Object;
export function edgeWeight(
  input: GraphP2Input,
  edgeOrWeights?:
    GraphP2EdgeSpec | readonly number[] | ((edge: GraphP2Edge, index: number) => number),
  weight?: number
): number[] | number | GraphP2Object {
  const g = p2NormalizeGraph('edgeWeight', input);
  if (edgeOrWeights === undefined) {
    return g.edges.map((e) => e.weight);
  }
  if (weight !== undefined) {
    const newW = p2AssertFinite('edgeWeight', 'weight', weight);
    const { from, to, tag, hasTag } = p2ResolveEdgeSpec('edgeWeight', g, edgeOrWeights);
    let found = false;
    const newEdges: GraphP2Edge[] = g.edges.map((e) => {
      if (!found && p2EdgeMatches(e, from, to, g.directed, hasTag, tag)) {
        found = true;
        return { ...e, weight: newW };
      }
      return e;
    });
    if (!found) {
      throw new RangeError(`edgeWeight: edge (${from}, ${to}) not found in graph`);
    }
    return p2CreateGraph(g.nodes, newEdges, g.directed, { ...g.annotations, edgeWeighted: true });
  }
  if (typeof edgeOrWeights === 'function') {
    const newEdges: GraphP2Edge[] = g.edges.map((e, idx) => {
      const w = p2AssertFinite('edgeWeight', `weight(${idx})`, edgeOrWeights(e, idx));
      return { ...e, weight: w };
    });
    return p2CreateGraph(g.nodes, newEdges, g.directed, { ...g.annotations, edgeWeighted: true });
  }
  // Distinguish a weight array of numbers from a 2/3-element edge tuple `[u, v, tag?]`:
  // if it is an array of length === g.edges.length AND (length !== 2 && length !== 3, or caller passes weights)
  // wait: when g.edges.length === 2 or 3, we check whether the user passed a single edge spec vs weight vector:
  // If an array has length === g.edges.length and every element is a number:
  //   - If g.edges.length !== 2 && g.edges.length !== 3 -> definitely a weight vector!
  //   - If an entry is non-integer or out of vertex bounds [0, n-1] -> definitely a weight vector!
  //   - Otherwise, if it matches an edge in `g`, treat as edge getter; else if length === g.edges.length treat as weights.
  if (Array.isArray(edgeOrWeights)) {
    const allNum = edgeOrWeights.every((x) => typeof x === 'number');
    const isTupleLen = edgeOrWeights.length === 2 || edgeOrWeights.length === 3;
    const u0 = edgeOrWeights[0];
    const v0 = edgeOrWeights[1];
    const t0 = edgeOrWeights[2];
    const isValidEdgeTuple =
      isTupleLen &&
      (typeof u0 === 'string' ||
        (typeof u0 === 'number' && Number.isSafeInteger(u0) && u0 >= 0 && u0 < g.n)) &&
      (typeof v0 === 'string' ||
        (typeof v0 === 'number' && Number.isSafeInteger(v0) && v0 >= 0 && v0 < g.n)) &&
      (edgeOrWeights.length === 2 || typeof t0 === 'string' || typeof t0 === 'number');

    let matchesExistingEdge = false;
    if (isValidEdgeTuple) {
      const candidate: GraphP2EdgeSpec = edgeOrWeights.length === 2 ? [u0, v0] : [u0, v0, t0];
      matchesExistingEdge = edgeQ(input, candidate);
    }

    if (
      allNum &&
      (!isValidEdgeTuple || (edgeOrWeights.length === g.edges.length && !matchesExistingEdge))
    ) {
      if (edgeOrWeights.length !== g.edges.length) {
        throw new RangeError(
          `edgeWeight: weights length (${edgeOrWeights.length}) must match edge count (${g.edges.length})`
        );
      }
      const newEdges: GraphP2Edge[] = g.edges.map((e, idx) => ({
        ...e,
        weight: p2AssertFinite('edgeWeight', `weights[${idx}]`, edgeOrWeights[idx]),
      }));
      return p2CreateGraph(g.nodes, newEdges, g.directed, { ...g.annotations, edgeWeighted: true });
    }
  }

  const { from, to, tag, hasTag } = p2ResolveEdgeSpec('edgeWeight', g, edgeOrWeights);
  for (let i = 0; i < g.edges.length; i++) {
    if (p2EdgeMatches(g.edges[i], from, to, g.directed, hasTag, tag)) {
      return g.edges[i].weight;
    }
  }
  throw new RangeError(`edgeWeight: edge (${from}, ${to}) not found in graph`);
}

/**
 * Test whether `input` is an edge-weighted graph, matching Wolfram `EdgeWeightedGraphQ[g]`.
 *
 * Returns `true` when `annotations.edgeWeighted === true` or any edge has a weight `!== 1`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns `true` if `input` is edge-weighted, `false` otherwise.
 */
export function edgeWeightedGraphQ(input: GraphP2Input): boolean {
  const g = p2NormalizeGraph('edgeWeightedGraphQ', input);
  if (g.annotations.edgeWeighted === true) return true;
  for (let i = 0; i < g.edges.length; i++) {
    if (g.edges[i].weight !== 1) return true;
  }
  return false;
}

/**
 * Read edge tags for all edges in `input` or for all edges connecting a specific pair `[u, v]`,
 * matching Wolfram `EdgeTags[g]` and `EdgeTags[g, e]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param pair - Optional `[u, v]` or `{ from, to }` pair to filter tags by endpoints.
 * @returns Array of edge tags (`undefined` entries omitted when filtering by pair).
 * @throws TypeError if `input` or `pair` has an invalid type.
 */
export function edgeTags(
  input: GraphP2Input,
  pair?:
    | readonly [GraphP2VertexRef, GraphP2VertexRef]
    | { readonly from: GraphP2VertexRef; readonly to: GraphP2VertexRef }
): Array<string | number | undefined> {
  const g = p2NormalizeGraph('edgeTags', input);
  if (pair === undefined) {
    return g.edges.map((e) => p2ReadEdgeTag(e));
  }
  const { from, to } = p2ResolveEdgeSpec('edgeTags', g, pair);
  const out: Array<string | number> = [];
  for (let i = 0; i < g.edges.length; i++) {
    if (p2EdgeMatches(g.edges[i], from, to, g.directed, false, undefined)) {
      const tag = p2ReadEdgeTag(g.edges[i]);
      if (tag !== undefined) out.push(tag);
    }
  }
  return out;
}

/**
 * Test whether `input` is an edge-tagged graph, matching Wolfram `EdgeTaggedGraphQ[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns `true` if `annotations.edgeTagged === true` or any edge has a tag.
 */
export function edgeTaggedGraphQ(input: GraphP2Input): boolean {
  const g = p2NormalizeGraph('edgeTaggedGraphQ', input);
  if (g.annotations.edgeTagged === true) return true;
  for (let i = 0; i < g.edges.length; i++) {
    if (p2ReadEdgeTag(g.edges[i]) !== undefined) return true;
  }
  return false;
}

/**
 * Read or attach edge labels on a graph, matching Wolfram `EdgeLabels`:
 *
 * - `edgeLabels(g)` -> array of label values per edge (`null` if unlabeled).
 * - `edgeLabels(g, edge, label)` -> new {@link GraphP2Object} with that edge's label updated.
 * - `edgeLabels(g, spec)` -> new {@link GraphP2Object} with edge labels set from:
 *   - `'Name'` (`"u->v"` / `"u<->v"`), `'EdgeWeight'`, `'EdgeTag'`, or `'Index'`
 *   - array of length `|E|`
 *   - function `(edge, idx) => label`
 *
 * @param input - Graph object or square adjacency matrix.
 * @param labels - Optional label preset, array of labels, callback, or edge spec (3-arg setter).
 * @param singleLabel - Optional label value for the edge specified in `labels` (3-arg setter).
 * @returns Label array (getter) or updated {@link GraphP2Object} (setter).
 */
export function edgeLabels(input: GraphP2Input): unknown[];
export function edgeLabels(
  input: GraphP2Input,
  edge: GraphP2EdgeSpec,
  label: unknown
): GraphP2Object;
export function edgeLabels(
  input: GraphP2Input,
  labels:
    | 'Name'
    | 'EdgeWeight'
    | 'EdgeTag'
    | 'Index'
    | readonly unknown[]
    | ((edge: GraphP2Edge, index: number) => unknown)
): GraphP2Object;
export function edgeLabels(
  input: GraphP2Input,
  labels?:
    | 'Name'
    | 'EdgeWeight'
    | 'EdgeTag'
    | 'Index'
    | GraphP2EdgeSpec
    | readonly unknown[]
    | ((edge: GraphP2Edge, index: number) => unknown),
  singleLabel?: unknown
): unknown[] | GraphP2Object {
  const g = p2NormalizeGraph('edgeLabels', input);
  if (labels === undefined) {
    return g.edges.map((e) => {
      const lbl = p2ReadEdgeLabel(e);
      return lbl === undefined ? null : lbl;
    });
  }
  if (arguments.length >= 3) {
    const { from, to, tag, hasTag } = p2ResolveEdgeSpec('edgeLabels', g, labels);
    let found = false;
    const newEdges: GraphP2Edge[] = g.edges.map((e) => {
      if (!found && p2EdgeMatches(e, from, to, g.directed, hasTag, tag)) {
        found = true;
        return {
          ...e,
          label: singleLabel,
          attributes: { ...(e.attributes ?? {}), label: singleLabel },
        };
      }
      return e;
    });
    if (!found) {
      throw new RangeError(`edgeLabels: edge (${from}, ${to}) not found in graph`);
    }
    return p2CreateGraph(g.nodes, newEdges, g.directed, g.annotations);
  }
  const arrow = g.directed ? '->' : '<->';
  let resolved: unknown[];
  if (typeof labels === 'string') {
    if (labels === 'Name') {
      resolved = g.edges.map((e) => {
        const u = g.nodes[e.from].name ?? String(e.from);
        const v = g.nodes[e.to].name ?? String(e.to);
        return `${u}${arrow}${v}`;
      });
    } else if (labels === 'EdgeWeight') {
      resolved = g.edges.map((e) => e.weight);
    } else if (labels === 'EdgeTag') {
      resolved = g.edges.map((e) => p2ReadEdgeTag(e) ?? null);
    } else if (labels === 'Index') {
      resolved = g.edges.map((_, idx) => idx);
    } else {
      throw new RangeError(
        `edgeLabels: unknown preset '${labels}' (expected 'Name', 'EdgeWeight', 'EdgeTag', or 'Index')`
      );
    }
  } else if (Array.isArray(labels)) {
    if (labels.length !== g.edges.length) {
      throw new RangeError(
        `edgeLabels: labels length (${labels.length}) must match edge count (${g.edges.length})`
      );
    }
    resolved = labels.slice();
  } else if (typeof labels === 'function') {
    resolved = g.edges.map((e, idx) => labels(e, idx));
  } else {
    throw new TypeError('edgeLabels: labels must be a preset string, array, or function');
  }

  const newEdges: GraphP2Edge[] = g.edges.map((e, idx) => ({
    ...e,
    label: resolved[idx],
    attributes: { ...(e.attributes ?? {}), label: resolved[idx] },
  }));
  return p2CreateGraph(g.nodes, newEdges, g.directed, {
    ...g.annotations,
    edgeLabels: resolved,
  });
}

/**
 * Read or attach edge style metadata on a graph, matching Wolfram `EdgeStyle`.
 *
 * - 1-arg: returns `{ globalStyle, perEdgeStyles }` stored on `input`.
 * - 2-arg: returns a new {@link GraphP2Object} with `style` applied globally, per edge array,
 *   or via `(edge, index) => style`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param style - Optional global style value, per-edge style array, or callback.
 * @returns Style descriptor (getter) or updated {@link GraphP2Object} (setter).
 */
export function edgeStyle(input: GraphP2Input): {
  readonly globalStyle: unknown;
  readonly perEdgeStyles: unknown[];
};
export function edgeStyle(
  input: GraphP2Input,
  style: unknown | readonly unknown[] | ((edge: GraphP2Edge, index: number) => unknown)
): GraphP2Object;
export function edgeStyle(
  input: GraphP2Input,
  style?: unknown
): { readonly globalStyle: unknown; readonly perEdgeStyles: unknown[] } | GraphP2Object {
  const g = p2NormalizeGraph('edgeStyle', input);
  if (arguments.length < 2) {
    return {
      globalStyle: g.annotations.edgeStyle ?? null,
      perEdgeStyles: g.edges.map((e) => {
        const s = p2ReadEdgeStyle(e);
        return s === undefined ? null : s;
      }),
    };
  }
  if (typeof style === 'function') {
    const fn = style as (edge: GraphP2Edge, index: number) => unknown;
    const newEdges: GraphP2Edge[] = g.edges.map((e, idx) => {
      const s = fn(e, idx);
      return { ...e, style: s, attributes: { ...(e.attributes ?? {}), style: s } };
    });
    return p2CreateGraph(g.nodes, newEdges, g.directed, g.annotations);
  }
  if (Array.isArray(style)) {
    if (style.length !== g.edges.length) {
      throw new RangeError(
        `edgeStyle: style array length (${style.length}) must match edge count (${g.edges.length})`
      );
    }
    const newEdges: GraphP2Edge[] = g.edges.map((e, idx) => ({
      ...e,
      style: style[idx],
      attributes: { ...(e.attributes ?? {}), style: style[idx] },
    }));
    return p2CreateGraph(g.nodes, newEdges, g.directed, g.annotations);
  }
  return p2CreateGraph(g.nodes, g.edges, g.directed, { ...g.annotations, edgeStyle: style });
}

/** Named built-in edge shape presets matching Wolfram `EdgeShapeFunction`. */
export type GraphP2EdgeShapePreset =
  | 'Line'
  | 'CurvedArc'
  | 'Arrow'
  | 'FilledArrow'
  | 'ShortFilledArrow'
  | 'ShortUnfilledArrow'
  | 'CarvedArrow';

/** Edge shape function callback signature `(points, edge) => unknown`. */
export type GraphP2EdgeShapeCallback = (
  points: readonly (readonly number[])[],
  edge: GraphP2Edge
) => unknown;

/**
 * Read or configure the edge shape rendering descriptor on a graph, matching Wolfram `EdgeShapeFunction`.
 *
 * - 1-arg: returns the configured preset or callback (defaults to `'Arrow'` for directed graphs, `'Line'` for undirected).
 * - 2-arg: returns a new {@link GraphP2Object} carrying `annotations.edgeShapeFunction`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param shapeFn - Optional preset name or custom rendering function `(points, edge) => unknown`.
 * @returns Configured shape spec (getter) or updated {@link GraphP2Object} (setter).
 */
export function edgeShapeFunction(
  input: GraphP2Input
): GraphP2EdgeShapePreset | GraphP2EdgeShapeCallback;
export function edgeShapeFunction(
  input: GraphP2Input,
  shapeFn: GraphP2EdgeShapePreset | GraphP2EdgeShapeCallback
): GraphP2Object;
export function edgeShapeFunction(
  input: GraphP2Input,
  shapeFn?: GraphP2EdgeShapePreset | GraphP2EdgeShapeCallback
): GraphP2EdgeShapePreset | GraphP2EdgeShapeCallback | GraphP2Object {
  const g = p2NormalizeGraph('edgeShapeFunction', input);
  if (shapeFn === undefined) {
    const existing = g.annotations.edgeShapeFunction;
    if (typeof existing === 'string' || typeof existing === 'function') {
      return existing as GraphP2EdgeShapePreset | GraphP2EdgeShapeCallback;
    }
    return g.directed ? 'Arrow' : 'Line';
  }
  if (typeof shapeFn !== 'string' && typeof shapeFn !== 'function') {
    throw new TypeError('edgeShapeFunction: shapeFn must be a preset string or function');
  }
  return p2CreateGraph(g.nodes, g.edges, g.directed, {
    ...g.annotations,
    edgeShapeFunction: shapeFn,
  });
}

/**
 * Contract one edge (or a list of edges) in `input`, merging the endpoints of each
 * contracted edge into a single vertex, matching Wolfram `EdgeContract[g, e]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param edgeOrEdges - Single edge spec `[u, v, tag?]` / `{ from, to, tag? }` or array of edge specs.
 * @param options - Optional `{ removeSelfLoops?, simple? }`.
 * @returns New {@link GraphP2Object} with the edge(s) contracted.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if any specified edge is out of bounds or absent.
 */
export function edgeContract(
  input: GraphP2Input,
  edgeOrEdges: GraphP2EdgeSpec | readonly GraphP2EdgeSpec[],
  options: GraphP2EdgeContractOptions = {}
): GraphP2Object {
  const g = p2NormalizeGraph('edgeContract', input);
  const removeSelfLoops = options.removeSelfLoops ?? false;
  const simple = options.simple ?? false;

  const isSingleEdgeSpec =
    !Array.isArray(edgeOrEdges) ||
    (edgeOrEdges.length >= 2 &&
      edgeOrEdges.length <= 3 &&
      (typeof edgeOrEdges[0] === 'number' || typeof edgeOrEdges[0] === 'string'));
  const specs: readonly unknown[] = isSingleEdgeSpec
    ? [edgeOrEdges]
    : (edgeOrEdges as readonly unknown[]);

  const contractedIndices = new Set<number>();
  const parent = Array.from({ length: g.n }, (_, i) => i);
  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    let c = x;
    while (parent[c] !== r) {
      const next = parent[c];
      parent[c] = r;
      c = next;
    }
    return r;
  };
  const unite = (a: number, b: number): void => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return;
    if (ra < rb) parent[rb] = ra;
    else parent[ra] = rb;
  };

  for (let s = 0; s < specs.length; s++) {
    const { from, to, tag, hasTag } = p2ResolveEdgeSpec('edgeContract', g, specs[s]);
    let foundIdx = -1;
    for (let i = 0; i < g.edges.length; i++) {
      if (
        !contractedIndices.has(i) &&
        p2EdgeMatches(g.edges[i], from, to, g.directed, hasTag, tag)
      ) {
        foundIdx = i;
        break;
      }
    }
    if (foundIdx === -1) {
      throw new RangeError(`edgeContract: edge (${from}, ${to}) not found in graph`);
    }
    contractedIndices.add(foundIdx);
    unite(from, to);
  }

  const rootToNew = new Map<number, number>();
  const newNodes: GraphP2Node[] = [];
  for (let i = 0; i < g.n; i++) {
    const r = find(i);
    if (!rootToNew.has(r)) {
      const newId = newNodes.length;
      rootToNew.set(r, newId);
      newNodes.push({ ...g.nodes[r], id: newId });
    }
  }

  const newEdges: GraphP2Edge[] = [];
  const seenSimple = new Set<string>();
  for (let i = 0; i < g.edges.length; i++) {
    if (contractedIndices.has(i)) continue;
    const e = g.edges[i];
    const u = rootToNew.get(find(e.from)) as number;
    const v = rootToNew.get(find(e.to)) as number;
    if (removeSelfLoops && u === v) continue;
    if (simple) {
      const a = !g.directed && u > v ? v : u;
      const b = !g.directed && u > v ? u : v;
      const key = `${a}:${b}`;
      if (seenSimple.has(key)) continue;
      seenSimple.add(key);
    }
    newEdges.push({ ...e, from: u, to: v });
  }

  return p2CreateGraph(newNodes, newEdges, g.directed, g.annotations);
}

/**
 * Delete specified edge(s) (or edges matching a predicate) from `input`, preserving
 * all vertices, matching Wolfram `EdgeDelete[g, e]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param target - Edge spec, array of edge specs, or predicate `(edge, index) => boolean`.
 * @returns New {@link GraphP2Object} with matching edges removed.
 * @throws TypeError if `input` or `target` has an invalid type.
 */
export function edgeDelete(
  input: GraphP2Input,
  target:
    GraphP2EdgeSpec | readonly GraphP2EdgeSpec[] | ((edge: GraphP2Edge, index: number) => boolean)
): GraphP2Object {
  const g = p2NormalizeGraph('edgeDelete', input);
  if (typeof target === 'function') {
    const kept = g.edges.filter((e, idx) => !target(e, idx));
    return p2CreateGraph(g.nodes, kept, g.directed, g.annotations);
  }
  const isSingleEdgeSpec =
    !Array.isArray(target) ||
    (target.length >= 2 &&
      target.length <= 3 &&
      (typeof target[0] === 'number' || typeof target[0] === 'string'));
  const specs: readonly unknown[] = isSingleEdgeSpec ? [target] : (target as readonly unknown[]);
  const resolved = specs.map((s) => p2ResolveEdgeSpec('edgeDelete', g, s));
  const kept = g.edges.filter(
    (e) => !resolved.some((r) => p2EdgeMatches(e, r.from, r.to, g.directed, r.hasTag, r.tag))
  );
  return p2CreateGraph(g.nodes, kept, g.directed, g.annotations);
}

/**
 * Test whether `value` is a valid MathTS graph object (`GraphLike` / {@link GraphP2Object}),
 * matching Wolfram `GraphQ[expr]`. Never throws on non-graph inputs.
 *
 * @param value - Arbitrary candidate value.
 * @returns `true` if `value` is a structurally valid graph object, `false` otherwise.
 */
export function graphQ(value: unknown): boolean {
  if (!isGraphP2Object(value)) return false;
  const n = value.nodes.length;
  for (let i = 0; i < n; i++) {
    const node = value.nodes[i];
    if (typeof node !== 'object' || node === null) return false;
  }
  for (let i = 0; i < value.edges.length; i++) {
    const e = value.edges[i];
    if (typeof e !== 'object' || e === null) return false;
    if (
      !Number.isSafeInteger(e.from) ||
      !Number.isSafeInteger(e.to) ||
      e.from < 0 ||
      e.from >= n ||
      e.to < 0 ||
      e.to >= n
    ) {
      return false;
    }
    if (typeof e.weight !== 'number' || Number.isNaN(e.weight)) return false;
  }
  return true;
}

/**
 * Test whether `input` has zero edges, matching Wolfram `EmptyGraphQ[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns `true` if `input` has 0 edges.
 */
export function emptyGraphQ(input: GraphP2Input): boolean {
  const g = p2NormalizeGraph('emptyGraphQ', input);
  return g.edges.length === 0;
}

/**
 * Test whether `input` contains no self-loops (`from === to`), matching Wolfram `LoopFreeGraphQ[g]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns `true` if no edge has `from === to`.
 */
export function loopFreeGraphQ(input: GraphP2Input): boolean {
  const g = p2NormalizeGraph('loopFreeGraphQ', input);
  for (let i = 0; i < g.edges.length; i++) {
    if (g.edges[i].from === g.edges[i].to) return false;
  }
  return true;
}

/**
 * Test whether `input` is an Eulerian graph (has an Eulerian circuit traversing all edges
 * and all vertices belong to a single connected/strongly-connected component, matching
 * Wolfram `EulerianGraphQ[g]`).
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns `true` if `input` is Eulerian.
 */
export function eulerianGraphQ(input: GraphP2Input): boolean {
  const g = p2NormalizeGraph('eulerianGraphQ', input);
  const n = g.n;
  if (n <= 1) return true;
  if (g.edges.length === 0) return false;

  if (!g.directed) {
    const deg = new Int32Array(n);
    for (let i = 0; i < g.edges.length; i++) {
      const e = g.edges[i];
      if (e.from === e.to) {
        deg[e.from] += 2;
      } else {
        deg[e.from]++;
        deg[e.to]++;
      }
    }
    for (let i = 0; i < n; i++) {
      if (deg[i] === 0 || (deg[i] & 1) !== 0) return false;
    }
    const adj = p2SimpleAdjLists(g, true);
    return p2WeakComponents(n, adj).length === 1;
  }

  // Directed: every vertex has inDegree === outDegree > 0 and graph is strongly connected.
  const inDeg = new Int32Array(n);
  const outDeg = new Int32Array(n);
  const fwd: number[][] = Array.from({ length: n }, () => []);
  const rev: number[][] = Array.from({ length: n }, () => []);
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    outDeg[e.from]++;
    inDeg[e.to]++;
    if (e.from !== e.to) {
      fwd[e.from].push(e.to);
      rev[e.to].push(e.from);
    }
  }
  for (let i = 0; i < n; i++) {
    if (inDeg[i] !== outDeg[i] || outDeg[i] === 0) return false;
  }
  const reachesAll = (adj: readonly (readonly number[])[]): boolean => {
    const seen = new Uint8Array(n);
    const q = new Int32Array(n);
    seen[0] = 1;
    let head = 0;
    let tail = 0;
    q[tail++] = 0;
    while (head < tail) {
      const u = q[head++];
      for (const v of adj[u]) {
        if (!seen[v]) {
          seen[v] = 1;
          q[tail++] = v;
        }
      }
    }
    return tail === n;
  };
  return reachesAll(fwd) && reachesAll(rev);
}

/**
 * Test whether `edges` forms a valid edge cover of `input` (every edge belongs to `input`
 * and every vertex of `input` is incident to at least one edge in `edges`), matching
 * Wolfram `EdgeCoverQ[g, elist]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param edges - Candidate list of edges.
 * @returns `true` if `edges` covers all vertices of `input`.
 * @throws TypeError if `input` is invalid or `edges` is not an array.
 */
export function edgeCoverQ(input: GraphP2Input, edges: readonly GraphP2EdgeSpec[]): boolean {
  const g = p2NormalizeGraph('edgeCoverQ', input);
  if (!Array.isArray(edges)) {
    throw new TypeError('edgeCoverQ: edges must be an array');
  }
  if (g.n === 0) return edges.length === 0;
  const covered = new Uint8Array(g.n);
  let count = 0;
  for (let i = 0; i < edges.length; i++) {
    let spec: ReturnType<typeof p2ResolveEdgeSpec>;
    try {
      spec = p2ResolveEdgeSpec('edgeCoverQ', g, edges[i]);
    } catch (err) {
      if (err instanceof RangeError) return false;
      throw err;
    }
    const exists = g.edges.some((e) =>
      p2EdgeMatches(e, spec.from, spec.to, g.directed, spec.hasTag, spec.tag)
    );
    if (!exists) return false;
    if (!covered[spec.from]) {
      covered[spec.from] = 1;
      count++;
    }
    if (!covered[spec.to]) {
      covered[spec.to] = 1;
      count++;
    }
  }
  return count === g.n;
}

/**
 * Test whether `edges` is an independent edge set (matching) of `input`: every edge exists
 * in `input` and no two edges share a vertex, matching Wolfram `IndependentEdgeSetQ[g, elist]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param edges - Candidate list of edges.
 * @returns `true` if `edges` is a valid matching in `input`.
 * @throws TypeError if `input` is invalid or `edges` is not an array.
 */
export function independentEdgeSetQ(
  input: GraphP2Input,
  edges: readonly GraphP2EdgeSpec[]
): boolean {
  const g = p2NormalizeGraph('independentEdgeSetQ', input);
  if (!Array.isArray(edges)) {
    throw new TypeError('independentEdgeSetQ: edges must be an array');
  }
  const used = new Uint8Array(g.n);
  for (let i = 0; i < edges.length; i++) {
    let spec: ReturnType<typeof p2ResolveEdgeSpec>;
    try {
      spec = p2ResolveEdgeSpec('independentEdgeSetQ', g, edges[i]);
    } catch (err) {
      if (err instanceof RangeError) return false;
      throw err;
    }
    const exists = g.edges.some((e) =>
      p2EdgeMatches(e, spec.from, spec.to, g.directed, spec.hasTag, spec.tag)
    );
    if (!exists) return false;
    if (used[spec.from] || (spec.to !== spec.from && used[spec.to])) {
      return false;
    }
    used[spec.from] = 1;
    used[spec.to] = 1;
  }
  return true;
}

/**
 * Test whether `vertices` is an independent vertex set of `input`: every vertex belongs
 * to `input` and no two vertices in `vertices` are adjacent (nor does any have a self-loop),
 * matching Wolfram `IndependentVertexSetQ[g, vlist]`.
 *
 * @param input - Graph object or square adjacency matrix.
 * @param vertices - Candidate array of vertex indices or names.
 * @returns `true` if `vertices` is an independent set in `input`.
 * @throws TypeError if `input` is invalid or `vertices` is not an array.
 */
export function independentVertexSetQ(
  input: GraphP2Input,
  vertices: readonly GraphP2VertexRef[]
): boolean {
  const g = p2NormalizeGraph('independentVertexSetQ', input);
  if (!Array.isArray(vertices)) {
    throw new TypeError('independentVertexSetQ: vertices must be an array');
  }
  const inSet = new Uint8Array(g.n);
  for (let i = 0; i < vertices.length; i++) {
    let v: number;
    try {
      v = p2ResolveVertex('independentVertexSetQ', g, vertices[i], `vertices[${i}]`);
    } catch (err) {
      if (err instanceof RangeError) return false;
      throw err;
    }
    inSet[v] = 1;
  }
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (inSet[e.from] && inSet[e.to]) return false;
  }
  return true;
}

/**
 * Compute the edge density of a graph, matching Wolfram `GraphDensity[g]`:
 *
 * - Undirected (`n >= 2`): `2 * |E_simple| / (n * (n - 1))`
 * - Directed (`n >= 2`): `|E_simple| / (n * (n - 1))`
 * - `n <= 1`: `0`
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Edge density in `[0, 1]` (or `0` when `n <= 1`).
 */
export function graphDensity(input: GraphP2Input): number {
  const g = p2NormalizeGraph('graphDensity', input);
  const n = g.n;
  if (n <= 1) return 0;
  const seen = new Set<number>();
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (e.from === e.to) continue;
    const u = !g.directed && e.from > e.to ? e.to : e.from;
    const v = !g.directed && e.from > e.to ? e.from : e.to;
    seen.add(u * n + v);
  }
  const m = seen.size;
  return g.directed ? m / (n * (n - 1)) : (2 * m) / (n * (n - 1));
}

/**
 * Compute the reciprocity of a graph, matching Wolfram `GraphReciprocity[g]`:
 * the fraction of non-loop directed edges `(u, v)` whose reverse `(v, u)` is also present.
 *
 * Returns `1` for any non-empty undirected simple graph, and `0` when there are no non-loop edges.
 *
 * @param input - Graph object or square adjacency matrix.
 * @returns Reciprocity ratio in `[0, 1]`.
 */
export function graphReciprocity(input: GraphP2Input): number {
  const g = p2NormalizeGraph('graphReciprocity', input);
  const n = g.n;
  if (n <= 1) return 0;
  const arcSet = new Set<number>();
  for (let i = 0; i < g.edges.length; i++) {
    const e = g.edges[i];
    if (e.from === e.to) continue;
    arcSet.add(e.from * n + e.to);
    if (!g.directed) arcSet.add(e.to * n + e.from);
  }
  if (arcSet.size === 0) return 0;
  let mutual = 0;
  for (const key of arcSet) {
    const u = Math.floor(key / n);
    const v = key - u * n;
    if (arcSet.has(v * n + u)) mutual++;
  }
  return mutual / arcSet.size;
}
