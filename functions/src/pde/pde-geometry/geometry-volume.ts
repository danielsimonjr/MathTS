/**
 * Volume of geometries and meshes ({@link geometryVolume}, MATLAB `volume`).
 *
 * @packageDocumentation
 */

import { normalizeRegionIDs } from '../pde-core/validation.js';
import { FEMesh, tetSignedVolume3D } from '../pde-mesh/fe-mesh.js';
import type { PDEGeometry } from './geometry-base.js';
import { assertGeometry } from './geometry-ops.js';

/**
 * Volume of a 3-D geometry or of the elements of a 3-D mesh (MATLAB `volume(gm, cellID)`
 * and `volume(mesh, elemID)`). The name `volume` stays free for other uses.
 *
 * @param source - Geometry or mesh
 * @param ids - Cell IDs of the geometry, or element IDs of the mesh (default all)
 * @returns Total volume of the selected cells or elements
 * @throws TypeError When the source is 2-D
 * @throws RangeError When an ID does not exist
 */
export function geometryVolume(
  source: PDEGeometry | FEMesh,
  ids?: number | readonly number[]
): number {
  const fn = 'geometryVolume';
  if (source instanceof FEMesh) {
    if (source.Dimension !== 3) throw new TypeError(`${fn}: the mesh must be 3-D`);
    if (ids === undefined) return source.volume();
    return normalizeRegionIDs(fn, ids).reduce((total, id) => {
      if (id > source.NumElements) throw new RangeError(`${fn}: element ${id} does not exist`);
      const [a, b, c, d] = source.elementNodeIds(id).map((node) => source.nodeCoords(node));
      return total + Math.abs(tetSignedVolume3D(a, b, c, d));
    }, 0);
  }
  const g = assertGeometry(fn, source);
  if (g.Dimension !== 3) throw new TypeError(`${fn}: the geometry must be 3-D`);
  return g.volume(ids === undefined ? undefined : normalizeRegionIDs(fn, ids));
}
