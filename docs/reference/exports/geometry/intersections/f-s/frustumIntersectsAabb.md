# frustumIntersectsAabb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/intersections/frustum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/intersections/frustum.ts)

**Surfaces:** functions export

**Usage**

```ts
frustumIntersectsAabb(planes: KernelInput, min: KernelInput, max: KernelInput, planesOff?: number, minOff?: number, maxOff?: number): boolean
```

**See Also:** [`frustumContainsPoint`](frustumContainsPoint.md) · [`frustumFromMatrix`](frustumFromMatrix.md) · [`frustumIntersectsSphere`](frustumIntersectsSphere.md)
<!-- END GENERATED -->

Axis-aligned box-vs-frustum overlap test by plane-positive-vertex rejection.

## Details

- Each plane is tested against its positive vertex — the box corner furthest along the plane normal; the box is rejected only when even that corner is behind the plane, so the test is conservative (false positives, no false negatives).
- `frustumIntersectsAabb(planes, min, max)` takes the box corner arrays from `frustumFromMatrix`'s planes; an inverted box (`min > max` on an axis) is used as given.
- NaN bounds report `true`. An infinite bound where the matching normal component is exactly `0` computes `0·Infinity = NaN`, which cannot reject the box — an axis-aligned camera never culls a box infinite along `x` or `y` (the fourJS behavior).

## Examples

### Basic Examples

```ts
const proj = mat4Perspective(
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  Math.PI / 4,
  1,
  1,
  10
);
const planes = frustumFromMatrix(
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  proj
);
frustumIntersectsAabb(planes, [-1, -1, -6], [1, 1, -4]); // => true
frustumIntersectsAabb(planes, [50, 50, 50], [60, 60, 60]); // => false
```

## See Also

[`frustumIntersectsSphere`](frustumIntersectsSphere.md) is the sphere counterpart; [`frustumContainsPoint`](frustumContainsPoint.md) the point test.
