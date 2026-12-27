# inShape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/alpha-shape-obj.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/alpha-shape-obj.ts)

**Surfaces:** functions export

**Usage**

```ts
inShape(shp: AlphaShape | AlphaShapeLike, queryPoint: readonly number[]): boolean
inShape(shp: AlphaShape | AlphaShapeLike, queryPoints: readonly (readonly number[])[]): boolean[]
```

**See Also:** [`alphaSpectrum`](alphaSpectrum.md) · [`alphaTriangulation`](alphaTriangulation.md) · [`boundaryFacets`](boundaryFacets.md) · [`criticalAlpha`](criticalAlpha.md)
<!-- END GENERATED -->

Point-in-alpha-shape membership test.

## Details

- `inShape(shp, query)` accepts one query point (`true`/`false`) or a batch (a boolean array); membership means inside or on the boundary of a kept simplex with non-negative barycentric coordinates.
- The barycentric test holds a small negative tolerance (`-1e-11`), so a point on a simplex border counts as inside.
- The query must be a non-empty point or point array with the shape's dimension; a non-finite coordinate is outside.
- The first argument can be an `AlphaShape` instance or a plain `alphaShape()` result.

## Examples

### Basic Examples

```ts
const sp = alphaShape([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]);
inShape(sp, [1, 1]); // => true
```

The center of the square is inside.

### Scope

```ts
const sp = alphaShape([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]);
inShape(sp, [
  [1, 1],
  [5, 5],
]); // => [true, false]
```

## See Also

[`alphaTriangulation`](alphaTriangulation.md) returns the simplices the membership test walks; [`inpolygon`](../../polyshape/a-o/inpolygon.md) (polyshape) is the 2-D polygon form.
