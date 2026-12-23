/**
 * `graphPlot` (#1660, #1661): the presentation properties of a graph reach the drawing.
 *
 * The expected screen positions follow from the coordinates by hand: a uniform scale into the
 * canvas without its margin of 36 pixels, with the y axis turned.
 */
import { describe, expect, it } from 'vitest';
import {
  cycleGraph,
  digraph,
  graph,
  pathGraph,
  setEdgeLabels,
  setEdgeShapeFunction,
  setEdgeStyle,
  setGraphHighlight,
  setGraphHighlightStyle,
  setVertexCoordinates,
  setVertexLabels,
  setVertexShape,
  setVertexShapeFunction,
  setVertexSize,
  setVertexStyle,
} from '@danielsimonjr/mathts-functions';
import { graphPlot } from '../../src/index.js';

const square = setVertexCoordinates(cycleGraph(4), [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]);

/** Attribute values of all elements of one kind. */
function elements(svg: string, tag: string): Record<string, string>[] {
  return [...svg.matchAll(new RegExp(`<${tag} ([^>]*?)/?>`, 'g'))].map(([, body]) =>
    Object.fromEntries([...body.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]))
  );
}

describe('graphPlot (#1660, #1661)', () => {
  it('puts vertices at their coordinates and joins them', () => {
    const svg = graphPlot(square, { width: 272, height: 372 });
    // 200 x 300 pixels inside the margin, so the scale is 200 in both directions.
    const at = elements(svg, 'circle').map((c) => [Number(c.cx), Number(c.cy)]);
    expect(at).toEqual([
      [36, 286],
      [236, 286],
      [236, 86],
      [36, 86],
    ]);
    const lines = elements(svg, 'line').map((l) => [l.x1, l.y1, l.x2, l.y2].map(Number));
    expect(lines).toHaveLength(4);
    square.edges.forEach((e, i) => expect(lines[i]).toEqual([...at[e.from], ...at[e.to]]));
  });

  it('draws arrowheads that end at the border of the target', () => {
    const g = setVertexSize(
      setVertexCoordinates(digraph({ edges: [[0, 1]] }), [
        [0, 0],
        [1, 0],
      ]),
      0.2
    );
    const svg = graphPlot(g, { width: 312, height: 200 });
    // The frame holds the vertex borders: 1.2 units in 240 pixels, 200 pixels per unit.
    const [source, target] = elements(svg, 'circle').map((c) => [Number(c.cx), Number(c.r)]);
    expect([source, target]).toEqual([
      [56, 20],
      [256, 20],
    ]);
    const [head] = elements(svg, 'polygon');
    const tip = head.points.trim().split(/\s+/)[0].split(',').map(Number);
    expect(tip[0]).toBeCloseTo(236, 1);
    expect(tip[1]).toBeCloseTo(100, 1);
    expect(elements(graphPlot(square), 'polygon')).toHaveLength(0);
  });

  it('separates parallel edges, opposite edges and loops', () => {
    const parallel = graphPlot(
      graph({
        edges: [
          [0, 1],
          [0, 1],
          [0, 0],
        ],
      })
    );
    const lines = elements(parallel, 'polyline').map((p) => p.points);
    expect(new Set(lines).size).toBe(3);
    const opposite = elements(
      graphPlot(
        digraph({
          edges: [
            [0, 1],
            [1, 0],
          ],
        })
      ),
      'polyline'
    );
    expect(new Set(opposite.map((p) => p.points)).size).toBe(2);
    // Everything stays on the canvas.
    const numbers = lines.flatMap((p) =>
      p
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number)
    );
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...numbers)).toBeLessThanOrEqual(420);
  });

  it('writes labels as escaped text', () => {
    const g = setEdgeLabels(
      setVertexLabels(square, (v) => `v<${String(v)}>`),
      'weight'
    );
    const svg = graphPlot(g, { title: 'Ring & more' });
    expect(svg).toContain('v&lt;3&gt;');
    expect(svg.match(/>1<\/text>/g)).toHaveLength(4);
    expect(svg).toContain('Ring &amp; more');
  });

  it('applies shapes, styles and highlights', () => {
    let g = setVertexStyle(square, { fill: '#123456' });
    g = setVertexShape(g, 1, 'square');
    g = setVertexShape(g, 2, 'star');
    g = setEdgeStyle(g, 0, { stroke: '#00ff00', opacity: 0.5 });
    g = setGraphHighlight(g, { vertices: [3], edges: [2] });
    g = setGraphHighlightStyle(g, { fill: '#abcdef', stroke: '#fedcba', strokeWidth: 5 });
    const svg = graphPlot(g);
    expect(elements(svg, 'circle').map((c) => c.fill)).toEqual(['#123456', '#abcdef']);
    expect(elements(svg, 'polygon').map((p) => p.points.trim().split(/\s+/).length)).toEqual([
      4, 10,
    ]);
    const lines = elements(svg, 'line');
    expect(lines[0]).toMatchObject({ stroke: '#00ff00', 'stroke-opacity': '0.5' });
    expect(lines[2]).toMatchObject({ stroke: '#fedcba', 'stroke-width': '5' });
  });

  it('calls shape functions in layout coordinates', () => {
    let g = setVertexShapeFunction(square, 0, (center, vertex, size) => {
      expect([center, vertex]).toEqual([[0, 0], 0]);
      expect(size[0]).toBeGreaterThan(0);
      return [{ kind: 'polygon', points: [center, [0.1, 0], [0, 0.1]] }];
    });
    g = setEdgeShapeFunction(g, (points) => [
      { kind: 'line', points: [points[0], [0.5, 0.5], points[points.length - 1]] },
    ]);
    const svg = graphPlot(g);
    expect(elements(svg, 'polygon')).toHaveLength(1);
    expect(elements(svg, 'circle')).toHaveLength(3);
    // Every edge passes the middle of the canvas.
    const lines = elements(svg, 'polyline').map((p) => p.points.trim().split(/\s+/)[1]);
    expect(lines).toEqual(['210,210', '210,210', '210,210', '210,210']);
  });

  it('accepts matrices, other layouts and TikZ', () => {
    const svg = graphPlot(
      [
        [0, 1],
        [1, 0],
      ],
      { layout: { method: 'circular' } }
    );
    expect(elements(svg, 'circle')).toHaveLength(2);
    const tikz = graphPlot(pathGraph(3), { format: 'tikz' });
    expect(tikz).toContain('\\begin{tikzpicture}');
    expect(tikz.match(/\\filldraw/g)).toHaveLength(3);
  });

  it('handles small graphs and wrong arguments', () => {
    expect(elements(graphPlot(graph()), 'circle')).toHaveLength(0);
    expect(elements(graphPlot(graph(1)), 'circle')[0]).toMatchObject({ cx: '210', cy: '210' });
    expect(() => graphPlot('graph' as never)).toThrow(TypeError);
    expect(() => graphPlot(square, { width: 0 })).toThrow(RangeError);
    expect(() => graphPlot(square, { height: '9' as never })).toThrow(TypeError);
  });
});
