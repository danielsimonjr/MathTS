# convhulln

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/spatial/convex-hull.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/spatial/convex-hull.ts)

**Surfaces:** functions export

**Usage**

```ts
convhulln(pointsInput: NativeMatrixInput<number[][]>): ConvhullnResult
```

<!-- END GENERATED -->

MATLAB-parity `convhulln`: N-D convex hull with facet simplices, measures and equations.

## Details

- Returns `{ simplices, volume, area, vertices, equations }`: each facet indexes `d` input vertices; `volume` is the `d`-measure (area in 2-D, volume in 3-D) and `area` the `(d−1)`-measure (perimeter in 2-D).
- Accepts dimension `d >= 2`; the hull is computed by QuickHull-ND.
- `equations` carries unit-normal hyperplane rows `[n₀…n_{d−1}, offset]` with `n·x + offset ≤ 0` inside.
- Under the hood this wraps the `ConvexHull` class of `scipy.spatial`-parity; the class form is exported as `ConvexHull` but has no page of its own (alias/helper excluded).

## Examples

### Basic Examples

```ts
const h = convhulln([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]);
h.simplices; // => [[1, 2], [0, 1], [2, 3], [3, 0]]
h.volume; // => 4
h.area; // => 8
```

## See Also

[`delaunayn`](delaunayn.md) and [`voronoin`](voronoin.md) are the other MATLAB-parity wrappers; `ConvexHull` (class, no page) and [`convexHull`](../../hulls-tessellation/a-v/convexHull.md) (hulls-tessellation) are the structured engines.
