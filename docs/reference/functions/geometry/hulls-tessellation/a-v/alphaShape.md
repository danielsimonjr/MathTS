# alphaShape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/hulls-tessellation/alpha-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/hulls-tessellation/alpha-shape.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
alphaShape(pointsInput: NativeMatrixInput<number[][]>, alpha?: number): AlphaShapeResult
```

<!-- END GENERATED -->

Alpha shape (concave hull) of a 2-D point set.

## Details

- `alphaShape(points, alpha?)` runs the Delaunay filtration and returns `{ triangles, edges, points, alphaRadius, dimension }`.
- `alpha` is the inverse radius parameter: the effective circumradius cap is `1 / alpha`, which shows up in the result as `alphaRadius`. A non-positive `alpha` throws.
- Without `alpha` the plain Delaunay triangles and edges come back (a full hull-ish result at the default radius); filtering drops simplices whose circumradius exceeds the cap.
- For the sample square-with-center set, a tight radius yields empty `triangles` and `edges` — only the raw `points` survive.

## Examples

### Basic Examples

```ts
const a = alphaShape([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
  [1, 1],
]);
a.triangles.length; // => 4
a.edges.length; // => 4
```

### Scope

```ts
const a = alphaShape(
  [
    [0, 0],
    [2, 0],
    [2, 2],
    [0, 2],
    [1, 1],
  ],
  1.5
);
a.triangles; // => []
a.alphaRadius; // => 0.6666666666666666
```

The cap `1 / 1.5` drops every triangle; the alpha radius used is `2/3`.

## See Also

[`convexHull`](convexHull.md) is the `alpha → 0` limit; [`alphaTriangulation`](../../triangulation/a-v/alphaTriangulation.md) (triangulation) is the structured-class form.
