# boundingBox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/hulls-tessellation/point-sets.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/hulls-tessellation/point-sets.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
boundingBox(pointsInput: NativeMatrixInput<number[][]>): { min: number[]; max: number[]; }
```

**See Also:** [`kdTreeKNN`](kdTreeKNN.md) · [`kdTreeRadius`](kdTreeRadius.md) · [`procrustes`](procrustes.md)
<!-- END GENERATED -->

Axis-aligned bounding box of a point set.

## Details

- Returns `{ min, max }` with the per-axis extremes; the arrays have the dimension of the first point.
- Requires at least one point (empty input throws).
- A single point gives `min === max` coordinate-wise.

## Examples

### Basic Examples

```ts
boundingBox([
  [0, 0],
  [3, 4],
  [1, -2],
]); // => { min: [0, -2], max: [3, 4] }
```

### Scope

```ts
boundingBox([[1, 1]]); // => { min: [1, 1], max: [1, 1] }
```

## See Also

[`convexHull`](convexHull.md) bounds the points more tightly; [`boundingBox`](boundingBox.md)-style queries on meshes go through [`regionBounds`](../../regions/r-1/regionBounds.md) (regions).
