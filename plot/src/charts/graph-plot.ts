/**
 * Drawing of a graph (vertices and edges) as SVG or TikZ (#1660, #1661).
 *
 * @packageDocumentation
 */

import {
  edgeLabels,
  edgeShapeFunction,
  edgeStyle,
  graphHighlight,
  graphHighlightStyle,
  graphLayout,
  vertexAdd,
  vertexCoordinates,
  vertexLabels,
  vertexShape,
  vertexShapeFunction,
  vertexSize,
  vertexStyle,
  type Graph,
  type GraphInput,
  type GraphLayoutOptions,
  type GraphPoint,
  type GraphShapePrimitive,
} from '@danielsimonjr/mathts-functions';
import { emit } from '../render/emit.js';
import type { Prim } from '../render/scene.js';
import { THEMES } from '../render/svg.js';
import type { PlotOptions } from '../render/types.js';

/** Options for {@link graphPlot}. */
export interface GraphPlotOptions extends Pick<
  PlotOptions,
  'title' | 'width' | 'height' | 'theme' | 'palette' | 'format' | 'tikz'
> {
  /** Layout of the vertices. It replaces coordinates that the graph has. */
  readonly layout?: GraphLayoutOptions;
}

type Point = [number, number];

/** Corners of the named shapes in the square from -1 to 1, counterclockwise with `y` upwards. */
const SHAPES: Readonly<Record<string, readonly Point[] | undefined>> = {
  square: [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ],
  diamond: [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ],
  triangle: ring(3, 1),
  hexagon: ring(6, 1),
  star: ring(5, 1).flatMap((p, i) => [p, ring(5, 0.45, Math.PI / 5)[i]]),
};

function ring(n: number, radius: number, turn = 0): Point[] {
  return Array.from({ length: n }, (_, i): Point => {
    const angle = Math.PI / 2 + turn + (2 * Math.PI * i) / n;
    return [radius * Math.cos(angle), radius * Math.sin(angle)];
  });
}

/** Outline of a vertex: an ellipse with these half axes, or a polygon. Layout coordinates. */
interface Outline {
  readonly center: GraphPoint;
  readonly half: Point;
  readonly polygon: readonly Point[] | null;
}

function contains({ center, half, polygon }: Outline, [x, y]: Point): boolean {
  if (polygon === null) {
    return Math.hypot((x - center[0]) / half[0], (y - center[1]) / half[1]) < 1;
  }
  let inside = false;
  polygon.forEach(([x1, y1], i) => {
    const [x2, y2] = polygon[(i + 1) % polygon.length];
    if (y1 > y !== y2 > y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)) inside = !inside;
  });
  return inside;
}

/** Cut the end of a line that lies inside an outline. */
function trimEnd(points: readonly Point[], outline: Outline): Point[] {
  let last = points.length - 1;
  while (last > 0 && contains(outline, points[last - 1])) last--;
  if (last === 0) return [...points];
  let outer = points[last - 1];
  let inner = points[last];
  for (let i = 0; i < 40; i++) {
    const middle: Point = [(outer[0] + inner[0]) / 2, (outer[1] + inner[1]) / 2];
    if (contains(outline, middle)) inner = middle;
    else outer = middle;
  }
  return [...points.slice(0, last), outer];
}

/** Points of a quadratic curve from `a` to `b` that passes at distance `bend` from the middle. */
function curve(a: GraphPoint, b: GraphPoint, bend: number): Point[] {
  if (bend === 0) return [a, b];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const control: Point = [
    (a[0] + b[0]) / 2 - (2 * bend * (b[1] - a[1])) / length,
    (a[1] + b[1]) / 2 + (2 * bend * (b[0] - a[0])) / length,
  ];
  return Array.from({ length: 21 }, (_, i): Point => {
    const t = i / 20;
    const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
    return [p * a[0] + q * control[0] + r * b[0], p * a[1] + q * control[1] + r * b[1]];
  });
}

/** Circle through a vertex, above it. */
function loop([x, y]: GraphPoint, radius: number): Point[] {
  return Array.from({ length: 33 }, (_, i): Point => {
    const angle = -Math.PI / 2 + (2 * Math.PI * i) / 32;
    return [x + radius * Math.cos(angle), y + radius + radius * Math.sin(angle)];
  });
}

/** Lines of all edges: straight, bent for parallel and opposite edges, or a loop. */
function edgePaths(g: Graph, points: readonly GraphPoint[], unit: number): Point[][] {
  const groups = new Map<string, number[]>();
  g.edges.forEach(({ from, to }, i) => {
    const key = `${Math.min(from, to)}:${Math.max(from, to)}`;
    groups.set(key, [...(groups.get(key) ?? []), i]);
  });
  const paths = new Array<Point[]>(g.edges.length);
  for (const group of groups.values()) {
    group.forEach((i, place) => {
      const { from, to } = g.edges[i];
      if (from === to) {
        paths[i] = loop(points[from], unit * (0.3 + 0.12 * place));
        return;
      }
      // The side of a bend belongs to the pair and not to the direction of the edge.
      const bend = 0.25 * unit * (place - (group.length - 1) / 2) * (from < to ? 1 : -1);
      paths[i] = curve(points[from], points[to], bend);
    });
  }
  return paths;
}

function shortestDistance(points: readonly GraphPoint[]): number {
  let least = Infinity;
  points.forEach((p, i) => {
    for (const q of points.slice(i + 1)) {
      const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (d > 0 && d < least) least = d;
    }
  });
  return least === Infinity ? 1 : least;
}

/** Default vertex width as a fraction of the shortest distance between vertices. */
const DEFAULT_SIZE = 0.3;
/** Largest default vertex width in pixels. */
const DEFAULT_WIDTH_PX = 18;

/**
 * Draw a graph as SVG (default) or TikZ (`format: 'tikz'`).
 *
 * The drawing uses the presentation properties of the graph: `vertexCoordinates`, `vertexLabels`,
 * `vertexShape`, `vertexShapeFunction`, `vertexSize`, `vertexStyle`, `edgeLabels`, `edgeStyle`,
 * `edgeShapeFunction`, `graphHighlight` and `graphHighlightStyle`. Edges of a directed graph have an
 * arrowhead, parallel edges are bent, and a loop is a circle at its vertex.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Layout, size, theme and output format
 * @returns The SVG or TikZ text
 *
 * @example
 * graphPlot(setVertexLabels(cycleGraph(4), 'index')); // '<svg ...'
 */
export function graphPlot(input: GraphInput, options: GraphPlotOptions = {}): string {
  // Adding no vertex turns a matrix into a graph object.
  const g = vertexAdd(input, []);
  const { width = 420, height = 420 } = options;
  for (const [name, x] of Object.entries({ width, height })) {
    if (typeof x !== 'number') throw new TypeError(`graphPlot: ${name} must be a number`);
    if (!(x > 0 && x < Infinity)) {
      throw new RangeError(`graphPlot: ${name} must be a positive finite number`);
    }
  }
  const theme = THEMES[options.theme ?? 'light'];
  const color = options.palette?.[0] ?? theme.series[0];
  const top = options.title === undefined ? 0 : 28;
  const points =
    options.layout === undefined ? vertexCoordinates(g) : graphLayout(g, options.layout);
  const unit = shortestDistance(points);

  // A uniform scale keeps circles round.
  const pad = 36;
  const paths = edgePaths(g, points, unit);
  const givenSizes = vertexSize(g).map((size): Point | null => {
    if (size === undefined) return null;
    return typeof size === 'number' ? [size * unit, size * unit] : [size[0] * unit, size[1] * unit];
  });
  // The frame holds the vertices with their sizes, the bent edges and the loops.
  const xs = paths.flatMap((path) => path.map((p) => p[0]));
  const ys = paths.flatMap((path) => path.map((p) => p[1]));
  points.forEach(([x, y], v) => {
    const [w, h] = givenSizes[v] ?? [0, 0];
    xs.push(x - w / 2, x + w / 2);
    ys.push(y - h / 2, y + h / 2);
  });
  const lowX = xs.reduce((a, b) => Math.min(a, b), Infinity);
  const lowY = ys.reduce((a, b) => Math.min(a, b), Infinity);
  const spanX = xs.reduce((a, b) => Math.max(a, b), -Infinity) - lowX;
  const spanY = ys.reduce((a, b) => Math.max(a, b), -Infinity) - lowY;
  const roomX = Math.max(10, width - 2 * pad);
  const roomY = Math.max(10, height - top - 2 * pad);
  const scale =
    spanX > 0 || spanY > 0
      ? Math.min(spanX > 0 ? roomX / spanX : Infinity, spanY > 0 ? roomY / spanY : Infinity)
      : Math.min(roomX, roomY) / (2 * unit);
  const toScreen = ([x, y]: GraphPoint): Point => [
    width / 2 + (x - lowX - spanX / 2) * scale,
    top + (height - top) / 2 - (y - lowY - spanY / 2) * scale,
  ];

  const defaultSide = Math.min(DEFAULT_SIZE * unit, DEFAULT_WIDTH_PX / scale);
  const sizes = givenSizes.map((size): Point => size ?? [defaultSide, defaultSide]);
  const outlines = vertexShape(g).map((shape, v): Outline => {
    const center = points[v];
    const half: Point = [sizes[v][0] / 2, sizes[v][1] / 2];
    const corners = typeof shape === 'string' ? SHAPES[shape] : shape;
    const polygon =
      corners?.map((c): Point => [center[0] + c[0] * half[0], center[1] + c[1] * half[1]]) ?? null;
    return { center, half, polygon };
  });

  const prims: Prim[] = [];
  const drawLine = (line: readonly Point[], stroke: string, w: number, opacity?: number): void => {
    const pts = line.map(toScreen);
    if (opacity === undefined && pts.length > 2) {
      prims.push({ k: 'polyline', pts, stroke, w });
      return;
    }
    for (let i = 0; i + 1 < pts.length; i++) {
      const [[x1, y1], [x2, y2]] = [pts[i], pts[i + 1]];
      prims.push({ k: 'line', x1, y1, x2, y2, stroke, w, opacity });
    }
  };
  const drawPolygon = (corners: readonly GraphPoint[], fill: string, stroke: string, w: number) => {
    const pts = corners.map(toScreen);
    prims.push({ k: 'polygon', pts, fill, stroke: w === 1 ? stroke : 'none' });
    if (w !== 1 && w > 0) prims.push({ k: 'polyline', pts: [...pts, pts[0]], stroke, w });
  };
  const drawShapes = (
    shapes: readonly GraphShapePrimitive[],
    fill: string,
    stroke: string,
    w: number,
    opacity?: number
  ): void => {
    for (const shape of shapes) {
      if (shape.kind === 'circle') {
        const [cx, cy] = toScreen(shape.center);
        prims.push({ k: 'circle', cx, cy, r: shape.radius * scale, fill, stroke, w, opacity });
      } else if (shape.kind === 'polygon') {
        drawPolygon(shape.points, fill, stroke, w);
      } else if (shape.kind === 'line') {
        drawLine(shape.points as readonly Point[], stroke, w, opacity);
      } else {
        throw new TypeError('graphPlot: a shape function returned an unknown element');
      }
    }
  };
  const label = (at: Point, s: string): void => {
    prims.push({ k: 'text', x: at[0], y: at[1], s, fill: theme.fg, anchor: 'middle', size: 11 });
  };

  const highlight = graphHighlight(g);
  const emphasis = graphHighlightStyle(g);
  const litEdges = new Set(highlight.edges);
  const litVertices = new Set(highlight.vertices);

  const styles = edgeStyle(g);
  const edgeShapes = edgeShapeFunction(g);
  const midpoints: Point[] = [];
  g.edges.forEach((edge, i) => {
    const style = litEdges.has(i) ? { ...styles[i], ...emphasis } : styles[i];
    const { stroke = theme.muted, strokeWidth: w = 1.5, opacity } = style;
    const path = paths[i];
    const middle = (path.length - 1) / 2;
    const [a, b] = [path[Math.floor(middle)], path[Math.ceil(middle)]];
    midpoints.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
    const shape = edgeShapes[i];
    if (shape !== undefined) {
      drawShapes(shape(path, edge, i), stroke, stroke, w, opacity);
      return;
    }
    if (!g.directed) {
      drawLine(path, stroke, w, opacity);
      return;
    }
    const visible = trimEnd(path, outlines[edge.to]);
    const tip = visible[visible.length - 1];
    const head = Math.max(7, 3 * w) / scale;
    // Direction of the line one arrow length before its end.
    let back = visible.length - 2;
    while (back > 0 && Math.hypot(tip[0] - visible[back][0], tip[1] - visible[back][1]) < head) {
      back--;
    }
    const [dx, dy] = [tip[0] - visible[back][0], tip[1] - visible[back][1]];
    const length = Math.hypot(dx, dy) || 1;
    const [ux, uy] = [dx / length, dy / length];
    const base: Point = [tip[0] - head * ux, tip[1] - head * uy];
    drawLine([...visible.slice(0, back + 1), base], stroke, w, opacity);
    drawPolygon(
      [
        tip,
        [base[0] - 0.45 * head * uy, base[1] + 0.45 * head * ux],
        [base[0] + 0.45 * head * uy, base[1] - 0.45 * head * ux],
      ],
      stroke,
      stroke,
      1
    );
  });

  const vertexStyles = vertexStyle(g);
  const vertexShapes = vertexShapeFunction(g);
  g.nodes.forEach(({ id, name }) => {
    const style = litVertices.has(id) ? { ...vertexStyles[id], ...emphasis } : vertexStyles[id];
    const { fill = color, stroke = theme.fg, strokeWidth: w = 1 } = style;
    const { center, half, polygon } = outlines[id];
    const shape = vertexShapes[id];
    if (shape !== undefined) {
      drawShapes(shape(center, name ?? id, sizes[id]), fill, stroke, w);
    } else if (polygon !== null) {
      drawPolygon(polygon, fill, stroke, w);
    } else if (half[0] === half[1]) {
      const [cx, cy] = toScreen(center);
      prims.push({ k: 'circle', cx, cy, r: half[0] * scale, fill, stroke, w });
    } else {
      const ellipse = ring(48, 1);
      drawPolygon(
        ellipse.map(([x, y]) => [center[0] + x * half[0], center[1] + y * half[1]]),
        fill,
        stroke,
        w
      );
    }
  });

  edgeLabels(g).forEach((s, i) => {
    if (s === undefined) return;
    const [x, y] = toScreen(midpoints[i]);
    label([x, y - 4], s);
  });
  vertexLabels(g).forEach((s, v) => {
    if (s === undefined) return;
    const [x, y] = toScreen(points[v]);
    label([x, y - (sizes[v][1] / 2) * scale - 4], s);
  });
  if (options.title !== undefined) {
    prims.push({
      k: 'text',
      x: width / 2,
      y: 20,
      s: options.title,
      fill: theme.fg,
      anchor: 'middle',
      size: 14,
    });
  }
  return emit({ width, height, bg: theme.bg, prims }, options);
}
