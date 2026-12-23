/**
 * Region objects built from a geometric model: affine images, products, parametric
 * images, and the conversion of piecewise-linear data into polygon, polyhedron and mesh
 * regions.
 *
 * @packageDocumentation
 */

import { createPolyhedronRegion } from '../meshes-polyhedra.js';
import {
  makeBallRegion,
  makePolygonRegion,
  makeSphereRegion,
} from '../triangles-spheres-predicates.js';
import { emptyRegion } from '../region-primitives.js';
import {
  invertRegionSquareMatrix,
  regionPolygonSignedArea,
  solveRegionLinearSystem,
  squareMatrixDet,
  vecDist,
  vecDot,
  type GeometricRegionSpec,
} from '../region-types.js';
import {
  affineMonomialMoment,
  ballMonomialMoment,
  maximizeOnBox,
  refineBoxMaximum,
  vecSub,
} from './cell-numerics.js';
import { cellSimplices, type ConvexCell } from './convex-cells.js';
import { buildMesh, type CellDimension } from './mesh-complex.js';
import {
  chainEdges,
  embeddedFromSimplices,
  orientSurface,
  plFromCells,
  pointsScale,
  solidFromBoundary,
  type PiecewiseLinear,
} from './piecewise-linear.js';
import {
  attachRegionModel,
  boundarySimplices,
  extremeCharts,
  genericModel,
  indexSimplices,
  integrateChart,
  modelBoundaryNearest,
  modelFarthest,
  modelMoment,
  modelNearest,
  modelScale,
  modelSignedDistance,
  modelSupport,
  plModel,
  roundModel,
  smoothModel,
  type RegionModel,
} from './region-model.js';
import { ellipsoidShape, type RegionChart, type SmoothShape } from './smooth-shapes.js';

/** Region computed from other regions (offsets, products, images, shells). */
export interface DerivedRegionObject extends GeometricRegionSpec {
  /** Discriminator. */
  readonly kind: 'derived';
  /** How the region was built, for example `'RegionProduct'`. */
  readonly construction: string;
  /** Signed distance to the boundary (negative inside; plain distance below full dimension). */
  signedDistance(point: readonly number[]): number;
  /** Nearest point of the region. */
  nearest(point: readonly number[]): number[];
}

/** Checks a query point against the embedding dimension. */
function checkDim(what: string, p: readonly number[], d: number): void {
  if (!Array.isArray(p)) throw new TypeError(`${what}: expected a numeric point array`);
  if (p.length !== d) throw new RangeError(`${what}: expected a ${d}-D point, got ${p.length}-D`);
}

/** Wraps a model as a region object. */
export function derivedRegion(
  construction: string,
  model: RegionModel,
  measure: () => number = () => modelMoment(model, new Array<number>(model.emb).fill(0))
): DerivedRegionObject {
  let known: number | undefined;
  const reg: DerivedRegionObject = {
    _type: 'Region',
    kind: 'derived',
    construction,
    embeddingDimension: model.emb,
    regionDimension: model.dim,
    bounded: model.bounded,
    convex: model.convex,
    constant: true,
    contains: (p) => {
      checkDim(`${construction}.contains`, p, model.emb);
      return p.every(Number.isFinite) && model.contains(p);
    },
    bounds: () => {
      if (model.dim === -Infinity) return [];
      const b = model.box();
      return b.min.map((lo, i): [number, number] => [lo, b.max[i]]);
    },
    measure: () => (known ??= model.dim === -Infinity ? 0 : model.bounded ? measure() : Infinity),
    signedDistance: (p) => {
      checkDim(`${construction}.signedDistance`, p, model.emb);
      return modelSignedDistance(model, p);
    },
    nearest: (p) => {
      checkDim(`${construction}.nearest`, p, model.emb);
      return modelNearest(model, p);
    },
  };
  attachRegionModel(reg, model);
  return reg;
}

/** Polygon, polyhedron or mesh region with the given exact piecewise-linear data. */
export function regionFromPl(pl: PiecewiseLinear): GeometricRegionSpec {
  if (pl.simplices.length === 0) return emptyRegion(pl.emb);
  if (pl.solid && pl.emb === 2) {
    const rings = chainEdges(pl.simplices);
    const outer = rings.filter((r) => regionPolygonSignedArea(r) > 0);
    if (outer.length === 1) {
      const reg = makePolygonRegion(
        outer[0],
        rings.filter((r) => regionPolygonSignedArea(r) < 0)
      );
      attachRegionModel(reg, plModel('polygon', pl));
      return reg;
    }
  }
  if (pl.solid && pl.emb === 3) {
    const { points, cells } = indexSimplices(pl.simplices);
    const o = orientSurface(points, cells);
    if (o.closed && o.orientable) {
      const reg = createPolyhedronRegion(points, o.triangles);
      attachRegionModel(reg, plModel('polyhedron', pl));
      return reg;
    }
  }
  const simp = pl.solid ? pl.tiles().flatMap(cellSimplices) : pl.simplices;
  const { points, cells } = indexSimplices(simp);
  const mesh = buildMesh(points, pl.dim as CellDimension, cells, pl.emb);
  attachRegionModel(mesh, plModel('mesh', pl));
  return mesh;
}

/** Jacobian rows `d x_i / d u_j` by eighth-order central differences inside the box. */
export function chartJacobian(
  map: (u: readonly number[]) => number[],
  domain: readonly (readonly [number, number])[],
  u: readonly number[]
): number[][] {
  const w = [4 / 5, -1 / 5, 4 / 105, -1 / 280];
  const cols = u.map((x, j) => {
    const [a, b] = domain[j];
    const room = Math.min(x - a, b - x);
    // Keep the stencil inside the box; at the border itself step a little beyond it.
    const h = Math.max(Math.min((b - a) * 0.01, room / 4.5), (b - a) * 1e-5);
    let col: number[] | null = null;
    for (let k = 1; k <= 4; k++) {
      const up = u.slice();
      const dn = u.slice();
      up[j] = x + k * h;
      dn[j] = x - k * h;
      const d = vecSub(map(up), map(dn)).map((v) => (v * w[k - 1]) / h);
      col = col === null ? d : col.map((v, i) => v + d[i]);
    }
    return col ?? [];
  });
  return cols[0].map((_, i) => cols.map((c) => c[i]));
}

/** `sqrt(det(J^T J))` of a Jacobian given by rows. */
export function gramDensity(jac: readonly (readonly number[])[]): number {
  const k = jac[0].length;
  const g = Array.from({ length: k }, (_, a) =>
    Array.from({ length: k }, (_u, b) => jac.reduce((s, r) => s + r[a] * r[b], 0))
  );
  return Math.sqrt(Math.max(0, squareMatrixDet(g)));
}

/** Newton steps on the gradient of the squared distance, which converge at any distance. */
function newtonFoot(c: RegionChart, start: readonly number[], p: readonly number[]): number[] {
  const grad = (u: readonly number[]): number[] => {
    const r = vecSub(c.map(u), p);
    const j = chartJacobian(c.map, c.domain, u);
    return u.map((_, i) => j.reduce((s, row, k) => s + row[i] * r[k], 0));
  };
  const width = c.domain.map(([a, b]) => b - a);
  let u = start.slice();
  let d = vecDist(c.map(u), p);
  for (let it = 0; it < 8; it++) {
    // Parameters on the border keep their value.
    const free = u.map((_, i) => i).filter((i) => u[i] > c.domain[i][0] && u[i] < c.domain[i][1]);
    if (free.length === 0) break;
    const g = grad(u);
    const hess = free.map((a) => {
      const h = 1e-4 * width[a];
      const [x, y] = [
        grad(u.map((v, i) => (i === a ? v + h : v))),
        grad(u.map((v, i) => (i === a ? v - h : v))),
      ];
      return free.map((b) => (x[b] - y[b]) / (2 * h));
    });
    const step = solveRegionLinearSystem(
      hess,
      free.map((a) => -g[a])
    );
    if (step === null || !step.every(Number.isFinite)) break;
    const next = u.slice();
    free.forEach((a, i) => {
      next[a] = Math.max(c.domain[a][0], Math.min(c.domain[a][1], u[a] + step[i]));
    });
    const e = vecDist(c.map(next), p);
    if (e > d * (1 + 1e-14)) break;
    u = next;
    d = e;
    if (step.every((x, i) => Math.abs(x) <= 1e-13 * width[free[i]])) break;
  }
  return u;
}

/** Nearest point among chart images: grid search, Gauss-Newton, then Newton. */
export function chartNearest(charts: readonly RegionChart[], p: readonly number[]): number[] {
  let best: number[] = [];
  let bestD = Infinity;
  for (const c of charts) {
    const f = (u: readonly number[]): number => -vecDist(c.map(u), p);
    const per = c.domain.length === 1 ? 65 : c.domain.length === 2 ? 17 : 9;
    const start = maximizeOnBox(f, c.domain, per, 3);
    let u = start.u;
    let val = -start.value;
    for (let it = 0; it < 30 && val > 0; it++) {
      const j = chartJacobian(c.map, c.domain, u);
      const r = vecSub(p, c.map(u));
      const free = u
        .map((x, i) => i)
        .filter((i) => {
          const g = j.reduce((s, row, k) => s + row[i] * r[k], 0);
          return !((u[i] <= c.domain[i][0] && g < 0) || (u[i] >= c.domain[i][1] && g > 0));
        });
      if (free.length === 0) break;
      const jtj = free.map((a) => free.map((b) => j.reduce((s, row) => s + row[a] * row[b], 0)));
      const scale = Math.max(...jtj.map((x, i) => x[i]));
      if (!(scale > 0)) break;
      const step = solveRegionLinearSystem(
        jtj.map((x) => x.map((v) => v / scale)),
        free.map((a) => j.reduce((s, row, k) => s + row[a] * r[k], 0) / scale)
      );
      if (step === null) break;
      const next = u.slice();
      free.forEach((a, i) => {
        next[a] = Math.max(c.domain[a][0], Math.min(c.domain[a][1], u[a] + step[i]));
      });
      const v = vecDist(c.map(next), p);
      if (!(v < val)) break;
      u = next;
      val = v;
    }
    if (val < bestD) {
      bestD = val;
      best = c.map(newtonFoot(c, u, p));
    }
  }
  return best;
}

/** Best point of the charts under `score`. */
function chartBest(
  charts: readonly RegionChart[],
  score: (x: readonly number[]) => number
): number[] {
  let best: number[] = [];
  let top = -Infinity;
  for (const c of charts) {
    const f = (u: readonly number[]): number => score(c.map(u));
    const per = c.domain.length === 1 ? 65 : c.domain.length === 2 ? 17 : 9;
    const r = maximizeOnBox(f, c.domain, per, 3);
    const s = refineBoxMaximum(
      f,
      c.domain,
      r.u,
      c.domain.map(([a, b]) => (b - a) * 1e-3)
    );
    if (s.value > top) {
      top = s.value;
      best = c.map(s.u);
    }
  }
  return best;
}

/** Shape data for a region known through charts of itself and of its boundary. */
export function chartShape(
  charts: RegionChart[],
  boundary: RegionChart[],
  contains: ((p: readonly number[]) => boolean) | null
): SmoothShape {
  const reach = boundary.length > 0 ? boundary : charts;
  return {
    nearest: (p) => (contains?.(p) === true ? p.slice() : chartNearest(reach, p)),
    ...(boundary.length > 0
      ? { boundaryNearest: (p: readonly number[]): number[] => chartNearest(boundary, p) }
      : {}),
    farthest: (p) => chartBest(reach, (x) => vecDist(x, p)),
    support: (d) => chartBest(reach, (x) => vecDot(x, d)),
    charts,
    boundaryCharts: boundary,
  };
}

/** Image `{ A y + b : y in region }` of a model under an invertible affine map. */
export function affineImage(
  m: RegionModel,
  a: readonly (readonly number[])[],
  b: readonly number[]
): RegionModel {
  const d = m.emb;
  const map = (y: readonly number[]): number[] => a.map((r, i) => vecDot(r, y) + b[i]);
  const inv = invertRegionSquareMatrix(a);
  if (inv === null) throw new RangeError('affine image: the matrix is singular');
  const back = (x: readonly number[]): number[] => {
    const q = vecSub(x, b);
    return inv.map((r) => vecDot(r, q));
  };
  const det = squareMatrixDet(a);
  if (m.dim === -Infinity) return m;
  const s = Math.abs(det) ** (1 / d);
  const similar = a.every((r, i) =>
    a.every((q, j) => Math.abs(vecDot(r, q) - (i === j ? s * s : 0)) <= 1e-13 * s * s)
  );
  if (m.pl !== null) return plModel('derived', mapPl(m.pl, map, det), m.convex);
  if (m.round !== null && similar)
    return roundModel(map(m.round.center), s * m.round.radius, m.round.surface);
  if (m.round !== null && !m.round.surface) {
    const r = m.round.radius;
    const shape = a.map((u) => a.map((v) => r * r * vecDot(u, v)));
    const c = map(m.round.center);
    const e = ellipsoidShape(c, shape);
    const cols = e.frame.map((v, i) => v.map((x) => x * e.axes[i]));
    return smoothModel(
      'ellipsoid',
      d,
      d,
      e,
      true,
      (x) => m.contains(back(x)),
      (k) => ballMonomialMoment(c, cols, k)
    );
  }
  const contains = (x: readonly number[]): boolean => m.contains(back(x));
  const moment = (k: readonly number[]): number =>
    s ** m.dim *
    affineMonomialMoment(
      b,
      b.map((_, j) => a.map((r) => r[j])),
      k,
      (e) => modelMoment(m, e)
    );
  if (m.flat !== null || !m.bounded) {
    if (!similar) throw new RangeError('affine image: an unbounded region needs a similarity');
    const flat = m.flat;
    if (flat === null) throw new RangeError('affine image: unsupported unbounded region');
    const bn = flat.boundaryNearest;
    return {
      ...m,
      contains,
      box: () => {
        const box = m.box();
        const lo = b.slice();
        const hi = b.slice();
        a.forEach((r, i) =>
          r.forEach((v, j) => {
            if (v === 0) return;
            lo[i] += v * (v > 0 ? box.min[j] : box.max[j]);
            hi[i] += v * (v > 0 ? box.max[j] : box.min[j]);
          })
        );
        return { min: lo, max: hi };
      },
      flat: {
        nearest: (x) => map(flat.nearest(back(x))),
        boundaryNearest: bn === null ? null : (x) => map(bn(back(x))),
        ...(flat.frame
          ? {
              frame: {
                origin: map(flat.frame.origin),
                basis: flat.frame.basis.map((v) => a.map((r) => vecDot(r, v) / s)),
                rays: flat.frame.rays.map((v) => a.map((r) => vecDot(r, v) / s)),
              },
            }
          : {}),
      },
    };
  }
  const sm = m.smooth;
  if (sm === null) {
    return genericModel('derived', d, m.dim, contains, () => {
      const box = m.box();
      const pts = Array.from({ length: 2 ** d }, (_, i) =>
        map(box.min.map((lo, k) => ((i >> k) & 1 ? box.max[k] : lo)))
      );
      return {
        min: b.map((_, k) => Math.min(...pts.map((p) => p[k]))),
        max: b.map((_, k) => Math.max(...pts.map((p) => p[k]))),
      };
    });
  }
  const moved = (c: RegionChart): RegionChart => {
    const f = (u: readonly number[]): number[] => map(c.map(u));
    return {
      domain: c.domain,
      map: f,
      density: similar
        ? (u) => s ** c.domain.length * c.density(u)
        : (u) => gramDensity(chartJacobian(f, c.domain, u)),
      ...(c.turns ? { turns: c.turns } : {}),
    };
  };
  const charts = sm.charts.map(moved);
  const boundary = sm.boundaryCharts.map(moved);
  if (!similar) {
    const shape = chartShape(charts, boundary, m.dim === d ? contains : null);
    const support = (dir: readonly number[]): number[] =>
      map(
        modelSupport(
          m,
          a.map((_, j) => a.reduce((t, r, i) => t + r[j] * dir[i], 0))
        )
      );
    return smoothModel(
      'derived',
      d,
      m.dim,
      { ...shape, support },
      m.convex,
      contains,
      m.dim === d ? (k) => (moment(k) * Math.abs(det)) / s ** m.dim : undefined
    );
  }
  const curv = sm.curvatures;
  return smoothModel(
    'derived',
    d,
    m.dim,
    {
      nearest: (x) => map(sm.nearest(back(x))),
      boundaryNearest: (x) => map(modelBoundaryNearest(m, back(x))),
      farthest: (x) => map(modelFarthest(m, back(x))),
      support: (dir) =>
        map(
          modelSupport(
            m,
            a.map((_, j) => a.reduce((t, r, i) => t + r[j] * dir[i], 0))
          )
        ),
      charts,
      boundaryCharts: boundary,
      ...(curv ? { curvatures: (x: readonly number[]) => curv(back(x)).map((v) => v / s) } : {}),
    },
    m.convex,
    contains,
    moment
  );
}

/** Applies a point map to piecewise-linear data, fixing the orientation for reflections. */
export function mapPl(
  pl: PiecewiseLinear,
  map: (p: readonly number[]) => number[],
  det: number
): PiecewiseLinear {
  const flip = det < 0 && pl.solid && pl.emb <= 3;
  const simplices = pl.simplices.map((s) => {
    const v = s.map(map);
    if (!flip) return v;
    return pl.emb === 2 ? [v[1], v[0]] : [v[0], v[2], v[1]];
  });
  const tiles = (): ConvexCell[] =>
    pl.tiles().map((c) => ({
      dim: c.dim,
      faces: c.faces.map((f) => (det < 0 ? f.map(map).reverse() : f.map(map))),
    }));
  if (pl.solid) {
    const r = solidFromBoundary(simplices, pl.emb <= 3 ? tiles : undefined);
    return r;
  }
  return { ...embeddedFromSimplices(simplices, pl.dim, pl.emb), tiles };
}

/** Cartesian product of two models. */
export function productModel(a: RegionModel, b: RegionModel): RegionModel {
  const emb = a.emb + b.emb;
  const dim = a.dim + b.dim;
  if (dim === -Infinity) return { ...a, emb, dim, pl: null, round: null, smooth: null, flat: null };
  const head = (p: readonly number[]): number[] => p.slice(0, a.emb);
  const tail = (p: readonly number[]): number[] => p.slice(a.emb);
  const both =
    (f: (m: RegionModel, p: readonly number[]) => number[]) =>
    (p: readonly number[]): number[] => [...f(a, head(p)), ...f(b, tail(p))];
  const contains = (p: readonly number[]): boolean => a.contains(head(p)) && b.contains(tail(p));
  const box = (): { min: number[]; max: number[] } => {
    const [x, y] = [a.box(), b.box()];
    return { min: [...x.min, ...y.min], max: [...x.max, ...y.max] };
  };
  const convex = a.convex && b.convex;
  if (a.pl !== null && b.pl !== null && emb <= 3) {
    const cells = a.pl
      .tiles()
      .flatMap((c) => (b.pl as PiecewiseLinear).tiles().map((d) => productCell(c, d)));
    return plModel('derived', plFromCells(cells, emb), convex);
  }
  const nearest = both(modelNearest);
  const boundaryNearest = (p: readonly number[]): number[] => {
    if (!contains(p)) return nearest(p);
    const u = modelBoundaryNearest(a, head(p));
    const v = modelBoundaryNearest(b, tail(p));
    const da = a.dim === a.emb ? vecDist(u, head(p)) : 0;
    const db = b.dim === b.emb ? vecDist(v, tail(p)) : 0;
    return da <= db ? [...u, ...tail(p)] : [...head(p), ...v];
  };
  if (!a.bounded || !b.bounded) {
    return {
      ...a,
      kind: 'derived',
      emb,
      dim,
      bounded: false,
      convex,
      contains,
      box,
      pl: null,
      round: null,
      smooth: null,
      flat: { nearest, boundaryNearest },
      sourceDistance: null,
    };
  }
  const pair = (c: RegionChart, d: RegionChart): RegionChart => {
    const k = c.domain.length;
    return {
      domain: [...c.domain, ...d.domain],
      map: (u) => [...c.map(u.slice(0, k)), ...d.map(u.slice(k))],
      density: (u) => c.density(u.slice(0, k)) * d.density(u.slice(k)),
      ...(c.turns && d.turns ? { turns: [...c.turns, ...d.turns] } : {}),
    };
  };
  const ca = modelCharts(a);
  const cb = modelCharts(b);
  const shape: SmoothShape = {
    nearest,
    boundaryNearest,
    farthest: both(modelFarthest),
    support: (d) => [...supportOrAny(a, head(d)), ...supportOrAny(b, tail(d))],
    charts: ca.inner.flatMap((c) => cb.inner.map((d) => pair(c, d))),
    boundaryCharts: [
      ...ca.border.flatMap((c) => cb.inner.map((d) => pair(c, d))),
      ...ca.inner.flatMap((c) => cb.border.map((d) => pair(c, d))),
    ],
  };
  return smoothModel(
    'derived',
    emb,
    dim,
    shape,
    convex,
    contains,
    (k) => modelMoment(a, k.slice(0, a.emb)) * modelMoment(b, k.slice(a.emb))
  );
}

function supportOrAny(m: RegionModel, d: readonly number[]): number[] {
  return modelSupport(m, d.every((x) => x === 0) ? d.map((_, i) => (i === 0 ? 1 : 0)) : d);
}

/** Charts of a model and of its boundary; simplices become collapsed-cube charts. */
export function modelCharts(m: RegionModel): { inner: RegionChart[]; border: RegionChart[] } {
  if (m.pl !== null) {
    const inner = m.pl.solid ? m.pl.tiles().flatMap(cellSimplices) : m.pl.simplices;
    return { inner: inner.map(simplexChart), border: boundarySimplices(m.pl).map(simplexChart) };
  }
  if (m.smooth !== null && m.smooth.charts.length > 0) {
    return { inner: m.smooth.charts, border: m.smooth.boundaryCharts };
  }
  const pl = m.approx();
  return {
    inner: pl.tiles().flatMap(cellSimplices).map(simplexChart),
    border: pl.simplices.map(simplexChart),
  };
}

/** Duffy chart of a simplex over the unit cube. */
export function simplexChart(s: readonly number[][]): RegionChart {
  const k = s.length - 1;
  const content = gramDensity(
    s[0].map((_, i) => s.slice(1).map((v) => v[i] - s[0][i])).map((r) => (r.length ? r : [1]))
  );
  return {
    domain: Array.from({ length: k }, (): [number, number] => [0, 1]),
    map: (u) => {
      let rest = 1;
      const q = new Array<number>(s[0].length).fill(0);
      for (let i = 0; i <= k; i++) {
        const w = i < k ? rest * (1 - u[i]) : rest;
        for (let c = 0; c < q.length; c++) q[c] += w * s[i][c];
        if (i < k) rest *= u[i];
      }
      return q;
    },
    density: (u) => {
      let w = k === 0 ? 1 : content;
      for (let i = 0; i < k; i++) w *= u[i] ** (k - 1 - i);
      return w;
    },
    turns: new Array<number>(k).fill(0),
  };
}

function productCell(a: ConvexCell, b: ConvexCell): ConvexCell {
  const join = (p: readonly number[], q: readonly number[]): number[] => [...p, ...q];
  const dim = (a.dim + b.dim) as ConvexCell['dim'];
  if (a.dim === 0) {
    const p = a.faces[0][0];
    return { dim, faces: b.faces.map((f) => f.map((q) => join(p, q))) };
  }
  if (b.dim === 0) {
    const q = b.faces[0][0];
    return { dim, faces: a.faces.map((f) => f.map((p) => join(p, q))) };
  }
  if (a.dim === 1 && b.dim === 1) {
    const [p0, p1] = a.faces[0];
    const [q0, q1] = b.faces[0];
    return { dim, faces: [[join(p0, q0), join(p1, q0), join(p1, q1), join(p0, q1)]] };
  }
  const flat = a.dim === 2 ? a.faces[0] : b.faces[0];
  const line = a.dim === 2 ? b.faces[0] : a.faces[0];
  const at = (p: readonly number[], q: readonly number[]): number[] =>
    a.dim === 2 ? join(p, q) : join(q, p);
  const n = flat.length;
  const faces = [
    flat.map((p) => at(p, line[0])).reverse(),
    flat.map((p) => at(p, line[1])),
    ...flat.map((p, i) => {
      const r = flat[(i + 1) % n];
      return [at(p, line[0]), at(r, line[0]), at(r, line[1]), at(p, line[1])];
    }),
  ];
  const cell: ConvexCell = { dim: 3, faces };
  return signedCell(cell) < 0 ? { dim: 3, faces: faces.map((f) => f.slice().reverse()) } : cell;
}

function signedCell(c: ConvexCell): number {
  const o = c.faces[0][0];
  let v = 0;
  for (const f of c.faces) {
    for (let i = 1; i + 1 < f.length; i++) {
      const [x, y, z] = [f[0], f[i], f[i + 1]].map((p) => vecSub(p, o));
      v +=
        x[0] * (y[1] * z[2] - y[2] * z[1]) -
        x[1] * (y[0] * z[2] - y[2] * z[0]) +
        x[2] * (y[0] * z[1] - y[1] * z[0]);
    }
  }
  return v;
}

/** Boundary measure of a bounded region (perimeter or surface area). */
export function boundaryContent(m: RegionModel): number {
  if (m.pl === null && m.smooth !== null && m.dim === m.emb) {
    // Panels in the first parameter resolve strongly eccentric arcs.
    return m.smooth.boundaryCharts.reduce((s, c) => {
      const [[a, b], ...rest] = c.domain;
      const h = (b - a) / 8;
      const panels = Array.from({ length: 8 }, (_, q): [number, number] => [
        a + q * h,
        a + (q + 1) * h,
      ]);
      return (
        s +
        panels.reduce((t, q) => t + integrateChart({ ...c, domain: [q, ...rest] }, () => 1, 40), 0)
      );
    }, 0);
  }
  const pl = m.pl ?? m.approx();
  return boundarySimplices(pl).reduce(
    (s, f) =>
      s +
      modelMoment(
        plModel('mesh', embeddedFromSimplices([f], f.length - 1, m.emb)),
        new Array<number>(m.emb).fill(0)
      ),
    0
  );
}

/** Ball or sphere region object for a round model. */
export function roundRegion(
  center: number[],
  radius: number,
  surface: boolean
): GeometricRegionSpec {
  return surface ? makeSphereRegion(center, radius) : makeBallRegion(center, radius);
}

/** Region object of a model: the simplest kind that represents it exactly. */
export function regionFromModel(construction: string, m: RegionModel): GeometricRegionSpec {
  if (m.dim === -Infinity) return emptyRegion(m.emb);
  if (m.pl !== null && m.emb <= 3) return regionFromPl(m.pl);
  if (m.round !== null) return roundRegion(m.round.center, m.round.radius, m.round.surface);
  return derivedRegion(construction, m);
}

/** Charts used for extrema, with a fallback on the piecewise-linear mesh. */
export function borderCharts(m: RegionModel): RegionChart[] {
  const c = extremeCharts(m);
  return c.length > 0 ? c : modelCharts(m).border;
}

/** Length unit of several models together. */
export function jointScale(models: readonly RegionModel[]): number {
  return Math.max(
    ...models.map((m) => (m.bounded && m.dim >= 0 ? modelScale(m) : 0)),
    pointsScale([])
  );
}
