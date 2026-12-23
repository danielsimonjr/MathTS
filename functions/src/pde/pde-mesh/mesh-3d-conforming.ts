/**
 * Tetrahedral meshes whose element faces follow the interfaces between cells:
 *
 * - upright prisms, cuboids and cylinders in any arrangement: a 2-D mesh of all
 *   cross-sections together, extruded between all heights that occur
 * - concentric spheres and shells: a cube grid mapped onto the ball
 * - solids of revolution: a mesh of the profile, turned about the axis
 *
 * An affine image of these is meshed in the original frame.
 *
 * @packageDocumentation
 */

import {
  applyAffine,
  buildAnalyticGeometryFromDL,
  type PDEAffineMap,
  type PDECellPrimitive,
  type PDEGeometry,
} from '../pde-geometry/geometry-base.js';
import {
  combinePlanarRegions,
  planarCurvesOfPolygon,
  type PlanarBoundaryCurve,
} from '../pde-geometry/planar-boolean.js';
import { FEMesh } from './fe-mesh.js';
import { generateMesh2D } from './mesh-2d.js';
import { classifyBoundaryFaces3D, mapVerticesAndEdges3D, orientTet } from './mesh-3d-topology.js';

type Tet = [number, number, number, number];
type Shape<K extends PDECellPrimitive['kind']> = Extract<PDECellPrimitive, { kind: K }>;

/** Nodes (3 rows) and elements with 1-based node IDs and the index of the cell of each. */
interface RawMesh {
  nodes: number[][];
  tets: Tet[];
  cells: number[];
}

/** Cell with its index in the geometry. */
interface MeshCell<P extends PDECellPrimitive = PDECellPrimitive> {
  prim: P;
  isVoid: boolean;
}

function allOfKind<K extends PDECellPrimitive['kind']>(
  cells: readonly MeshCell[],
  ...kinds: K[]
): Array<MeshCell<Shape<K>>> | null {
  const wanted: readonly string[] = kinds;
  const matches = cells.filter((c): c is MeshCell<Shape<K>> => wanted.includes(c.prim.kind));
  return matches.length === cells.length ? matches : null;
}

/** Three tetrahedra of a prism; sides are cut by the order of the 2-D nodes, so neighbours agree. */
function splitPrism(triangle: readonly number[], bottom: number[], top: number[]): Tet[] {
  const [i, j, k] = [0, 1, 2].sort((a, b) => triangle[a] - triangle[b]);
  return [
    [bottom[i], bottom[j], bottom[k], top[k]],
    [bottom[i], bottom[j], top[j], top[k]],
    [bottom[i], top[i], top[j], top[k]],
  ];
}

const isDegenerate = (tet: Tet): boolean => new Set(tet).size < 4;

/** Boundary of the cross-section of an upright cell. */
function crossSection(prim: Shape<'cuboid' | 'cylinder' | 'extrusion'>): PlanarBoundaryCurve[] {
  if (prim.kind === 'extrusion') return planarCurvesOfPolygon(prim.polygon, prim.holes, 1);
  if (prim.kind === 'cuboid') {
    const [x0, x1] = prim.x;
    const [y0, y1] = prim.y;
    const corners: Array<[number, number]> = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
    return planarCurvesOfPolygon(corners, undefined, 1);
  }
  const [xc, yc] = prim.center;
  const circle = (r: number, isHole: boolean): PlanarBoundaryCurve[] =>
    [0, 1, 2, 3].map((q) => {
      const [cos, sin] = [
        [1, 0, -1, 0, 1],
        [0, 1, 0, -1, 0],
      ];
      return {
        edge: {
          type: 1,
          x1: xc + r * cos[q],
          y1: yc + r * sin[q],
          x2: xc + r * cos[q + 1],
          y2: yc + r * sin[q + 1],
          xc,
          yc,
          r,
          tStart: (q * Math.PI) / 2,
          tEnd: ((q + 1) * Math.PI) / 2,
        },
        left: isHole ? 0 : 1,
        right: isHole ? 1 : 0,
      };
    });
  return [
    ...circle(prim.radius, false),
    ...(prim.innerRadius ? circle(prim.innerRadius, true) : []),
  ];
}

/** Mesh of upright cells between the heights where a cell begins or ends. */
function meshUprightCells(
  cells: ReadonlyArray<MeshCell<Shape<'cuboid' | 'cylinder' | 'extrusion'>>>,
  hMax: number,
  hMin: number
): RawMesh {
  const { dl, classes } = combinePlanarRegions(
    cells.map((c) => crossSection(c.prim)),
    (labels) => (labels.some((l) => l > 0) ? labels.join(',') : null)
  );
  const base = generateMesh2D(buildAnalyticGeometryFromDL(dl), {
    Hmax: hMax,
    Hmin: hMin,
    GeometricOrder: 'linear',
  });
  const inside = classes.map((c) => c.split(',').map((l) => l !== '0'));

  const ends = cells.flatMap((c) => c.prim.z).sort((a, b) => a - b);
  const tolerance = 1e-9 * (ends[ends.length - 1] - ends[0]);
  const breaks = ends.filter((z, i) => i === 0 || z - ends[i - 1] > tolerance);
  const least = breaks.length === 2 ? 2 : 1;
  const heights = [breaks[0]];
  for (let i = 1; i < breaks.length; i++) {
    const n = Math.max(least, Math.ceil((breaks[i] - breaks[i - 1]) / hMax - 1e-9));
    for (let k = 1; k <= n; k++) {
      heights.push(k === n ? breaks[i] : breaks[i - 1] + (k * (breaks[i] - breaks[i - 1])) / n);
    }
  }
  const n2 = base.NumNodes;
  const mesh: RawMesh = { nodes: [[], [], []], tets: [], cells: [] };
  for (const z of heights) {
    mesh.nodes[0].push(...base.Nodes[0]);
    mesh.nodes[1].push(...base.Nodes[1]);
    mesh.nodes[2].push(...new Array<number>(n2).fill(z));
  }
  for (let layer = 0; layer + 1 < heights.length; layer++) {
    const middle = 0.5 * (heights[layer] + heights[layer + 1]);
    const spans = cells.map(({ prim }) => prim.z[0] < middle && middle < prim.z[1]);
    // A void removes the volume of every other cell
    const cellOf = inside.map((member) => {
      const present = cells.map((_, i) => spans[i] && member[i]);
      if (present.some((p, i) => p && cells[i].isVoid)) return -1;
      return present.indexOf(true);
    });
    for (let t = 0; t < base.NumElements; t++) {
      const cell = cellOf[base.ElementRegions[t] - 1];
      if (cell < 0) continue;
      const triangle = [base.Elements[0][t], base.Elements[1][t], base.Elements[2][t]];
      const bottom = triangle.map((v) => v + layer * n2);
      for (const tet of splitPrism(
        triangle,
        bottom,
        bottom.map((v) => v + n2)
      )) {
        mesh.tets.push(tet);
        mesh.cells.push(cell);
      }
    }
  }
  return mesh;
}

/** Mesh of concentric balls and shells from a cube grid with `|p|∞` as the radius. */
function meshConcentricSpheres(
  cells: ReadonlyArray<MeshCell<Shape<'sphere'>>>,
  hMax: number
): RawMesh | null {
  const { center } = cells[0].prim;
  if (cells.some((c) => c.prim.center.some((x, i) => x !== center[i]))) return null;
  const radii = [...new Set(cells.flatMap((c) => [c.prim.innerRadius ?? 0, c.prim.radius]))];
  radii.push(0);
  const breaks = [...new Set(radii)].sort((a, b) => a - b);
  const positive = [0];
  for (let i = 1; i < breaks.length; i++) {
    const n = Math.max(i === 1 ? 2 : 1, Math.ceil((breaks[i] - breaks[i - 1]) / hMax - 1e-9));
    for (let k = 1; k <= n; k++) {
      positive.push(k === n ? breaks[i] : breaks[i - 1] + (k * (breaks[i] - breaks[i - 1])) / n);
    }
  }
  const half = positive.length - 1;
  const ticks = [
    ...positive
      .slice(1)
      .reverse()
      .map((x) => -x),
    ...positive,
  ];
  const n = ticks.length;
  const mesh: RawMesh = { nodes: [[], [], []], tets: [], cells: [] };
  for (const z of ticks) {
    for (const y of ticks) {
      for (const x of ticks) {
        const norm = Math.hypot(x, y, z);
        const scale = norm > 0 ? Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) / norm : 0;
        [x, y, z].forEach((c, d) => mesh.nodes[d].push(center[d] + scale * c));
      }
    }
  }
  const cellAt = (r: number): number => {
    const present = cells.map(({ prim }) => r > (prim.innerRadius ?? 0) && r < prim.radius);
    if (present.some((p, i) => p && cells[i].isVoid)) return -1;
    return present.indexOf(true);
  };
  const paths = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  for (let k = 0; k + 1 < n; k++) {
    for (let j = 0; j + 1 < n; j++) {
      for (let i = 0; i + 1 < n; i++) {
        const low = [i, j, k];
        const cell = cellAt(Math.max(...low.map((q) => Math.abs(ticks[q] + ticks[q + 1]) / 2)));
        if (cell < 0) continue;
        // Diagonals run from the corner next to the center to the opposite corner, so
        // no element has all its corners on one sphere
        const inner = low.map((q) => (q >= half ? q : q + 1));
        const outward = low.map((q) => (q >= half ? 1 : -1));
        for (const path of paths) {
          const at = inner.slice();
          const tet = [at.slice()];
          for (const axis of path) {
            at[axis] += outward[axis];
            tet.push(at.slice());
          }
          const [a, b, c, d] = tet.map((q) => q[0] + n * (q[1] + n * q[2]) + 1);
          mesh.tets.push([a, b, c, d]);
          mesh.cells.push(cell);
        }
      }
    }
  }
  return mesh;
}

/** Mesh of solids of revolution of one profile. */
function meshRevolution(
  cells: ReadonlyArray<MeshCell<Shape<'revolution'>>>,
  hMax: number,
  hMin: number
): RawMesh | null {
  const { angle, profile } = cells[0].prim;
  const key = JSON.stringify(profile);
  if (cells.some((c) => c.prim.angle !== angle || JSON.stringify(c.prim.profile) !== key)) {
    return null;
  }
  const base = generateMesh2D(buildAnalyticGeometryFromDL(profile), {
    Hmax: hMax,
    Hmin: hMin,
    GeometricOrder: 'linear',
  });
  const [radii, heights] = base.Nodes;
  const rMax = Math.max(...radii);
  const full = angle >= 2 * Math.PI;
  const steps = Math.max(
    Math.ceil((rMax * angle) / hMax - 1e-9),
    Math.ceil((12 * angle) / (2 * Math.PI) - 1e-9)
  );
  const mesh: RawMesh = { nodes: [[], [], []], tets: [], cells: [] };
  const ids: number[][] = [];
  const addNode = (r: number, t: number, z: number): number => {
    mesh.nodes[0].push(r * Math.cos(t));
    mesh.nodes[1].push(r * Math.sin(t));
    return mesh.nodes[2].push(z);
  };
  for (let s = 0; s <= steps; s++) {
    if (full && s === steps) {
      ids.push(ids[0]);
      break;
    }
    ids.push(
      radii.map((r, i) =>
        s > 0 && r <= 1e-12 * rMax ? ids[0][i] : addNode(r, (s * angle) / steps, heights[i])
      )
    );
  }
  const cellOf = new Map(cells.map((c, i) => [c.prim.face, c.isVoid ? -1 : i]));
  for (let s = 0; s < steps; s++) {
    for (let t = 0; t < base.NumElements; t++) {
      const cell = cellOf.get(base.ElementRegions[t]) ?? -1;
      if (cell < 0) continue;
      const triangle = [base.Elements[0][t], base.Elements[1][t], base.Elements[2][t]];
      const bottom = triangle.map((v) => ids[s][v - 1]);
      const top = triangle.map((v) => ids[s + 1][v - 1]);
      // Nodes on the axis are common to all layers, which flattens some tetrahedra
      for (const tet of splitPrism(triangle, bottom, top)) {
        if (isDegenerate(tet)) continue;
        mesh.tets.push(tet);
        mesh.cells.push(cell);
      }
    }
  }
  return mesh;
}

/** Common affine map of all cells with the cells in the original frame, or `null`. */
function commonFrame(geom: PDEGeometry): { cells: MeshCell[]; map: PDEAffineMap | null } | null {
  const maps = new Set<string>();
  const cells: MeshCell[] = [];
  let map: PDEAffineMap | null = null;
  for (const cell of geom.Cells) {
    if (!cell.primitive) return null;
    const { primitive } = cell;
    if (primitive.kind === 'affine') map = primitive.map;
    maps.add(primitive.kind === 'affine' ? JSON.stringify(primitive.map) : '');
    cells.push({
      prim: primitive.kind === 'affine' ? primitive.base : primitive,
      isVoid: cell.isVoid === true,
    });
  }
  return maps.size === 1 ? { cells, map } : null;
}

/**
 * Mesh of a 3-D geometry that follows all faces between its cells, with linear
 * elements, or `null` when the cells have no common construction.
 */
export function generateConformingMesh3D(
  geom: PDEGeometry,
  hMax: number,
  hMin: number
): FEMesh | null {
  const frame = commonFrame(geom);
  if (!frame) return null;
  const { cells, map } = frame;
  const stretch = map
    ? Math.max(...[0, 1, 2].map((j) => Math.hypot(...map.matrix.map((row) => row[j]))))
    : 1;
  const [h, hLow] = [hMax / stretch, hMin / stretch];
  const upright = allOfKind(cells, 'cuboid', 'cylinder', 'extrusion');
  const spheres = allOfKind(cells, 'sphere');
  const turned = allOfKind(cells, 'revolution');
  let raw: RawMesh | null = null;
  if (upright) raw = meshUprightCells(upright, h, hLow);
  else if (spheres) raw = meshConcentricSpheres(spheres, h);
  else if (turned) raw = meshRevolution(turned, h, hLow);
  if (!raw || raw.tets.length === 0) return null;

  // Number the nodes in use from 1 and put them in place
  const newID = new Map<number, number>();
  const [xs, ys, zs]: number[][] = [[], [], []];
  const { nodes } = raw;
  const idOf = (old: number): number => {
    const known = newID.get(old);
    if (known !== undefined) return known;
    const p = nodes.map((row) => row[old - 1]);
    const [x, y, z] = map ? applyAffine(map, p) : p;
    xs.push(x);
    ys.push(y);
    const id = zs.push(z);
    newID.set(old, id);
    return id;
  };
  const elements: [number[], number[], number[], number[]] = [[], [], [], []];
  for (const tet of raw.tets) {
    const [a, b, c, d] = tet.map(idOf);
    orientTet(xs, ys, zs, a, b, c, d).forEach((v, row) => elements[row].push(v));
  }
  const elementRegions = raw.cells.map((i) => geom.Cells[i].id);
  return new FEMesh({
    dimension: 3,
    nodes: [xs, ys, zs],
    elements,
    geometricOrder: 'linear',
    maxElementSize: hMax,
    minElementSize: hMin,
    elementRegions,
    boundaryFaces: classifyBoundaryFaces3D(geom, xs, ys, zs, elements, elementRegions),
    ...mapVerticesAndEdges3D(geom, xs, ys, zs),
  });
}
