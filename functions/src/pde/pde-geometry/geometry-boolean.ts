/**
 * Boolean operations on geometries: {@link geometryUnion},
 * {@link geometrySubtract}, {@link geometryIntersect} (MATLAB `union`,
 * `subtract`, `intersect`; those names have other meanings in this package) and
 * {@link mergeCells}.
 *
 * 2-D operations are exact, curved edges included. 3-D operations work on
 * triangulated surfaces: planar solids are exact, and circles and spheres are
 * replaced by inscribed polygons and polyhedra with `Segments` segments per turn.
 *
 * @packageDocumentation
 */

import { assertObject, assertPositiveInt, normalizeRegionIDs } from '../pde-core/validation.js';
import {
  AnalyticGeometry,
  DiscreteGeometry,
  buildAnalyticGeometryFromDL,
  type PDECellPrimitive,
  type PDEGeometry,
  type PDEGeometryData,
} from './geometry-base.js';
import { buildDiscrete3DFromSurface } from './geometry-constructors.js';
import { addGeometryCell, assertGeometry, deleteCell, extrude } from './geometry-ops.js';
import {
  combinePlanarRegions,
  planarCurvesOf,
  planarCurvesOfPolygon,
  type PlanarBoundaryCurve,
} from './planar-boolean.js';
import { combineSolids, separateSolids, type SolidOperation } from './solid-boolean.js';
import { simplifySolid } from './solid-simplify.js';
import {
  DEFAULT_CIRCLE_SEGMENTS,
  cellSurface,
  circleLoop,
  type PlanarLoop,
  type SurfaceTriangle,
} from './solid-tessellation.js';

/** Options of the geometry boolean operations. */
export interface PDEBooleanOptions {
  /**
   * Keep the borders of the operands inside a union as faces (2-D) or cells (3-D)
   * of their own (default `false`).
   */
  KeepBoundaries?: boolean;
  /** Segments of a full circle in 3-D operations, 8 to 256 (default `64`). */
  Segments?: number;
}

/** Validated operands and options. */
interface BooleanInput {
  g1: PDEGeometry;
  g2: PDEGeometry;
  keep: boolean;
  segments: number;
}

function booleanInput(
  fn: string,
  gm1: PDEGeometry,
  gm2: PDEGeometry,
  options: PDEBooleanOptions
): BooleanInput {
  const g1 = assertGeometry(fn, gm1);
  const g2 = assertGeometry(fn, gm2);
  if (g1.Dimension !== g2.Dimension) {
    throw new RangeError(`${fn}: dimension mismatch (${g1.Dimension}-D vs ${g2.Dimension}-D)`);
  }
  assertObject(fn, 'options', options);
  const { KeepBoundaries: keep = false } = options;
  if (typeof keep !== 'boolean') throw new TypeError(`${fn}: KeepBoundaries must be a boolean`);
  const segments = assertPositiveInt(
    fn,
    'Segments',
    options.Segments ?? DEFAULT_CIRCLE_SEGMENTS,
    8
  );
  if (segments > 256) throw new RangeError(`${fn}: Segments must not exceed 256`);
  return { g1, g2, keep, segments };
}

const emptyGeometry = (dimension: 2 | 3): DiscreteGeometry =>
  new DiscreteGeometry({ dimension, vertices: [], edges: [], faces: [], cells: [] });

/** Class of a point from its face label in each operand; `null` is outside the result. */
type PlanarClass = (first: number, second: number) => string | null;

function planarBoolean(g1: PDEGeometry, g2: PDEGeometry, classify: PlanarClass): PDEGeometry {
  const { dl } = combinePlanarRegions([planarCurvesOf(g1), planarCurvesOf(g2)], ([a, b]) =>
    classify(a, b)
  );
  return dl.length === 0 ? emptyGeometry(2) : buildAnalyticGeometryFromDL(dl);
}

/** Put several one-cell geometries into one geometry. */
function stackGeometries(parts: readonly PDEGeometry[]): PDEGeometry {
  const [first, ...rest] = parts;
  if (!first) return emptyGeometry(3);
  return rest.reduce<PDEGeometry>((all, part) => addGeometryCell(all, part), first);
}

/** One geometry with a cell for each connected part of the given surfaces. */
function geometryOfSurfaces(surfaces: ReadonlyArray<readonly SurfaceTriangle[]>): PDEGeometry {
  return stackGeometries(
    surfaces.flatMap((surface) =>
      separateSolids(surface)
        .map(simplifySolid)
        .map((s) => buildDiscrete3DFromSurface(s.vertices, s.triangles))
    )
  );
}

/** Surfaces of the solid cells, with the void cells cut out. */
function solidCellSurfaces(gm: PDEGeometry, segments: number): SurfaceTriangle[][] {
  const voids = gm.Cells.filter((c) => c.isVoid).map((c) => cellSurface(gm, c, segments));
  return gm.Cells.filter((c) => !c.isVoid).map((c) =>
    voids.reduce((rest, v) => combineSolids(rest, v, 'subtract'), cellSurface(gm, c, segments))
  );
}

const unite = (parts: ReadonlyArray<SurfaceTriangle[]>): SurfaceTriangle[] =>
  parts.reduce<SurfaceTriangle[]>((all, part) => combineSolids(all, part, 'union'), []);

/** A cell as a right prism along the z-axis. */
interface PrismCell {
  polygon: PlanarLoop;
  holes?: PlanarLoop[];
  z: [number, number];
}

function prismOf(prim: PDECellPrimitive | undefined, segments: number): PrismCell | null {
  switch (prim?.kind) {
    case 'cuboid': {
      const [x0, x1] = prim.x;
      const [y0, y1] = prim.y;
      const polygon: PlanarLoop = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ];
      return { polygon, z: prim.z };
    }
    case 'cylinder':
      return {
        polygon: circleLoop(prim.center, prim.radius, segments),
        holes: prim.innerRadius ? [circleLoop(prim.center, prim.innerRadius, segments)] : undefined,
        z: prim.z,
      };
    case 'extrusion':
      return { polygon: prim.polygon, holes: prim.holes, z: prim.z };
    default:
      return null;
  }
}

/**
 * Combine two one-cell prisms in the plane when the result is a prism again. The
 * result then keeps its extrusion form, which has a boundary-conforming mesh.
 */
function prismBoolean(
  { g1, g2, segments }: BooleanInput,
  operation: SolidOperation
): PDEGeometry | null {
  if (g1.Cells.length !== 1 || g2.Cells.length !== 1) return null;
  const a = prismOf(g1.Cells[0].primitive, segments);
  const b = prismOf(g2.Cells[0].primitive, segments);
  if (!a || !b) return null;
  let z = a.z;
  if (operation === 'union' && (a.z[0] !== b.z[0] || a.z[1] !== b.z[1])) return null;
  if (operation === 'subtract' && (b.z[0] > a.z[0] || b.z[1] < a.z[1])) return null;
  if (operation === 'intersect') {
    z = [Math.max(a.z[0], b.z[0]), Math.min(a.z[1], b.z[1])];
    if (z[0] >= z[1]) return emptyGeometry(3);
  }
  const regions: PlanarBoundaryCurve[][] = [a, b].map((p) =>
    planarCurvesOfPolygon(p.polygon, p.holes, 1)
  );
  const inside = ([first, second]: readonly number[]): boolean =>
    operation === 'union'
      ? first + second > 0
      : operation === 'subtract'
        ? first > 0 && second === 0
        : first > 0 && second > 0;
  const { dl } = combinePlanarRegions(regions, (labels) => (inside(labels) ? 'in' : null));
  return dl.length === 0 ? emptyGeometry(3) : extrude(buildAnalyticGeometryFromDL(dl), z);
}

/**
 * Union of two geometries (MATLAB `union(gm1, gm2)`).
 *
 * Without `KeepBoundaries` every connected part of the result is one face or cell.
 *
 * @throws RangeError When the dimensions differ
 */
export function geometryUnion(
  gm1: PDEGeometry,
  gm2: PDEGeometry,
  options: PDEBooleanOptions = {}
): PDEGeometry {
  const input = booleanInput('geometryUnion', gm1, gm2, options);
  const { g1, g2, keep, segments } = input;
  if (g1.Dimension === 2) {
    return planarBoolean(g1, g2, (a, b) => {
      if (a === 0 && b === 0) return null;
      return keep ? `${a},${b}` : 'in';
    });
  }
  if (!keep) {
    const prism = prismBoolean(input, 'union');
    if (prism) return prism;
  }
  const first = solidCellSurfaces(g1, segments);
  const second = solidCellSurfaces(g2, segments);
  if (!keep) return geometryOfSurfaces([unite([...first, ...second])]);
  const all1 = unite(first);
  const all2 = unite(second);
  return geometryOfSurfaces([
    ...first.map((s) => combineSolids(s, all2, 'subtract')),
    ...first.flatMap((s) => second.map((t) => combineSolids(s, t, 'intersect'))),
    ...second.map((t) => combineSolids(t, all1, 'subtract')),
  ]);
}

/**
 * Difference of two geometries (MATLAB `subtract(gm1, gm2)`): the part of `gm1`
 * outside `gm2`. Faces and cells of `gm1` stay separate.
 *
 * @throws RangeError When the dimensions differ
 */
export function geometrySubtract(
  gm1: PDEGeometry,
  gm2: PDEGeometry,
  options: Pick<PDEBooleanOptions, 'Segments'> = {}
): PDEGeometry {
  const input = booleanInput('geometrySubtract', gm1, gm2, options);
  const { g1, g2, segments } = input;
  if (g1.Dimension === 2) {
    return planarBoolean(g1, g2, (a, b) => (a > 0 && b === 0 ? String(a) : null));
  }
  const prism = prismBoolean(input, 'subtract');
  if (prism) return prism;
  const tool = unite(solidCellSurfaces(g2, segments));
  return geometryOfSurfaces(
    solidCellSurfaces(g1, segments).map((s) => combineSolids(s, tool, 'subtract'))
  );
}

/**
 * Intersection of two geometries (MATLAB `intersect(gm1, gm2)`). Faces and cells
 * of `gm1` stay separate.
 *
 * @throws RangeError When the dimensions differ
 */
export function geometryIntersect(
  gm1: PDEGeometry,
  gm2: PDEGeometry,
  options: Pick<PDEBooleanOptions, 'Segments'> = {}
): DiscreteGeometry {
  const input = booleanInput('geometryIntersect', gm1, gm2, options);
  const { g1, g2, segments } = input;
  let result: PDEGeometry | null;
  if (g1.Dimension === 2) {
    result = planarBoolean(g1, g2, (a, b) => (a > 0 && b > 0 ? String(a) : null));
  } else {
    result = prismBoolean(input, 'intersect');
    if (!result) {
      const other = unite(solidCellSurfaces(g2, segments));
      result = geometryOfSurfaces(
        solidCellSurfaces(g1, segments).map((s) => combineSolids(s, other, 'intersect'))
      );
    }
  }
  return new DiscreteGeometry(result.toData());
}

/** Merge faces of a 2-D geometry; the borders between them vanish. */
function mergePlanarFaces(g: PDEGeometry, ids: readonly number[]): PDEGeometry {
  const chosen = new Set(ids);
  const target = Math.min(...ids);
  const { dl, classes } = combinePlanarRegions([planarCurvesOf(g)], ([label]) => {
    if (label === 0) return null;
    return String(chosen.has(label) ? target : label);
  });
  if (classes.filter((c) => c === String(target)).length !== 1) {
    throw new RangeError('mergeCells: the faces must be connected through shared edges');
  }
  return buildAnalyticGeometryFromDL(dl);
}

/** Exact primitive of merged cells: prisms over one base that follow each other along z. */
function mergedPrism(prims: ReadonlyArray<PDECellPrimitive | undefined>): PDECellPrimitive | null {
  const prisms = prims.filter(
    (p): p is Extract<PDECellPrimitive, { z: [number, number] }> => p !== undefined && 'z' in p
  );
  if (prisms.length !== prims.length) return null;
  const baseOf = (p: PDECellPrimitive): string => JSON.stringify({ ...p, z: null });
  if (new Set(prisms.map(baseOf)).size !== 1) return null;
  const ordered = prisms.slice().sort((p, q) => p.z[0] - q.z[0]);
  for (let i = 1; i < ordered.length; i++) {
    const tolerance = 1e-9 * Math.max(1, Math.abs(ordered[i].z[0]));
    if (Math.abs(ordered[i].z[0] - ordered[i - 1].z[1]) > tolerance) return null;
  }
  return { ...ordered[0], z: [ordered[0].z[0], ordered[ordered.length - 1].z[1]] };
}

/**
 * Merge neighbouring cells of a 3-D geometry, or neighbouring faces of a 2-D
 * geometry, into one (MATLAB `mergeCells(gm, cellIDs)`).
 *
 * The merged cell comes last in 3-D, and the cells are renumbered from 1. Stacked
 * prisms over one base stay prisms; other cells become a polyhedron.
 *
 * @param cellIDs - Two or more cell IDs; all cells by default
 * @throws RangeError When an ID does not exist or the cells do not share a face
 */
export function mergeCells(gm: PDEGeometry, cellIDs?: readonly number[]): PDEGeometry {
  const fn = 'mergeCells';
  const g = assertGeometry(fn, gm);
  const existing = g.Dimension === 2 ? g.Faces.map((f) => f.id) : g.Cells.map((c) => c.id);
  const ids = cellIDs === undefined ? existing : normalizeRegionIDs(fn, cellIDs);
  for (const id of ids) {
    if (!existing.includes(id)) throw new RangeError(`${fn}: cell ID ${id} does not exist`);
  }
  if (ids.length < 2) throw new RangeError(`${fn}: at least two cells are necessary`);
  if (g.Dimension === 2) return mergePlanarFaces(g, ids);

  const cells = g.Cells.filter((c) => ids.includes(c.id));
  if (cells.some((c) => c.isVoid)) throw new RangeError(`${fn}: a void cell cannot be merged`);
  const solids = separateSolids(unite(cells.map((c) => cellSurface(g, c)))).map(simplifySolid);
  if (solids.length !== 1) {
    throw new RangeError(`${fn}: the cells must be connected through shared faces`);
  }
  let merged: PDEGeometry = buildDiscrete3DFromSurface(solids[0].vertices, solids[0].triangles);
  const primitive = mergedPrism(cells.map((c) => c.primitive));
  if (primitive) {
    const data = merged.toData();
    data.cells[0] = { ...data.cells[0], primitive };
    merged = new DiscreteGeometry(data);
  }
  const stacked =
    ids.length === g.Cells.length ? merged : addGeometryCell(deleteCell(g, [...ids]), merged);
  return renumberCells(g, stacked);
}

/** Number the cells from 1, drop unused vertices, and keep the class of the original geometry. */
function renumberCells(original: PDEGeometry, gm: PDEGeometry): PDEGeometry {
  const data: PDEGeometryData = gm.toData();
  const used = new Set([
    ...data.edges.flatMap((e) => [e.startVertex - 1, e.endVertex - 1]),
    ...data.faces.flatMap((f) => (f.triangles ?? []).flat()),
  ]);
  const kept = data.vertices.map((_, i) => i).filter((i) => used.has(i));
  const newVertex = new Map(kept.map((v, i) => [v, i]));
  const vertex = (v: number): number => newVertex.get(v) ?? 0;
  const mapTriangles = (list: Array<[number, number, number]>): Array<[number, number, number]> =>
    list.map(([a, b, c]) => [vertex(a), vertex(b), vertex(c)]);
  data.vertices = kept.map((v) => data.vertices[v]);
  data.edges = data.edges.map((e) => ({
    ...e,
    startVertex: vertex(e.startVertex - 1) + 1,
    endVertex: vertex(e.endVertex - 1) + 1,
  }));
  const newID = new Map(data.cells.map((c, i) => [c.id, i + 1]));
  data.cells = data.cells.map((c, i) => ({
    ...c,
    id: i + 1,
    primitive:
      c.primitive?.kind === 'polyhedron'
        ? { ...c.primitive, triangles: mapTriangles(c.primitive.triangles) }
        : c.primitive,
  }));
  data.faces = data.faces.map((f) => ({
    ...f,
    cells: f.cells.map((c) => newID.get(c) ?? c),
    triangles: f.triangles && mapTriangles(f.triangles),
  }));
  return original instanceof AnalyticGeometry
    ? new AnalyticGeometry(data)
    : new DiscreteGeometry(data);
}
