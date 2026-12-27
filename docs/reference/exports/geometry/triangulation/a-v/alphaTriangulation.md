# alphaTriangulation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/alpha-shape-obj.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/alpha-shape-obj.ts)

**Surfaces:** functions export

**Usage**

```ts
alphaTriangulation(shp: AlphaShape | AlphaShapeLike): number[][]
```

**See Also:** [`alphaSpectrum`](alphaSpectrum.md) · [`boundaryFacets`](boundaryFacets.md) · [`criticalAlpha`](criticalAlpha.md) · [`inShape`](inShape.md)
<!-- END GENERATED -->

Kept triangulation simplices of an alpha shape.

## Details

- `alphaTriangulation(shp)` takes an `AlphaShape` instance or `alphaShape()` result and returns the Delaunay simplices kept at the shape's circumradius cutoff — MATLAB `alphaTriangulation` parity.
- The result equals the `triangles` field of the shape itself.
- Build the input with `alphaShape(points, …)` (hulls-tessellation); the inverse-radius form `alphaShape(points, alpha)` keeps simplices with circumradius `≤ 1/alpha`.

## Examples

### Basic Examples

```ts
const sp = alphaShape([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]);
alphaTriangulation(sp); // => [[0, 1, 2], [0, 2, 3]]
```

## See Also

[`alphaShape`](../../hulls-tessellation/a-v/alphaShape.md) (hulls-tessellation) builds the shape; [`boundaryFacets`](boundaryFacets.md) gives the kept boundary.
