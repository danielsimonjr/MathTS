# boundaryFacets

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/alpha-shape-obj.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/alpha-shape-obj.ts)

**Surfaces:** functions export

**Usage**

```ts
boundaryFacets(shape: AlphaShape | AlphaShapeLike | Triangulation): number[][]
```

**See Also:** [`alphaSpectrum`](alphaSpectrum.md) · [`alphaTriangulation`](alphaTriangulation.md) · [`criticalAlpha`](criticalAlpha.md) · [`inShape`](inShape.md)
<!-- END GENERATED -->

Boundary facets of an alpha shape or triangulation.

## Details

- `boundaryFacets(shape)` accepts an `AlphaShape` instance or `alphaShape()` result and returns its boundary facets — edges `[u, v]` in 2-D, triangles in 3-D (MATLAB `freeBoundary`-style parity).
- On a `Triangulation` instance the same call returns the free boundary (facets used by exactly one simplex).
- Facets are the faces used by exactly one kept simplex, keyed canonically (sorted indices, deduplicated).

## Examples

### Basic Examples

```ts
const sp = alphaShape([
  [0, 0],
  [2, 0],
  [2, 2],
  [0, 2],
]);
boundaryFacets(sp); // => [[0, 1], [1, 2], [2, 3], [0, 3]]
```

The square's four boundary edges appear in traversal order.

## See Also

[`freeBoundary`](freeBoundary.md) and [`featureEdges`](featureEdges.md) (triangulation) are the triangulation-side boundary queries; [`alphaShape`](../../hulls-tessellation/a-v/alphaShape.md) (hulls-tessellation) supplies the shape input.
