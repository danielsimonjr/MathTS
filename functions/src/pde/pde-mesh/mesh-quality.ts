/**
 * Element quality and classic mesh matrices: {@link meshQuality}, {@link meshToPet}
 * (MATLAB names).
 *
 * @packageDocumentation
 */

import { assertPositiveInt } from '../pde-core/validation.js';
import { FEMesh, tetSignedVolume3D, triSignedArea2D } from './fe-mesh.js';

/** Quality measure of {@link meshQuality}. */
export type PDEMeshQualityMeasure = 'shape' | 'aspect-ratio';

/** Smallest height over longest edge, relative to the equilateral element. */
function aspectRatio(points: readonly number[][]): number {
  let longest = 0;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      longest = Math.max(longest, Math.hypot(...points[i].map((x, d) => x - points[j][d])));
    }
  }
  if (longest === 0) return 0;
  const [a, b, c, d] = points;
  if (points.length === 3) {
    const area = Math.max(0, triSignedArea2D(a[0], a[1], b[0], b[1], c[0], c[1]));
    return (2 * area) / longest / longest / Math.sqrt(0.75);
  }
  const volume = Math.max(0, tetSignedVolume3D(a, b, c, d));
  const area = (p: number[], q: number[], r: number[]): number => {
    const u = q.map((x, i) => x - p[i]);
    const v = r.map((x, i) => x - p[i]);
    return (
      0.5 *
      Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0])
    );
  };
  const largest = Math.max(area(a, b, c), area(a, b, d), area(a, c, d), area(b, c, d));
  return largest > 0 ? (3 * volume) / largest / longest / Math.sqrt(2 / 3) : 0;
}

/**
 * Shape quality of mesh elements, from 0 (flat or inverted) to 1 (equilateral) (MATLAB
 * `meshQuality(mesh, elemIDs, 'aspect-ratio')`).
 *
 * - `'shape'` (default): `4√3 A / Σh²` for triangles and `72√3 V / (Σh²)^(3/2)` for
 *   tetrahedra, with the edge lengths `h`
 * - `'aspect-ratio'`: smallest height over longest edge, scaled to 1 for the
 *   equilateral element
 *
 * @param mesh - Linear or quadratic mesh; the corners count
 * @param elemIDs - 1-based element IDs (default all elements)
 * @throws RangeError When an element does not exist
 */
export function meshQuality(
  mesh: FEMesh,
  elemIDs?: readonly number[] | PDEMeshQualityMeasure,
  measure: PDEMeshQualityMeasure = 'shape'
): number[] {
  const fn = 'meshQuality';
  if (!(mesh instanceof FEMesh)) throw new TypeError(`${fn}: the first argument must be an FEMesh`);
  const kind = typeof elemIDs === 'string' ? elemIDs : measure;
  if (kind !== 'shape' && kind !== 'aspect-ratio') {
    throw new TypeError(`${fn}: the measure must be 'shape' or 'aspect-ratio'`);
  }
  let ids = Array.from({ length: mesh.NumElements }, (_, i) => i + 1);
  if (elemIDs !== undefined && typeof elemIDs !== 'string') {
    if (!Array.isArray(elemIDs)) throw new TypeError(`${fn}: elemIDs must be an array`);
    ids = elemIDs.map((id, i) => assertPositiveInt(fn, `elemIDs[${i}]`, id, 1));
    const missing = ids.find((id) => id > mesh.NumElements);
    if (missing !== undefined) throw new RangeError(`${fn}: element ${missing} does not exist`);
  }
  if (kind === 'shape') {
    const all = mesh.elementQuality();
    return ids.map((id) => all[id - 1]);
  }
  const corners = mesh.Dimension + 1;
  return ids.map((id) =>
    aspectRatio(
      mesh
        .elementNodeIds(id)
        .slice(0, corners)
        .map((node) => mesh.nodeCoords(node))
    )
  );
}

/**
 * Point, edge and triangle matrices of a 2-D mesh (MATLAB `[p,e,t] = meshToPet(mesh)`).
 *
 * - `p`: 2 rows with the node coordinates
 * - `e`: 7 rows: node IDs, parameters on the geometric edge, edge ID, left and right face
 * - `t`: corner node IDs and the face ID in the last row; a quadratic mesh has the
 *   nodes on the element edges in rows 4 to 6
 *
 * @throws TypeError When the mesh is not 2-D
 */
export function meshToPet(mesh: FEMesh): [p: number[][], e: number[][], t: number[][]] {
  if (!(mesh instanceof FEMesh)) throw new TypeError('meshToPet: the argument must be an FEMesh');
  if (mesh.Dimension !== 2) throw new TypeError('meshToPet: the mesh must be 2-D');
  const { p, e, t } = mesh.toPET();
  if (mesh.GeometricOrder === 'linear') return [p, e, t];
  return [p, e, [...mesh.Elements.map((row) => row.slice()), t[t.length - 1]]];
}
