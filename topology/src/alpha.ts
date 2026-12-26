import { delaunay } from '@danielsimonjr/mathts-geometry';
import type { FilteredFace } from './persistence.js';

interface AlphaEdge {
  face: number[];
  radius: number;
  incidents: number;
}

/**
 * Planar unweighted alpha filtration, with squared radii as in GUDHI.
 * Use distinct finite points and up to 256 vertices. Non-Gabriel edges
 * inherit the minimum squared circumradius among incident triangles.
 */
export function alphaFiltration(points: readonly (readonly number[])[]): FilteredFace[] {
  if (
    points.length > 256 ||
    points.some((p) => p.length !== 2 || !Array.from(p).every(Number.isFinite)) ||
    new Set(points.map((p) => p.join())).size !== points.length
  )
    throw new RangeError('Expected up to 256 distinct finite planar points');
  const result: FilteredFace[] = points.map((_, i) => ({ face: [i], value: 0 }));
  if (points.length < 2) return result;
  const shifted = points.map(([x, y]) => [x - points[0][0], y - points[0][1]]);
  const scale = Math.max(...shifted.flat().map(Math.abs));
  if (!Number.isFinite(scale) || !Number.isFinite(scale * scale) || scale * scale === 0)
    throw new RangeError('Unrepresentable squared distance scale');
  const p = shifted.map((row) => row.map((x) => x / scale));
  const turn = (i: number, j: number, [x, y]: number[]) =>
    (p[j][0] - p[i][0]) * (y - p[i][1]) - (p[j][1] - p[i][1]) * (x - p[i][0]);
  const entries = new Map<string, AlphaEdge>();
  function edge(i: number, j: number, radius: number): void {
    const face = [i, j].sort((a, b) => a - b);
    const key = face.join();
    const prior = entries.get(key);
    entries.set(key, {
      face,
      radius: Math.min(radius, prior?.radius ?? Infinity),
      incidents: (prior?.incidents ?? 0) + 1,
    });
  }
  const collinear = p.every((v) => turn(0, 1, v) === 0);
  if (collinear) {
    const ids = p.map((_, i) => i).sort((i, j) => p[i][0] - p[j][0] || p[i][1] - p[j][1]);
    for (let k = 1; k < ids.length; k++) edge(ids[k - 1], ids[k], Infinity);
  } else {
    const { simplices } = delaunay(p);
    if (new Set(simplices.flat()).size !== p.length)
      throw new RangeError('Incomplete Delaunay triangulation');
    for (const triangle of simplices) {
      const face = triangle.slice().sort((a, b) => a - b);
      const [i, j, k] = face;
      const x = p[j][0] - p[i][0],
        y = p[j][1] - p[i][1],
        u = p[k][0] - p[i][0],
        v = p[k][1] - p[i][1];
      const delta = 2 * turn(i, j, p[k]);
      const a = x * x + y * y,
        b = u * u + v * v;
      const radius = ((a * v - b * y) / delta) ** 2 + ((b * x - a * u) / delta) ** 2;
      result.push({ face, value: radius * scale * scale });
      edge(i, j, radius);
      edge(i, k, radius);
      edge(j, k, radius);
    }
  }
  for (const { face, radius, incidents } of entries.values()) {
    const [i, j] = face;
    // Detect finite super-triangle artifacts in nearly collinear data.
    if (!collinear && incidents === 1) {
      const sides = p.map((v) => turn(i, j, v));
      if (Math.min(...sides) < -1e-13 && Math.max(...sides) > 1e-13)
        throw new RangeError('Incomplete Delaunay hull');
    }
    const [a, b] = p[i],
      [c, d] = p[j];
    const empty = p.every(([x, y]) => (x - a) * (x - c) + (y - b) * (y - d) >= 0);
    const value = empty ? Math.min(radius, ((a - c) ** 2 + (b - d) ** 2) / 4) : radius;
    result.push({ face, value: value * scale * scale });
  }
  if (result.some((x) => x.face.length > 1 && (!Number.isFinite(x.value) || x.value <= 0)))
    throw new RangeError('Unrepresentable alpha value');
  return result.sort((a, b) => a.value - b.value || a.face.length - b.face.length);
}
