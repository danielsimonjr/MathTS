# alphaSpectrum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/alpha-shape-obj.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/alpha-shape-obj.ts)

**Surfaces:** functions export

**Usage**

```ts
alphaSpectrum(shp: AlphaShape | AlphaShapeLike): number[]
```

**See Also:** [`alphaTriangulation`](alphaTriangulation.md) · [`boundaryFacets`](boundaryFacets.md) · [`criticalAlpha`](criticalAlpha.md) · [`inShape`](inShape.md)
<!-- END GENERATED -->

Alpha spectrum of an alpha shape: the circumradii where the filtration changes.

## Details

- `alphaSpectrum(shp)` takes an `AlphaShape` instance or an `alphaShape()` result and returns the sorted **descending** array of unique critical circumradius values `[Infinity, r_max, …, r_min]` — MATLAB `alphaSpectrum` parity, with the leading infinity for the unfiltered shape.
- The spectrum is derived from the Delaunay simplices' circumradii, so it shares that triangulation's requirements.
- Call `alphaShape(points)` (hulls-tessellation) to build the input.

## Examples

### Basic Examples

```ts
const sp = alphaShape([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]);
alphaSpectrum(sp); // => [Infinity, 1.4142135623730951]
```

The square's only distinct circumradius is `√2`; the leading `Infinity` is the unfiltered spectrum entry, not a JSON null.

## See Also

[`criticalAlpha`](criticalAlpha.md) picks one threshold from the spectrum; [`alphaTriangulation`](alphaTriangulation.md) materializes the shape at one.
