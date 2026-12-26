# convexHull

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/hulls-tessellation/hull.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/hulls-tessellation/hull.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
convexHull(pointsInput: NativeMatrixInput<number[][]>): ConvexHullResult
```

<!-- END GENERATED -->

Structured convex hull (indices plus measures, 2-D and 3-D).

## Details

- Returns `{ vertices, simplices, equations, area, volume }`: vertex indices into the input; in 2-D a simplex is an edge (perimeter in `area`, region in `volume`), in 3-D a triangle.
- In 2-D the monotone-chain hull vertices come out counter-clockwise; facet equations carry `[n₀…, offset]` with `n·x + offset ≤ 0` inside.
- Interior or collinear points are excluded from `vertices` but stay in the input; the algorithm is QuickHull (monotone chain in 2-D, incremental in 3-D).
- The coordinate-array forms are `convexHull2D` / `convexHull3D` (shapes); the N-D SciPy-parity class is `ConvexHull` behind `convhulln` (spatial).

## Examples

### Basic Examples

```ts
const h = convexHull([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
  [1, 1],
]);
h.vertices; // => [0, 1, 2, 3]
h.area; // => 8
h.volume; // => 4
```

The interior point `[1, 1]` drops from the vertex list.

### Scope

```ts
const h = convexHull([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
  [1, 1],
]);
h.simplices; // => [[0, 1], [1, 2], [2, 3], [3, 0]]
```

## See Also

[`alphaShape`](alphaShape.md) relaxes the hull to concave shapes; [`convhulln`](../../spatial/b-v/convhulln.md) (spatial) is the N-D MATLAB-parity wrapper.
