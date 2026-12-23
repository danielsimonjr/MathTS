/**
 * Removal of the superfluous vertices that boolean operations leave in planar faces.
 *
 * @packageDocumentation
 */

import { polygonSignedArea } from './csg.js';
import { closedSurfaceVolume } from './geometry-base.js';
import type { WeldedSolid } from './solid-boolean.js';
import { triangulatePolygonWithHoles } from './solid-tessellation.js';

type Triangle = [number, number, number];

const edgeKey = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);

function unitNormal(vertices: readonly number[][], [a, b, c]: Triangle): number[] {
  const u = vertices[b].map((x, i) => x - vertices[a][i]);
  const v = vertices[c].map((x, i) => x - vertices[a][i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n);
  return n.map((x) => x / length);
}

/** Group index of each triangle; a group is a connected set of triangles in one plane. */
function planarGroups(
  { vertices, triangles }: WeldedSolid,
  neighbours: ReadonlyMap<string, readonly number[]>
): { group: number[]; normals: number[][] } {
  const normals = triangles.map((t) => unitNormal(vertices, t));
  const group = new Array<number>(triangles.length).fill(-1);
  let count = 0;
  for (let seed = 0; seed < triangles.length; seed++) {
    if (group[seed] >= 0) continue;
    const queue = [seed];
    group[seed] = count;
    for (const t of queue) {
      triangles[t].forEach((a, i) => {
        for (const next of neighbours.get(edgeKey(a, triangles[t][(i + 1) % 3])) ?? []) {
          const apart = Math.hypot(...normals[next].map((x, d) => x - normals[seed][d]));
          if (group[next] >= 0 || apart > 1e-7) continue;
          group[next] = count;
          queue.push(next);
        }
      });
    }
    count++;
  }
  return { group, normals };
}

/** Closed loops of directed edges, or `null` when a vertex occurs twice. */
function closedLoops(edges: ReadonlyArray<readonly [number, number]>): number[][] | null {
  const next = new Map(edges);
  if (next.size !== edges.length) return null;
  const loops: number[][] = [];
  while (next.size > 0) {
    const [start] = next.keys();
    const loop: number[] = [];
    let at: number | undefined = start;
    while (at !== undefined && next.has(at)) {
      loop.push(at);
      const following: number | undefined = next.get(at);
      next.delete(at);
      at = following;
    }
    if (at !== start) return null;
    loops.push(loop);
  }
  return loops;
}

/**
 * The same solid with only the vertices that are corners. A solid whose faces touch
 * themselves in a vertex comes back unchanged.
 */
export function simplifySolid(solid: WeldedSolid): WeldedSolid {
  const { vertices, triangles } = solid;
  const neighbours = new Map<string, number[]>();
  triangles.forEach((t, k) =>
    t.forEach((a, i) => {
      const key = edgeKey(a, t[(i + 1) % 3]);
      neighbours.set(key, [...(neighbours.get(key) ?? []), k]);
    })
  );
  const { group, normals } = planarGroups(solid, neighbours);
  const borders: Array<Array<[number, number]>> = [];
  const around = new Map<number, Set<number>>();
  const link = (a: number, b: number): void => {
    const set = around.get(a) ?? new Set<number>();
    around.set(a, set.add(b));
  };
  triangles.forEach((t, k) =>
    t.forEach((a, i) => {
      const b = t[(i + 1) % 3];
      const own = neighbours.get(edgeKey(a, b)) ?? [];
      if (own.length === 2 && group[own[0]] === group[own[1]]) return;
      (borders[group[k]] ??= []).push([a, b]);
      link(a, b);
      link(b, a);
    })
  );
  const isCorner = (v: number): boolean => {
    const ends = [...(around.get(v) ?? [])];
    if (ends.length !== 2) return true;
    const [p, q] = ends.map((e) => vertices[e].map((x, d) => x - vertices[v][d]));
    const cosine = p.reduce((s, x, d) => s + x * q[d], 0) / Math.hypot(...p) / Math.hypot(...q);
    return cosine > -1 + 1e-13;
  };
  const result: Triangle[] = [];
  for (let g = 0; g < borders.length; g++) {
    const loops = closedLoops(borders[g] ?? [])?.map((loop) => loop.filter(isCorner));
    if (!loops || loops.some((loop) => loop.length < 3)) return solid;
    const normal = normals[group.indexOf(g)];
    const drop = normal.reduce(
      (best, x, i) => (Math.abs(x) > Math.abs(normal[best]) ? i : best),
      0
    );
    const axes = [(drop + 1) % 3, (drop + 2) % 3];
    if (normal[drop] < 0) axes.reverse();
    const flat = (v: number): [number, number] => [vertices[v][axes[0]], vertices[v][axes[1]]];
    const byPoint = new Map(loops.flat().map((v) => [flat(v).join(','), v]));
    const polygons = loops.map((loop) => loop.map(flat));
    const outer = polygons.filter((p) => polygonSignedArea(p) > 0);
    if (outer.length !== 1) return solid;
    const holes = polygons.filter((p) => p !== outer[0]);
    for (const corners of triangulatePolygonWithHoles(outer[0], holes)) {
      const [a, b, c] = corners.map((p) => byPoint.get(p.join(',')));
      if (a === undefined || b === undefined || c === undefined) return solid;
      result.push([a, b, c]);
    }
  }
  const volume = closedSurfaceVolume(vertices, triangles);
  if (Math.abs(closedSurfaceVolume(vertices, result) - volume) > 1e-9 * volume) return solid;
  const used = [...new Set(result.flat())].sort((a, b) => a - b);
  const index = new Map(used.map((v, i) => [v, i]));
  return {
    vertices: used.map((v) => vertices[v]),
    triangles: result.map(([a, b, c]) => [index.get(a) ?? 0, index.get(b) ?? 0, index.get(c) ?? 0]),
  };
}
