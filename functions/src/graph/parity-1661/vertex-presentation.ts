/**
 * Presentation properties of vertices: coordinates, labels, shapes, sizes and styles (#1661).
 *
 * @packageDocumentation
 */

import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import type { GraphInput, GraphNodeRef } from '../parity-1659/types.js';
import { vertexRef } from '../parity-1660/edge-accessors.js';
import { rebuildGraph } from '../parity-1660/graph-internals.js';
import {
  graphLayout,
  type GraphLayoutOptions,
  type GraphPoint,
} from '../parity-1660/graph-layout.js';
import {
  checkFunction,
  checkStyle,
  vertexProperty,
  withVertexProperty,
  type GraphShapePrimitive,
  type PropertyKeys,
  type VertexStyleSpec,
} from '../parity-1660/graph-presentation.js';

const LABEL: PropertyKeys = { attribute: 'label', annotation: 'vertexLabels' };
const SHAPE: PropertyKeys = { attribute: 'shape', annotation: 'vertexShape' };
const SHAPE_FUNCTION: PropertyKeys = {
  attribute: 'shapeFunction',
  annotation: 'vertexShapeFunction',
};
const SIZE: PropertyKeys = { attribute: 'size', annotation: 'vertexSize' };
const STYLE: PropertyKeys = { attribute: 'style', annotation: 'vertexStyle' };
const COORDINATES: PropertyKeys = { attribute: 'coordinates', annotation: 'vertexCoordinates' };

// ---------------------------------------------------------------------------
// Coordinates
// ---------------------------------------------------------------------------

function readPoint(fn: string, value: unknown): GraphPoint {
  if (!Array.isArray(value) || value.length !== 2 || !value.every((c) => typeof c === 'number')) {
    throw new TypeError(`${fn}: a coordinate must be a pair [x, y] of numbers`);
  }
  if (!value.every((c) => Number.isFinite(c))) {
    throw new RangeError(`${fn}: coordinates must be finite`);
  }
  return [value[0] as number, value[1] as number];
}

/**
 * Coordinates of the vertices (Wolfram `VertexCoordinates`).
 *
 * When every vertex has stored coordinates (from {@link setVertexCoordinates}, `planarGraph` or
 * `morphologicalGraph`), these are the result. Otherwise the default `graphLayout` places the
 * vertices, and stored coordinates of single vertices override it.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One `[x, y]` point per vertex
 */
export function vertexCoordinates(input: GraphInput): GraphPoint[] {
  const fn = 'vertexCoordinates';
  const g = asGraphObject(fn, input);
  const stored = g.nodes.map((node) => node.attributes?.[COORDINATES.attribute]);
  if (stored.every((p) => p !== undefined)) return stored.map((p) => readPoint(fn, p));
  const layout = graphLayout(g);
  return stored.map((p, v) => (p === undefined ? layout[v] : readPoint(fn, p)));
}

/**
 * Set the coordinates of the vertices (Wolfram `VertexCoordinates`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param coordinates - One point per vertex, or the options of a `graphLayout`
 * @returns A new graph with the coordinates
 */
export function setVertexCoordinates(
  input: GraphInput,
  coordinates: readonly (readonly [number, number])[] | GraphLayoutOptions
): Graph;
/** Set the coordinates of one vertex. */
export function setVertexCoordinates(
  input: GraphInput,
  vertex: GraphNodeRef,
  coordinates: readonly [number, number]
): Graph;
export function setVertexCoordinates(
  input: GraphInput,
  coordinates: readonly (readonly [number, number])[] | GraphLayoutOptions | GraphNodeRef,
  point?: readonly [number, number]
): Graph {
  const fn = 'setVertexCoordinates';
  const g = asGraphObject(fn, input);
  if (point !== undefined) {
    return withVertexProperty(
      fn,
      g,
      COORDINATES,
      coordinates as GraphNodeRef,
      readPoint(fn, point)
    );
  }
  if (typeof coordinates !== 'object' || coordinates === null) {
    throw new TypeError(`${fn}: expected a list of points or layout options`);
  }
  const points: readonly unknown[] = Array.isArray(coordinates)
    ? coordinates
    : graphLayout(g, coordinates as GraphLayoutOptions);
  if (points.length !== g.nodes.length) {
    throw new RangeError(`${fn}: expected ${g.nodes.length} points`);
  }
  return rebuildGraph(
    g,
    g.nodes.map((node) => ({
      ...node,
      attributes: { ...node.attributes, [COORDINATES.attribute]: readPoint(fn, points[node.id]) },
    })),
    g.edges
  );
}

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

/** Rule that labels every vertex: its name (or index without one), index, weight, or a function. */
export type VertexLabelRule =
  'name' | 'index' | 'weight' | ((vertex: GraphNodeRef, index: number) => string);

/**
 * Labels of the vertices (Wolfram `VertexLabels`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One label per vertex, `undefined` for a vertex without a label
 */
export function vertexLabels(input: GraphInput): (string | undefined)[] {
  const g = asGraphObject('vertexLabels', input);
  const rule = g.annotations[LABEL.annotation] as VertexLabelRule | undefined;
  return g.nodes.map((node) => {
    const own = node.attributes?.[LABEL.attribute];
    if (own !== undefined) return String(own);
    if (rule === undefined) return undefined;
    if (typeof rule === 'function') return rule(vertexRef(node), node.id);
    if (rule === 'name') return String(vertexRef(node));
    if (rule === 'index') return String(node.id);
    return String(node.attributes?.weight ?? 1);
  });
}

/**
 * Set the labels of the vertices (Wolfram `VertexLabels`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param rule - Rule for every vertex: `'name'`, `'index'`, `'weight'` or a function. It applies to
 *   the vertices without a label of their own.
 * @returns A new graph with the labels
 */
export function setVertexLabels(input: GraphInput, rule: VertexLabelRule): Graph;
/** Label some vertices with a text. */
export function setVertexLabels(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  label: string
): Graph;
export function setVertexLabels(
  input: GraphInput,
  rule: VertexLabelRule | GraphNodeRef | readonly GraphNodeRef[],
  label?: string
): Graph {
  const fn = 'setVertexLabels';
  const g = asGraphObject(fn, input);
  if (label === undefined) {
    if (typeof rule !== 'function' && !['name', 'index', 'weight'].includes(rule as string)) {
      throw new TypeError(`${fn}: the rule must be 'name', 'index', 'weight' or a function`);
    }
    return g.withAnnotation(LABEL.annotation, rule);
  }
  if (typeof label !== 'string') throw new TypeError(`${fn}: a label must be a string`);
  return withVertexProperty(fn, g, LABEL, rule as GraphNodeRef, label);
}

// ---------------------------------------------------------------------------
// Shapes and sizes
// ---------------------------------------------------------------------------

/**
 * Shape of a vertex: a named shape, or the corners of a polygon in the square from `[-1, -1]` to
 * `[1, 1]`.
 */
export type VertexShapeSpec =
  | 'circle'
  | 'square'
  | 'diamond'
  | 'triangle'
  | 'hexagon'
  | 'star'
  | readonly (readonly [number, number])[];

const SHAPE_NAMES = ['circle', 'square', 'diamond', 'triangle', 'hexagon', 'star'];

/**
 * Shapes of the vertices (Wolfram `VertexShape`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One shape per vertex; the default is `'circle'`
 */
export function vertexShape(input: GraphInput): VertexShapeSpec[] {
  const g = asGraphObject('vertexShape', input);
  return vertexProperty(g, SHAPE).map((s) => (s ?? 'circle') as VertexShapeSpec);
}

/**
 * Set the shape of all vertices, or of some vertices (Wolfram `VertexShape`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param shape - Shape of every vertex
 * @returns A new graph with the shape
 */
export function setVertexShape(input: GraphInput, shape: VertexShapeSpec): Graph;
/** Set the shape of some vertices. */
export function setVertexShape(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  shape: VertexShapeSpec
): Graph;
export function setVertexShape(
  input: GraphInput,
  first: VertexShapeSpec | GraphNodeRef | readonly GraphNodeRef[],
  shape?: VertexShapeSpec
): Graph {
  const fn = 'setVertexShape';
  const g = asGraphObject(fn, input);
  const value: unknown = shape ?? first;
  if (Array.isArray(value)) {
    if (value.length < 3) throw new RangeError(`${fn}: a polygon needs at least three corners`);
    for (const p of value) readPoint(fn, p);
  } else if (typeof value !== 'string' || !SHAPE_NAMES.includes(value)) {
    throw new TypeError(`${fn}: unknown shape; use ${SHAPE_NAMES.join(', ')} or a polygon`);
  }
  return shape === undefined
    ? g.withAnnotation(SHAPE.annotation, first)
    : withVertexProperty(fn, g, SHAPE, first as GraphNodeRef, shape);
}

/**
 * Function that draws one vertex. Its arguments are the coordinates of the vertex, its name (or its
 * index when it has no name), and its width and height in the coordinates of the layout.
 */
export type VertexShapeFunction = (
  center: GraphPoint,
  vertex: GraphNodeRef,
  size: readonly [number, number]
) => readonly GraphShapePrimitive[];

/**
 * Shape functions of the vertices (Wolfram `VertexShapeFunction`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One function per vertex, `undefined` where {@link vertexShape} applies
 */
export function vertexShapeFunction(input: GraphInput): (VertexShapeFunction | undefined)[] {
  const g = asGraphObject('vertexShapeFunction', input);
  return vertexProperty(g, SHAPE_FUNCTION) as (VertexShapeFunction | undefined)[];
}

/**
 * Set the function that draws all vertices, or some vertices (Wolfram `VertexShapeFunction`). It
 * takes precedence over the vertex shape.
 *
 * @param input - Graph object or square adjacency matrix
 * @param shape - Function from center, vertex and size to drawing elements
 * @returns A new graph with the shape function
 */
export function setVertexShapeFunction(input: GraphInput, shape: VertexShapeFunction): Graph;
/** Set the function that draws some vertices. */
export function setVertexShapeFunction(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  shape: VertexShapeFunction
): Graph;
export function setVertexShapeFunction(
  input: GraphInput,
  first: VertexShapeFunction | GraphNodeRef | readonly GraphNodeRef[],
  shape?: VertexShapeFunction
): Graph {
  const fn = 'setVertexShapeFunction';
  const g = asGraphObject(fn, input);
  checkFunction(fn, shape ?? first);
  return shape === undefined
    ? g.withAnnotation(SHAPE_FUNCTION.annotation, first)
    : withVertexProperty(fn, g, SHAPE_FUNCTION, first as GraphNodeRef, shape);
}

/**
 * Size of a vertex as a fraction of the shortest distance between two vertices of the drawing: the
 * diameter, or width and height.
 */
export type VertexSizeSpec = number | readonly [number, number];

/**
 * Sizes of the vertices (Wolfram `VertexSize`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One size per vertex, `undefined` where the default size of the drawing applies
 */
export function vertexSize(input: GraphInput): (VertexSizeSpec | undefined)[] {
  const g = asGraphObject('vertexSize', input);
  return vertexProperty(g, SIZE) as (VertexSizeSpec | undefined)[];
}

/**
 * Set the size of all vertices, or of some vertices (Wolfram `VertexSize`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param size - Size of every vertex, as a fraction of the shortest distance between vertices
 * @returns A new graph with the size
 */
export function setVertexSize(input: GraphInput, size: VertexSizeSpec): Graph;
/** Set the size of some vertices. */
export function setVertexSize(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  size: VertexSizeSpec
): Graph;
export function setVertexSize(
  input: GraphInput,
  first: VertexSizeSpec | GraphNodeRef | readonly GraphNodeRef[],
  size?: VertexSizeSpec
): Graph {
  const fn = 'setVertexSize';
  const g = asGraphObject(fn, input);
  const value: unknown = size ?? first;
  const parts: readonly unknown[] = Array.isArray(value) ? value : [value];
  if (Array.isArray(value) && value.length !== 2) {
    throw new TypeError(`${fn}: a size must be a number or a pair [width, height]`);
  }
  for (const part of parts) {
    if (typeof part !== 'number') throw new TypeError(`${fn}: a size must be a number`);
    if (!(part > 0 && part < Infinity)) throw new RangeError(`${fn}: a size must be positive`);
  }
  return size === undefined
    ? g.withAnnotation(SIZE.annotation, first)
    : withVertexProperty(fn, g, SIZE, first as GraphNodeRef, size);
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

/**
 * Styles of the vertices (Wolfram `VertexStyle`).
 *
 * @param input - Graph object or square adjacency matrix
 * @returns One style per vertex: the graph-wide style with the properties of the vertex on top
 */
export function vertexStyle(input: GraphInput): VertexStyleSpec[] {
  const g = asGraphObject('vertexStyle', input);
  const common = g.annotations[STYLE.annotation] as VertexStyleSpec | undefined;
  return g.nodes.map((node) => ({
    ...common,
    ...(node.attributes?.[STYLE.attribute] as VertexStyleSpec | undefined),
  }));
}

/**
 * Set the style of all vertices, or of some vertices (Wolfram `VertexStyle`).
 *
 * @param input - Graph object or square adjacency matrix
 * @param style - Style of every vertex
 * @returns A new graph with the style
 */
export function setVertexStyle(input: GraphInput, style: VertexStyleSpec): Graph;
/** Style some vertices. */
export function setVertexStyle(
  input: GraphInput,
  vertices: GraphNodeRef | readonly GraphNodeRef[],
  style: VertexStyleSpec
): Graph;
export function setVertexStyle(
  input: GraphInput,
  first: VertexStyleSpec | GraphNodeRef | readonly GraphNodeRef[],
  style?: VertexStyleSpec
): Graph {
  const fn = 'setVertexStyle';
  const g = asGraphObject(fn, input);
  checkStyle(fn, style ?? first, ['fill', 'stroke', 'strokeWidth']);
  return style === undefined
    ? g.withAnnotation(STYLE.annotation, first)
    : withVertexProperty(fn, g, STYLE, first as GraphNodeRef, style);
}
