/**
 * Vertex mutations, queries, and attribute/visual property accessors
 * (Wolfram Language parity, #1661):
 * - Mutations: `VertexAdd`, `VertexDelete`, `VertexContract`, `VertexReplace`
 * - Queries: `VertexCount`, `VertexList`, `VertexIndex`, `VertexInDegree`, `VertexOutDegree`
 * - Properties: `VertexCapacity`, `VertexCoordinates`, `VertexLabels`,
 *   `VertexNormals`, `VertexShape`, `VertexShapeFunction`, `VertexSize`,
 *   `VertexStyle`, `VertexWeight`
 *
 * @packageDocumentation
 */

import {
  p3AssertFiniteNumber,
  p3BuildGraph,
  p3IsEdgeDirected,
  p3NormalizeGraph,
  p3ResolveVertex,
  p3VertexLabel,
  type P3Graph,
  type P3GraphEdge,
  type P3GraphInput,
  type P3GraphNode,
  type P3VertexRef,
} from './p3-core.js';

/** Descriptor for adding a new vertex via {@link VertexAdd}. */
export type VertexAddSpec =
  | P3VertexRef
  | {
      readonly name?: string;
      readonly attributes?: Readonly<Record<string, unknown>>;
    };

/** Options for {@link VertexContract}. */
export interface VertexContractOptions {
  /** If `true`, keep edges between vertices inside the same contracted group as self-loops. Default `false`. */
  readonly keepSelfLoops?: boolean;
  /** If `true`, collapse parallel edges after contraction. Default `false`. */
  readonly simple?: boolean;
}

/** Replacement rule input accepted by {@link VertexReplace}. */
export type VertexReplaceRules =
  | Readonly<Record<string, P3VertexRef>>
  | ReadonlyMap<P3VertexRef, P3VertexRef>
  | readonly (readonly [P3VertexRef, P3VertexRef])[];

/** Per-vertex property assignment accepted by `Vertex*` property functions. */
export type VertexPropertyValues<T> =
  readonly T[] | Readonly<Record<string, T>> | ReadonlyMap<P3VertexRef, T> | T;

/** Shape rendering callback stored by {@link VertexShapeFunction}. */
export type VertexShapeRenderer = (
  coords: readonly number[],
  vertex: P3VertexRef,
  size: unknown
) => unknown;

/**
 * Return the number of vertices in a graph.
 *
 * Mirrors Mathematica `VertexCount[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Non-negative vertex count
 */
export function VertexCount(input: P3GraphInput): number {
  return p3NormalizeGraph(input, 'VertexCount').nodes.length;
}

/**
 * Return the ordered list of vertex identifiers (names where set, else 0-based indices).
 *
 * Mirrors Mathematica `VertexList[g]`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Array of vertex labels or 0-based indices
 */
export function VertexList(input: P3GraphInput): P3VertexRef[] {
  const graph = p3NormalizeGraph(input, 'VertexList');
  return graph.nodes.map(p3VertexLabel);
}

/**
 * Return the 0-based index of vertex `v` in `graph`.
 *
 * Mirrors Mathematica `VertexIndex[g, v]` (0-based per MathTS convention).
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Vertex index or string name
 * @returns 0-based vertex index
 */
export function VertexIndex(input: P3GraphInput, v: P3VertexRef): number {
  const graph = p3NormalizeGraph(input, 'VertexIndex');
  return p3ResolveVertex(graph, v, 'VertexIndex');
}

/**
 * Return the in-degree of every vertex (or of a single vertex `v` if supplied).
 *
 * Mirrors Mathematica `VertexInDegree[g]` and `VertexInDegree[g, v]`.
 * Undirected edges contribute `1` to both endpoints; self-loops contribute `1`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Optional vertex index or name
 * @returns In-degree list (length `n`) or scalar in-degree of `v`
 */
export function VertexInDegree(input: P3GraphInput): number[];
export function VertexInDegree(input: P3GraphInput, v: P3VertexRef): number;
export function VertexInDegree(input: P3GraphInput, v?: P3VertexRef): number[] | number {
  const graph = p3NormalizeGraph(input, 'VertexInDegree');
  const deg = new Array<number>(graph.nodes.length).fill(0);
  for (const edge of graph.edges) {
    const isDir = p3IsEdgeDirected(graph, edge);
    deg[edge.to] += 1;
    if (!isDir && edge.from !== edge.to) {
      deg[edge.from] += 1;
    }
  }
  if (v !== undefined) {
    return deg[p3ResolveVertex(graph, v, 'VertexInDegree')];
  }
  return deg;
}

/**
 * Return the out-degree of every vertex (or of a single vertex `v` if supplied).
 *
 * Mirrors Mathematica `VertexOutDegree[g]` and `VertexOutDegree[g, v]`.
 * Undirected edges contribute `1` to both endpoints; self-loops contribute `1`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param v - Optional vertex index or name
 * @returns Out-degree list (length `n`) or scalar out-degree of `v`
 */
export function VertexOutDegree(input: P3GraphInput): number[];
export function VertexOutDegree(input: P3GraphInput, v: P3VertexRef): number;
export function VertexOutDegree(input: P3GraphInput, v?: P3VertexRef): number[] | number {
  const graph = p3NormalizeGraph(input, 'VertexOutDegree');
  const deg = new Array<number>(graph.nodes.length).fill(0);
  for (const edge of graph.edges) {
    const isDir = p3IsEdgeDirected(graph, edge);
    deg[edge.from] += 1;
    if (!isDir && edge.from !== edge.to) {
      deg[edge.to] += 1;
    }
  }
  if (v !== undefined) {
    return deg[p3ResolveVertex(graph, v, 'VertexOutDegree')];
  }
  return deg;
}

/**
 * Return a new graph with one or more vertices added.
 *
 * Mirrors Mathematica `VertexAdd[g, v]` and `VertexAdd[g, {v1, v2, ...}]`.
 * Existing vertex names or in-range numeric IDs are left intact without duplication.
 *
 * @param input - Graph object or square adjacency matrix
 * @param vertices - Single vertex spec or array of vertex specs
 * @returns New immutable {@link P3Graph}
 */
export function VertexAdd(
  input: P3GraphInput,
  vertices: VertexAddSpec | readonly VertexAddSpec[]
): P3Graph {
  const graph = p3NormalizeGraph(input, 'VertexAdd');
  const items: readonly VertexAddSpec[] = Array.isArray(vertices) ? vertices : [vertices];
  const nodes: P3GraphNode[] = graph.nodes.map((node) => ({ ...node }));
  const existingNames = new Set<string>();
  for (const node of nodes) {
    if (node.name !== undefined) existingNames.add(node.name);
  }

  for (const item of items) {
    if (typeof item === 'string') {
      if (!existingNames.has(item)) {
        existingNames.add(item);
        nodes.push({ id: nodes.length, name: item });
      }
    } else if (typeof item === 'number') {
      if (!Number.isInteger(item) || item < 0) {
        throw new RangeError(`VertexAdd: numeric vertex must be an integer >= 0, got ${item}`);
      }
      if (item >= nodes.length) {
        // Append new vertices up to the requested index or a single named numeric vertex.
        while (nodes.length <= item) {
          nodes.push({ id: nodes.length });
        }
      }
    } else if (typeof item === 'object' && item !== null) {
      const name = 'name' in item && typeof item.name === 'string' ? item.name : undefined;
      if (name !== undefined && existingNames.has(name)) continue;
      if (name !== undefined) existingNames.add(name);
      const attrs =
        'attributes' in item && typeof item.attributes === 'object' && item.attributes !== null
          ? item.attributes
          : undefined;
      const newNode: { id: number; name?: string; attributes?: Readonly<Record<string, unknown>> } =
        {
          id: nodes.length,
        };
      if (name !== undefined) newNode.name = name;
      if (attrs !== undefined) newNode.attributes = { ...attrs };
      nodes.push(newNode);
    } else {
      throw new TypeError('VertexAdd: invalid vertex specification');
    }
  }

  return p3BuildGraph({
    directed: graph.directed,
    nodes,
    edges: graph.edges,
    annotations: graph.annotations,
  });
}

/**
 * Return a new graph with the specified vertices (and all incident edges) removed.
 *
 * Mirrors Mathematica `VertexDelete[g, v]`, `VertexDelete[g, {v1, ...}]`, and
 * predicate deletion `VertexDelete[g, pred]`. Remaining vertices are re-indexed
 * `0..m-1` while preserving their names and attributes.
 *
 * @param input - Graph object or square adjacency matrix
 * @param target - Single vertex, array of vertices, or predicate `(node) => boolean`
 * @returns New immutable {@link P3Graph}
 */
export function VertexDelete(
  input: P3GraphInput,
  target: P3VertexRef | readonly P3VertexRef[] | ((node: P3GraphNode) => boolean)
): P3Graph {
  const graph = p3NormalizeGraph(input, 'VertexDelete');
  const n = graph.nodes.length;
  const toDelete = new Uint8Array(n);

  if (typeof target === 'function') {
    for (let i = 0; i < n; i++) {
      if (target(graph.nodes[i])) toDelete[i] = 1;
    }
  } else {
    const refs: readonly P3VertexRef[] = Array.isArray(target) ? target : [target];
    for (const ref of refs) {
      if (typeof ref === 'number') {
        if (!Number.isInteger(ref)) {
          throw new RangeError(`VertexDelete: vertex index must be an integer, got ${ref}`);
        }
        if (ref >= 0 && ref < n) toDelete[ref] = 1;
      } else if (typeof ref === 'string') {
        for (let i = 0; i < n; i++) {
          if (graph.nodes[i].name === ref) toDelete[i] = 1;
        }
      } else {
        throw new TypeError(
          'VertexDelete: vertex reference must be a number, string, or predicate'
        );
      }
    }
  }

  const oldToNew = new Int32Array(n).fill(-1);
  const newNodes: P3GraphNode[] = [];
  for (let i = 0; i < n; i++) {
    if (toDelete[i] === 0) {
      oldToNew[i] = newNodes.length;
      newNodes.push({ ...graph.nodes[i], id: newNodes.length });
    }
  }

  const newEdges: P3GraphEdge[] = [];
  for (const edge of graph.edges) {
    const nf = oldToNew[edge.from];
    const nt = oldToNew[edge.to];
    if (nf !== -1 && nt !== -1) {
      newEdges.push({ ...edge, from: nf, to: nt });
    }
  }

  return p3BuildGraph({
    directed: graph.directed,
    nodes: newNodes,
    edges: newEdges,
    annotations: graph.annotations,
  });
}

/**
 * Contract one or more vertex subsets into single representative vertices.
 *
 * Mirrors Mathematica `VertexContract[g, {v1, v2, ...}]` and
 * `VertexContract[g, {{v1, v2}, {v3, v4}}]`. Edges connecting vertices within
 * the same contracted subset are dropped by default (`keepSelfLoops: false`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param groups - A vertex list `[v1, v2, ...]` or array of vertex lists to contract
 * @param options - Optional `{ keepSelfLoops, simple }`
 * @returns New immutable {@link P3Graph}
 */
export function VertexContract(
  input: P3GraphInput,
  groups: readonly P3VertexRef[] | readonly (readonly P3VertexRef[])[],
  options?: VertexContractOptions
): P3Graph {
  const graph = p3NormalizeGraph(input, 'VertexContract');
  if (!Array.isArray(groups)) {
    throw new TypeError('VertexContract: groups must be an array of vertices or vertex groups');
  }
  const n = graph.nodes.length;
  if (groups.length === 0) return graph;

  const keepSelfLoops = options?.keepSelfLoops ?? false;
  const simple = options?.simple ?? false;

  // Normalize single group vs list of groups.
  const normalizedGroups: (readonly P3VertexRef[])[] = Array.isArray(groups[0])
    ? groups.map((g) => {
        if (!Array.isArray(g)) {
          throw new TypeError('VertexContract: mixed vertex and group entries');
        }
        return g;
      })
    : [
        groups.map((item) => {
          if (typeof item !== 'number' && typeof item !== 'string') {
            throw new TypeError('VertexContract: vertex reference must be a number or string');
          }
          return item;
        }),
      ];

  // Union-find where each group contracts to its first vertex.
  const parent = new Int32Array(n);
  for (let i = 0; i < n; i++) parent[i] = i;
  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    let curr = x;
    while (curr !== r) {
      const next = parent[curr];
      parent[curr] = r;
      curr = next;
    }
    return r;
  };

  for (const grp of normalizedGroups) {
    if (grp.length < 2) {
      if (grp.length === 1) p3ResolveVertex(graph, grp[0], 'VertexContract');
      continue;
    }
    const rep = find(p3ResolveVertex(graph, grp[0], 'VertexContract'));
    for (let k = 1; k < grp.length; k++) {
      const member = find(p3ResolveVertex(graph, grp[k], 'VertexContract'));
      if (member !== rep) {
        parent[member] = rep;
      }
    }
  }

  const oldToNew = new Int32Array(n).fill(-1);
  const newNodes: P3GraphNode[] = [];
  for (let i = 0; i < n; i++) {
    if (find(i) === i) {
      oldToNew[i] = newNodes.length;
      newNodes.push({ ...graph.nodes[i], id: newNodes.length });
    }
  }
  for (let i = 0; i < n; i++) {
    oldToNew[i] = oldToNew[find(i)];
  }

  const newEdges: P3GraphEdge[] = [];
  const seenSimple = new Set<string>();
  for (const edge of graph.edges) {
    const nf = oldToNew[edge.from];
    const nt = oldToNew[edge.to];
    // Drop internal edges formed by contracting distinct vertices into the same node.
    if (nf === nt && edge.from !== edge.to && !keepSelfLoops) {
      continue;
    }
    if (simple) {
      if (nf === nt) continue;
      const isDir = p3IsEdgeDirected(graph, edge);
      const key = isDir ? `D:${nf}:${nt}` : `U:${Math.min(nf, nt)}:${Math.max(nf, nt)}`;
      if (seenSimple.has(key)) continue;
      seenSimple.add(key);
    }
    newEdges.push({ ...edge, from: nf, to: nt });
  }

  return p3BuildGraph({
    directed: graph.directed,
    nodes: newNodes,
    edges: newEdges,
    annotations: graph.annotations,
  });
}

/**
 * Rename or merge vertices according to replacement rules.
 *
 * Mirrors Mathematica `VertexReplace[g, v -> w]` / `VertexReplace[g, {v1 -> w1, ...}]`.
 * When two distinct vertices are replaced by the same target label, they are
 * merged into a single vertex and edges are redirected accordingly.
 *
 * @param input - Graph object or square adjacency matrix
 * @param rules - Map, record, or array of `[oldVertex, newVertex]` replacement pairs
 * @returns New immutable {@link P3Graph}
 */
export function VertexReplace(input: P3GraphInput, rules: VertexReplaceRules): P3Graph {
  const graph = p3NormalizeGraph(input, 'VertexReplace');
  const ruleMap = new Map<number, P3VertexRef>();

  const registerRule = (fromRef: P3VertexRef, toRef: P3VertexRef): void => {
    if (typeof toRef !== 'number' && typeof toRef !== 'string') {
      throw new TypeError('VertexReplace: replacement target must be a number or string');
    }
    const idx = p3ResolveVertex(graph, fromRef, 'VertexReplace');
    ruleMap.set(idx, toRef);
  };

  if (rules instanceof Map) {
    for (const [k, v] of rules.entries()) {
      registerRule(k, v);
    }
  } else if (Array.isArray(rules)) {
    for (const pair of rules) {
      if (!Array.isArray(pair) || pair.length !== 2) {
        throw new TypeError('VertexReplace: pair rules must be [oldVertex, newVertex] tuples');
      }
      registerRule(pair[0], pair[1]);
    }
  } else if (typeof rules === 'object' && rules !== null) {
    for (const [k, v] of Object.entries(rules)) {
      const asNum = Number(k);
      const hasStringName = graph.nodes.some((nd) => nd.name === k);
      const ref: P3VertexRef =
        !hasStringName && Number.isInteger(asNum) && asNum >= 0 && asNum < graph.nodes.length
          ? asNum
          : k;
      registerRule(ref, v);
    }
  } else {
    throw new TypeError('VertexReplace: rules must be a Map, Record, or array of pairs');
  }

  // Assign final label per original vertex and deduplicate merged labels.
  const labelToNewIdx = new Map<string, number>();
  const oldToNew = new Int32Array(graph.nodes.length);
  const newNodes: P3GraphNode[] = [];

  for (let i = 0; i < graph.nodes.length; i++) {
    const node = graph.nodes[i];
    const replaced = ruleMap.has(i) ? ruleMap.get(i) : p3VertexLabel(node);
    const labelStr = String(replaced);
    const key = typeof replaced === 'string' ? `S:${labelStr}` : `N:${labelStr}`;
    const existing = labelToNewIdx.get(key);
    if (existing !== undefined) {
      oldToNew[i] = existing;
    } else {
      const nextId = newNodes.length;
      labelToNewIdx.set(key, nextId);
      oldToNew[i] = nextId;
      const newNode: { id: number; name?: string; attributes?: Readonly<Record<string, unknown>> } =
        {
          id: nextId,
        };
      if (typeof replaced === 'string') {
        newNode.name = replaced;
      } else if (node.name !== undefined || ruleMap.has(i)) {
        newNode.name = String(replaced);
      }
      if (node.attributes !== undefined) {
        newNode.attributes = { ...node.attributes };
      }
      newNodes.push(newNode);
    }
  }

  const newEdges: P3GraphEdge[] = graph.edges.map((edge) => ({
    ...edge,
    from: oldToNew[edge.from],
    to: oldToNew[edge.to],
  }));

  return p3BuildGraph({
    directed: graph.directed,
    nodes: newNodes,
    edges: newEdges,
    annotations: graph.annotations,
  });
}

function isPlainRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return (
    typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Map)
  );
}

function readOrWriteVertexProperty<T>(
  input: P3GraphInput,
  propKey: string,
  label: string,
  values: VertexPropertyValues<T> | undefined,
  validate: (val: unknown, idx: number) => T,
  options?: {
    readonly defaultValue?: T;
    readonly treatArrayAsSingleValue?: boolean;
    readonly annotationFlag?: string;
  }
): (T | undefined)[] | P3Graph {
  const graph = p3NormalizeGraph(input, label);
  const n = graph.nodes.length;

  if (values === undefined) {
    return graph.nodes.map((node) => {
      const raw = node.attributes?.[propKey];
      if (raw === undefined) return options?.defaultValue;
      return validate(raw, node.id);
    });
  }

  const resolved: (T | undefined)[] = graph.nodes.map((node) => {
    const raw = node.attributes?.[propKey];
    return raw === undefined ? undefined : validate(raw, node.id);
  });

  if (values instanceof Map) {
    for (const [k, v] of values.entries()) {
      const idx = p3ResolveVertex(graph, k, label);
      resolved[idx] = validate(v, idx);
    }
  } else if (
    Array.isArray(values) &&
    !(
      options?.treatArrayAsSingleValue === true &&
      values.length > 0 &&
      typeof values[0] === 'number'
    )
  ) {
    if (values.length !== n) {
      throw new RangeError(`${label}: expected ${n} vertex property values, got ${values.length}`);
    }
    for (let i = 0; i < n; i++) {
      resolved[i] = validate(values[i], i);
    }
  } else if (isPlainRecord(values) && propKey !== 'style') {
    for (const [k, v] of Object.entries(values)) {
      const asNum = Number(k);
      const hasName = graph.nodes.some((nd) => nd.name === k);
      const ref: P3VertexRef =
        !hasName && Number.isInteger(asNum) && asNum >= 0 && asNum < n ? asNum : k;
      const idx = p3ResolveVertex(graph, ref, label);
      resolved[idx] = validate(v, idx);
    }
  } else {
    // Broadcast scalar / single style object / single coordinate vector across all vertices.
    for (let i = 0; i < n; i++) {
      resolved[i] = validate(values, i);
    }
  }

  const newNodes: P3GraphNode[] = graph.nodes.map((node, i) => {
    const nextAttrs: Record<string, unknown> = { ...(node.attributes ?? {}) };
    if (resolved[i] !== undefined) {
      nextAttrs[propKey] = resolved[i];
    }
    return {
      ...node,
      attributes: nextAttrs,
    };
  });

  const nextAnnotations: Record<string, unknown> = { ...graph.annotations };
  if (options?.annotationFlag !== undefined) {
    nextAnnotations[options.annotationFlag] = true;
  }

  return p3BuildGraph({
    directed: graph.directed,
    nodes: newNodes,
    edges: graph.edges,
    annotations: nextAnnotations,
  });
}

function validateCoordVector(val: unknown, label: string): number[] {
  if (!Array.isArray(val) || val.length === 0) {
    throw new TypeError(`${label}: expected a non-empty numeric vector`);
  }
  return val.map((c, idx) => p3AssertFiniteNumber(c, `${label}[${idx}]`));
}

/**
 * Get or set per-vertex capacities on a graph.
 *
 * Mirrors Mathematica `VertexCapacity`. With 1 argument returns the vertex
 * capacity array; with 2 arguments returns a new graph with capacities assigned.
 *
 * @param input - Graph object or square adjacency matrix
 * @param values - Optional array, map, record, or uniform non-negative numeric capacity
 * @returns Capacity array (1-arg) or updated {@link P3Graph} (2-arg)
 */
export function VertexCapacity(input: P3GraphInput): (number | undefined)[];
export function VertexCapacity(input: P3GraphInput, values: VertexPropertyValues<number>): P3Graph;
export function VertexCapacity(
  input: P3GraphInput,
  values?: VertexPropertyValues<number>
): (number | undefined)[] | P3Graph {
  return readOrWriteVertexProperty<number>(input, 'capacity', 'VertexCapacity', values, (v) => {
    const num = p3AssertFiniteNumber(v, 'VertexCapacity');
    if (num < 0) throw new RangeError(`VertexCapacity: capacity must be >= 0, got ${num}`);
    return num;
  });
}

/**
 * Get or set vertex embedding coordinates (2D or 3D) on a graph.
 *
 * Mirrors Mathematica `VertexCoordinates`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param values - Optional per-vertex coordinate vectors
 * @returns Coordinate array (1-arg) or updated {@link P3Graph} (2-arg)
 */
export function VertexCoordinates(input: P3GraphInput): (number[] | undefined)[];
export function VertexCoordinates(
  input: P3GraphInput,
  values: VertexPropertyValues<readonly number[]>
): P3Graph;
export function VertexCoordinates(
  input: P3GraphInput,
  values?: VertexPropertyValues<readonly number[]>
): (number[] | undefined)[] | P3Graph {
  return readOrWriteVertexProperty<number[]>(
    input,
    'coordinates',
    'VertexCoordinates',
    values as VertexPropertyValues<number[]> | undefined,
    (v) => validateCoordVector(v, 'VertexCoordinates'),
    { treatArrayAsSingleValue: true }
  );
}

/**
 * Get or set display labels for vertices in a graph.
 *
 * Mirrors Mathematica `VertexLabels`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param values - Optional per-vertex labels
 * @returns Label array (1-arg) or updated {@link P3Graph} (2-arg)
 */
export function VertexLabels(input: P3GraphInput): (string | undefined)[];
export function VertexLabels(input: P3GraphInput, values: VertexPropertyValues<string>): P3Graph;
export function VertexLabels(
  input: P3GraphInput,
  values?: VertexPropertyValues<string>
): (string | undefined)[] | P3Graph {
  return readOrWriteVertexProperty<string>(input, 'label', 'VertexLabels', values, (v) => {
    if (typeof v !== 'string' && typeof v !== 'number') {
      throw new TypeError('VertexLabels: label must be a string or number');
    }
    return String(v);
  });
}

/**
 * Get or set vertex normal vectors (for 3D graph/mesh rendering) on a graph.
 *
 * Mirrors Mathematica `VertexNormals`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param values - Optional per-vertex normal vectors
 * @returns Normal vector array (1-arg) or updated {@link P3Graph} (2-arg)
 */
export function VertexNormals(input: P3GraphInput): (number[] | undefined)[];
export function VertexNormals(
  input: P3GraphInput,
  values: VertexPropertyValues<readonly number[]>
): P3Graph;
export function VertexNormals(
  input: P3GraphInput,
  values?: VertexPropertyValues<readonly number[]>
): (number[] | undefined)[] | P3Graph {
  return readOrWriteVertexProperty<number[]>(
    input,
    'normal',
    'VertexNormals',
    values as VertexPropertyValues<number[]> | undefined,
    (v) => validateCoordVector(v, 'VertexNormals'),
    { treatArrayAsSingleValue: true }
  );
}

/**
 * Get or set symbolic vertex shape identifiers on a graph.
 *
 * Mirrors Mathematica `VertexShape`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param values - Optional shape descriptor(s) (e.g. `'circle'`, `'square'`, `'diamond'`)
 * @returns Shape array (1-arg) or updated {@link P3Graph} (2-arg)
 */
export function VertexShape(input: P3GraphInput): unknown[];
export function VertexShape(input: P3GraphInput, values: VertexPropertyValues<unknown>): P3Graph;
export function VertexShape(
  input: P3GraphInput,
  values?: VertexPropertyValues<unknown>
): unknown[] | P3Graph {
  return readOrWriteVertexProperty<unknown>(input, 'shape', 'VertexShape', values, (v) => v);
}

/**
 * Get or set vertex shape rendering functions on a graph.
 *
 * Mirrors Mathematica `VertexShapeFunction`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param values - Optional shape name string or {@link VertexShapeRenderer} callback(s)
 * @returns Shape function array (1-arg) or updated {@link P3Graph} (2-arg)
 */
export function VertexShapeFunction(
  input: P3GraphInput
): (string | VertexShapeRenderer | undefined)[];
export function VertexShapeFunction(
  input: P3GraphInput,
  values: VertexPropertyValues<string | VertexShapeRenderer>
): P3Graph;
export function VertexShapeFunction(
  input: P3GraphInput,
  values?: VertexPropertyValues<string | VertexShapeRenderer>
): (string | VertexShapeRenderer | undefined)[] | P3Graph {
  return readOrWriteVertexProperty<string | VertexShapeRenderer>(
    input,
    'shapeFunction',
    'VertexShapeFunction',
    values,
    (v) => {
      if (typeof v !== 'string' && typeof v !== 'function') {
        throw new TypeError('VertexShapeFunction: expected a shape name string or function');
      }
      return v as string | VertexShapeRenderer;
    }
  );
}

/**
 * Get or set vertex display sizes on a graph.
 *
 * Mirrors Mathematica `VertexSize`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param values - Optional positive numeric size or symbolic preset (`'Small'`, `'Medium'`, `'Large'`)
 * @returns Size array (1-arg) or updated {@link P3Graph} (2-arg)
 */
export function VertexSize(input: P3GraphInput): (number | string | undefined)[];
export function VertexSize(
  input: P3GraphInput,
  values: VertexPropertyValues<number | string>
): P3Graph;
export function VertexSize(
  input: P3GraphInput,
  values?: VertexPropertyValues<number | string>
): (number | string | undefined)[] | P3Graph {
  return readOrWriteVertexProperty<number | string>(input, 'size', 'VertexSize', values, (v) => {
    if (typeof v === 'number') {
      const num = p3AssertFiniteNumber(v, 'VertexSize');
      if (num < 0) throw new RangeError(`VertexSize: size must be >= 0, got ${num}`);
      return num;
    }
    if (typeof v === 'string') return v;
    throw new TypeError('VertexSize: size must be a non-negative number or string preset');
  });
}

/**
 * Get or set vertex visual styles on a graph.
 *
 * Mirrors Mathematica `VertexStyle`.
 *
 * @param input - Graph object or square adjacency matrix
 * @param values - Optional color strings or style objects
 * @returns Style array (1-arg) or updated {@link P3Graph} (2-arg)
 */
export function VertexStyle(input: P3GraphInput): unknown[];
export function VertexStyle(input: P3GraphInput, values: VertexPropertyValues<unknown>): P3Graph;
export function VertexStyle(
  input: P3GraphInput,
  values?: VertexPropertyValues<unknown>
): unknown[] | P3Graph {
  return readOrWriteVertexProperty<unknown>(input, 'style', 'VertexStyle', values, (v) => v);
}

/**
 * Get or set numeric vertex weights on a graph.
 *
 * Mirrors Mathematica `VertexWeight`. Setting vertex weights marks the returned
 * graph as vertex-weighted (`VertexWeightedGraphQ(g) === true`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param values - Optional finite numeric vertex weights
 * @returns Weight array (1-arg, defaulting unset vertices to `1`) or updated {@link P3Graph} (2-arg)
 */
export function VertexWeight(input: P3GraphInput): number[];
export function VertexWeight(input: P3GraphInput, values: VertexPropertyValues<number>): P3Graph;
export function VertexWeight(
  input: P3GraphInput,
  values?: VertexPropertyValues<number>
): number[] | P3Graph {
  const result = readOrWriteVertexProperty<number>(
    input,
    'weight',
    'VertexWeight',
    values,
    (v) => p3AssertFiniteNumber(v, 'VertexWeight'),
    { defaultValue: 1, annotationFlag: 'vertexWeighted' }
  );
  if (Array.isArray(result)) {
    return result.map((w) => (w === undefined ? 1 : w));
  }
  return result;
}
