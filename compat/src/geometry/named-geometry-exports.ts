import { setFunctionMetadata } from '../function-metadata.js';
import { createCompatGeometry, type GeometryTypedFunction } from './mathjs-geometry-parity.js';
import { defaultInstanceMember, moduleDefaults } from '../factories/named-instance-exports.js';

let namedGeometry: ReturnType<typeof createCompatGeometry> | undefined;
function namedGeometryFunction(name: keyof ReturnType<typeof createCompatGeometry>) {
  namedGeometry ??= createCompatGeometry({ config: moduleDefaults, scope: defaultInstanceMember });
  return setFunctionMetadata(namedGeometry[name], 'length', 2);
}

/**
 * Distance between two points, between a point and a line, or pairwise over a
 * list of points, as mathjs 15.3.0 computes it.
 */
export const namedDistance: GeometryTypedFunction =
  /* #__PURE__ */ namedGeometryFunction('distance');

/**
 * Intersection of two lines (2D or 3D) or of a line and a plane, as mathjs
 * 15.3.0 computes it. `null` when two lines do not meet.
 */
export const namedIntersect: GeometryTypedFunction =
  /* #__PURE__ */ namedGeometryFunction('intersect');
