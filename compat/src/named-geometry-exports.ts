import { createCompatGeometry, type GeometryTypedFunction } from './mathjs-geometry-parity.js';
import { defaultInstanceMember, moduleDefaults } from './named-instance-exports.js';

/** The functions behind the named `distance` / `intersect` exports (default config). */
function makeNamedGeometry() {
  return createCompatGeometry({
    config: moduleDefaults,
    scope: defaultInstanceMember,
  });
}
let namedGeometry: ReturnType<typeof makeNamedGeometry> | undefined;
function namedGeometryFunction(name: keyof ReturnType<typeof makeNamedGeometry>) {
  return (namedGeometry ??= makeNamedGeometry())[name];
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
