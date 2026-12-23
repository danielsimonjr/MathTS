/**
 * Presentation properties of edges and graphs: labels, styles, shape functions and highlights
 * (#1660). The vertex properties are in `parity-1661/vertex-presentation.ts`.
 *
 * The properties are attributes of the vertices and edges and annotations of the graph, so they
 * survive every operation that keeps attributes. `graphPlot` of `@danielsimonjr/mathts-plot`
 * draws them.
 *
 * @packageDocumentation
 */

import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import type { GraphEdge, GraphInput, GraphNodeRef } from '../parity-1659/types.js';
import {
  edgeRefList,
  rebuildGraph,
  resolveEdgeIndices,
  resolveVertexList,
  type GraphEdgeRef,
} from './graph-internals.js';
import type { GraphPoint } from './graph-layout.js';

/** Drawing element of a shape function, in the coordinates of the layout. */
export type GraphShapePrimitive =
  | { readonly kind: 'circle'; readonly center: GraphPoint; readonly radius: number }
  | { readonly kind: 'polygon'; readonly points: readonly GraphPoint[] }
  | { readonly kind: 'line'; readonly points: readonly GraphPoint[] };

/** Colors and line width of vertices. Colors are CSS colors. */
export interface VertexStyleSpec {
  /** Fill color. */
  readonly fill?: string;
  /** Border color. */
  readonly stroke?: string;
  /** Border width in pixels. */
  readonly strokeWidth?: number;
}

/** Color, width and opacity of edges. */
export interface EdgeStyleSpec {
  /** Line color (a CSS color). */
  readonly stroke?: string;
  /** Line width in pixels. */
  readonly strokeWidth?: number;
  /** Opacity from 0 to 1. */
  readonly opacity?: number;
}

/** Style of highlighted vertices and edges. */
export interface GraphHighlightStyleSpec extends VertexStyleSpec {
  /** Opacity of highlighted edges from 0 to 1. */
  readonly opacity?: number;
}

/** Vertices and edges that a drawing emphasizes. */
export interface GraphHighlightSpec {
  /** Vertex indices. */
  readonly vertices: readonly number[];
  /** Edge indices. */
  readonly edges: readonly number[];
}

/** Rule that labels every edge: its weight, index or tag, or a function. */
export type EdgeLabelRule =
  'weight' | 'index' | 'tag' | ((edge: GraphEdge, index: number) => string);

/**
 * Function that draws one edge. Its arguments are the ends of the edge (or the points of a loop or
 * a bent parallel edge), the edge and its index.
 */
export type EdgeShapeFunction = (
  points: readonly GraphPoint[],
  edge: GraphEdge,
  index: number
) => readonly GraphShapePrimitive[];

// ---------------------------------------------------------------------------
// Shared property access
// ---------------------------------------------------------------------------

/** Attribute key of one property and the annotation key of its graph-wide value. */
export interface PropertyKeys {
  readonly attribute: string;
  readonly annotation: string;
}

/** Check a property value; throw a `TypeError` or `RangeError` when it is not valid. */
export type PropertyCheck = (fn: string, value: unknown) => void;

/** Values of an edge property: the value of the edge, or else the graph-wide one. */
export function edgeProperty(g: Graph, keys: PropertyKeys): unknown[] {
  const common = g.annotations[keys.annotation];
  return g.edges.map((e) => e.attributes?.[keys.attribute] ?? common);
}

/** Values of a vertex property: the value of the vertex, or else the graph-wide one. */
export function vertexProperty(g: Graph, keys: PropertyKeys): unknown[] {
  const common = g.annotations[keys.annotation];
  return g.nodes.map((node) => node.attributes?.[keys.attribute] ?? common);
}

/** Store a property on some edges. */
export function withEdgeProperty(
  fn: string,
  g: Graph,
  keys: PropertyKeys,
  refs: GraphEdgeRef | readonly GraphEdgeRef[],
  value: unknown
): Graph {
  const hit = new Set(edgeRefList(refs).flatMap((ref) => resolveEdgeIndices(fn, g, ref)));
  return rebuildGraph(
    g,
    g.nodes,
    g.edges.map((e, i) =>
      hit.has(i) ? { ...e, attributes: { ...e.attributes, [keys.attribute]: value } } : e
    )
  );
}

/** Store a property on some vertices. */
export function withVertexProperty(
  fn: string,
  g: Graph,
  keys: PropertyKeys,
  refs: GraphNodeRef | readonly GraphNodeRef[],
  value: unknown
): Graph {
  const hit = new Set(resolveVertexList(fn, g, refs));
  return rebuildGraph(
    g,
    g.nodes.map((node) =>
      hit.has(node.id)
        ? { ...node, attributes: { ...node.attributes, [keys.attribute]: value } }
        : node
    ),
    g.edges
  );
}

/** Check that a style has only known keys with valid values. */
export function checkStyle(fn: string, value: unknown, allowed: readonly string[]): void {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new TypeError(`${fn}: a style must be an object`);
  }
  for (const [key, x] of Object.entries(value)) {
    if (!allowed.includes(key)) throw new TypeError(`${fn}: unknown style property "${key}"`);
    if (x === undefined) continue;
    if (key === 'fill' || key === 'stroke') {
      if (typeof x !== 'string') throw new TypeError(`${fn}: ${key} must be a string`);
      continue;
    }
    if (typeof x !== 'number') throw new TypeError(`${fn}: ${key} must be a number`);
    if (!(x >= 0 && x < Infinity) || (key === 'opacity' && x > 1)) {
      throw new RangeError(`${fn}: ${key} is out of range`);
    }
  }
}

/** Check that a value is a function. */
export function checkFunction(fn: string, value: unknown): void {
  if (typeof value !== 'function') throw new TypeError(`${fn}: expected a function`);
}

// ---------------------------------------------------------------------------
// Edge labels, styles and shapes
// ---------------------------------------------------------------------------

const EDGE_LABEL: PropertyKeys = { attribute: 'label', annotation: 'edgeLabels' };
const EDGE_STYLE: PropertyKeys = { attribute: 'style', annotation: 'edgeStyle' };
const EDGE_SHAPE: PropertyKeys = { attribute: 'shapeFunction', annotation: 'edgeShapeFunction' };

/**
 * Labels of the edges (Wolfram `EdgeLabels`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One label per edge in stored order, `undefined` for an edge without a label
 */
export function edgeLabels(input: GraphInput): (string | undefined)[] {
  const g = asGraphObject('edgeLabels', input);
  const rule = g.annotations[EDGE_LABEL.annotation] as EdgeLabelRule | undefined;
  return g.edges.map((e, i) => {
    const own = e.attributes?.[EDGE_LABEL.attribute];
    if (own !== undefined) return String(own);
    if (rule === undefined) return undefined;
    if (typeof rule === 'function') return rule(e, i);
    if (rule === 'weight') return String(e.weight);
    if (rule === 'index') return String(i);
    const tag = e.attributes?.tag;
    return tag === undefined ? undefined : String(tag);
  });
}

/**
 * Set the labels of the edges (Wolfram `EdgeLabels`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param rule - Rule for every edge: `'weight'`, `'index'`, `'tag'` or a function. It applies to
 *   the edges without a label of their own.
 * @returns A new graph with the labels
 *
 * @example
 * edgeLabels(setEdgeLabels(pathGraph(2), [0, 1], 'road')); // ['road']
 */
export function setEdgeLabels(input: GraphInput, rule: EdgeLabelRule): Graph;
/** Label some edges with a text. */
export function setEdgeLabels(
  input: GraphInput,
  edges: GraphEdgeRef | readonly GraphEdgeRef[],
  label: string
): Graph;
export function setEdgeLabels(
  input: GraphInput,
  rule: EdgeLabelRule | GraphEdgeRef | readonly GraphEdgeRef[],
  label?: string
): Graph {
  const fn = 'setEdgeLabels';
  const g = asGraphObject(fn, input);
  if (label === undefined) {
    if (typeof rule !== 'function' && !['weight', 'index', 'tag'].includes(rule as string)) {
      throw new TypeError(`${fn}: the rule must be 'weight', 'index', 'tag' or a function`);
    }
    return g.withAnnotation(EDGE_LABEL.annotation, rule);
  }
  if (typeof label !== 'string') throw new TypeError(`${fn}: a label must be a string`);
  return withEdgeProperty(fn, g, EDGE_LABEL, rule as GraphEdgeRef, label);
}

const EDGE_STYLE_KEYS = ['stroke', 'strokeWidth', 'opacity'];

/**
 * Styles of the edges (Wolfram `EdgeStyle`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One style per edge: the graph-wide style with the properties of the edge on top
 */
export function edgeStyle(input: GraphInput): EdgeStyleSpec[] {
  const g = asGraphObject('edgeStyle', input);
  const common = g.annotations[EDGE_STYLE.annotation] as EdgeStyleSpec | undefined;
  return g.edges.map((e) => ({
    ...common,
    ...(e.attributes?.[EDGE_STYLE.attribute] as EdgeStyleSpec | undefined),
  }));
}

/**
 * Set the style of all edges, or of some edges (Wolfram `EdgeStyle`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param style - Style of every edge
 * @returns A new graph with the style
 */
export function setEdgeStyle(input: GraphInput, style: EdgeStyleSpec): Graph;
/** Style some edges. */
export function setEdgeStyle(
  input: GraphInput,
  edges: GraphEdgeRef | readonly GraphEdgeRef[],
  style: EdgeStyleSpec
): Graph;
export function setEdgeStyle(
  input: GraphInput,
  first: EdgeStyleSpec | GraphEdgeRef | readonly GraphEdgeRef[],
  style?: EdgeStyleSpec
): Graph {
  const fn = 'setEdgeStyle';
  const g = asGraphObject(fn, input);
  checkStyle(fn, style ?? first, EDGE_STYLE_KEYS);
  return style === undefined
    ? g.withAnnotation(EDGE_STYLE.annotation, first)
    : withEdgeProperty(fn, g, EDGE_STYLE, first as GraphEdgeRef, style);
}

/**
 * Shape functions of the edges (Wolfram `EdgeShapeFunction`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One function per edge, `undefined` where the default line is drawn
 */
export function edgeShapeFunction(input: GraphInput): (EdgeShapeFunction | undefined)[] {
  const g = asGraphObject('edgeShapeFunction', input);
  return edgeProperty(g, EDGE_SHAPE) as (EdgeShapeFunction | undefined)[];
}

/**
 * Set the function that draws all edges, or some edges (Wolfram `EdgeShapeFunction`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param shape - Function from the points of an edge to drawing elements
 * @returns A new graph with the shape function
 */
export function setEdgeShapeFunction(input: GraphInput, shape: EdgeShapeFunction): Graph;
/** Set the function that draws some edges. */
export function setEdgeShapeFunction(
  input: GraphInput,
  edges: GraphEdgeRef | readonly GraphEdgeRef[],
  shape: EdgeShapeFunction
): Graph;
export function setEdgeShapeFunction(
  input: GraphInput,
  first: EdgeShapeFunction | GraphEdgeRef | readonly GraphEdgeRef[],
  shape?: EdgeShapeFunction
): Graph {
  const fn = 'setEdgeShapeFunction';
  const g = asGraphObject(fn, input);
  checkFunction(fn, shape ?? first);
  return shape === undefined
    ? g.withAnnotation(EDGE_SHAPE.annotation, first)
    : withEdgeProperty(fn, g, EDGE_SHAPE, first as GraphEdgeRef, shape);
}

// ---------------------------------------------------------------------------
// Highlights
// ---------------------------------------------------------------------------

/**
 * Highlighted vertices and edges of a graph (Wolfram `GraphHighlight`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Ascending vertex and edge indices
 */
export function graphHighlight(input: GraphInput): GraphHighlightSpec {
  const g = asGraphObject('graphHighlight', input);
  const marked = (items: readonly { readonly attributes?: Readonly<Record<string, unknown>> }[]) =>
    [...items.keys()].filter((i) => items[i].attributes?.highlight === true);
  return { vertices: marked(g.nodes), edges: marked(g.edges) };
}

/** Elements to highlight; see {@link setGraphHighlight}. */
export interface GraphHighlightInput {
  /** Vertices, by index or name. */
  readonly vertices?: readonly GraphNodeRef[];
  /** Edges, by index or by endpoints. */
  readonly edges?: readonly GraphEdgeRef[];
}

/**
 * Set the highlighted vertices and edges (Wolfram `GraphHighlight`). Elements that are not listed
 * lose their highlight. The highlight is a property of the element, so it moves with it when an
 * operation renumbers vertices or edges.
 *
 * @param input - Graph object or square adjacency matrix
 * @param highlight - Vertices and edges
 * @returns A new graph with the highlight
 * @throws RangeError if a vertex or edge does not exist
 */
export function setGraphHighlight(input: GraphInput, highlight: GraphHighlightInput): Graph {
  const fn = 'setGraphHighlight';
  const g = asGraphObject(fn, input);
  if (typeof highlight !== 'object' || highlight === null) {
    throw new TypeError(`${fn}: highlight must be an object with vertices and edges`);
  }
  const vertices = new Set(resolveVertexList(fn, g, highlight.vertices ?? []));
  const edges = new Set((highlight.edges ?? []).flatMap((ref) => resolveEdgeIndices(fn, g, ref)));
  const mark = <T extends { readonly attributes?: Readonly<Record<string, unknown>> }>(
    item: T,
    on: boolean
  ): T => {
    if (!on && item.attributes?.highlight === undefined) return item;
    const { highlight: _previous, ...rest } = item.attributes ?? {};
    return { ...item, attributes: on ? { ...rest, highlight: true } : rest };
  };
  return rebuildGraph(
    g,
    g.nodes.map((node) => mark(node, vertices.has(node.id))),
    g.edges.map((e, i) => mark(e, edges.has(i)))
  );
}

/** Style of highlighted elements when a graph sets none. */
const DEFAULT_HIGHLIGHT: GraphHighlightStyleSpec = {
  fill: '#d62728',
  stroke: '#d62728',
  strokeWidth: 3,
};

/**
 * Style of the highlighted elements (Wolfram `GraphHighlightStyle`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns The style; the default is a red fill and a red line 3 pixels wide
 */
export function graphHighlightStyle(input: GraphInput): GraphHighlightStyleSpec {
  const g = asGraphObject('graphHighlightStyle', input);
  return {
    ...DEFAULT_HIGHLIGHT,
    ...(g.annotations.graphHighlightStyle as GraphHighlightStyleSpec | undefined),
  };
}

/**
 * Set the style of the highlighted elements (Wolfram `GraphHighlightStyle`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param style - Properties that differ from the default style
 * @returns A new graph with the style
 */
export function setGraphHighlightStyle(input: GraphInput, style: GraphHighlightStyleSpec): Graph {
  const fn = 'setGraphHighlightStyle';
  checkStyle(fn, style, ['fill', 'stroke', 'strokeWidth', 'opacity']);
  return asGraphObject(fn, input).withAnnotation('graphHighlightStyle', style);
}
