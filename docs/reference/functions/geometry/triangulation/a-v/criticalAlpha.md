# criticalAlpha

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/alpha-shape-obj.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/alpha-shape-obj.ts)

**Surfaces:** functions export

**Usage**

```ts
criticalAlpha(shp: AlphaShape | AlphaShapeLike, type?: CriticalAlphaType): number
```

**See Also:** [`alphaSpectrum`](alphaSpectrum.md) · [`alphaTriangulation`](alphaTriangulation.md) · [`boundaryFacets`](boundaryFacets.md) · [`inShape`](inShape.md)
<!-- END GENERATED -->

Critical circumradius of an alpha shape.

## Details

- `criticalAlpha(shp)` takes an `AlphaShape` instance or `alphaShape()` result; the default mode `'all-points'` returns the smallest radius that keeps simplices covering every input point.
- The mode `'one-region'` returns the smallest radius whose kept simplices form one connected component containing all points — the threshold at which the shape first becomes connected.
- Either value drives `alphaShape(points, …)` semantics: kept simplices have circumradius `≤` the radius.

## Examples

### Basic Examples

```ts
const sp = alphaShape([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]);
criticalAlpha(sp); // => 1.4142135623730951
```

Both square triangles have circumradius `√2`; the shape needs all of them to cover every point.

## See Also

[`alphaSpectrum`](alphaSpectrum.md) lists every threshold; [`alphaTriangulation`](alphaTriangulation.md) returns the kept simplices.
