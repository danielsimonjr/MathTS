# convexHull3D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/shapes/convex-hull-3d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/shapes/convex-hull-3d.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
convexHull3D(pointsInput: NativeMatrixInput<number[][]>): HullFace3D[]
```

<!-- END GENERATED -->

3-D convex hull by QuickHull, as triangular faces of vertex indices.

## Details

- Returns an array of `[i, j, k]` faces, each indexing the input points, oriented counter-clockwise when viewed from outside the hull.
- At least 4 non-coplanar points are required; fewer, or a degenerate configuration (all points collinear or coplanar, or all sharing one x-coordinate), throws.
- The implementation is an incremental QuickHull (Barber–Dobkin–Huhdanpaa 1996) with an epsilon of `1e-12` for face visibility; nearly coplanar inputs may drop faces inside that tolerance.
- The 2-D coordinate-array counterpart is `convexHull2D`.

## Examples

### Basic Examples

```ts
const cube = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];
convexHull3D(cube).length; // => 12
```

A cube's hull is its 12 surface triangles.

### Properties and Relations

Every hull face indices stay within the input range:

```ts
const cube = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];
convexHull3D(cube).every((f) => f.every((i) => i >= 0 && i <= 7)); // => true
```

### Possible Issues

- Coplanar input throws instead of returning a degenerate hull: four or more points of one `z` value fail with `convexHull3D: degenerate input (all points co-planar)`.

## See Also

[`convexHull`](../../hulls-tessellation/a-v/convexHull.md) (hulls-tessellation) handles 2-D and 3-D with measures; [`convexHull2D`](convexHull2D.md) is the 2-D counterpart.
