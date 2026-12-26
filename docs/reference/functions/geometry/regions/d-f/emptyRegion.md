# emptyRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
emptyRegion(dim: number): EmptyRegionObject
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md)
<!-- END GENERATED -->

Empty region in `R^d` (Mathematica `EmptyRegion[d]` parity).

## Details

- `emptyRegion(d)` produces the region with no points: dimension `d`, measure `0`, bounds `[[Infinity, -Infinity], ...]`.
- `contains` is `false` for every point; the boundary measure is `0`.

## Examples

### Basic Examples

```ts
emptyRegion(2).measure(); // => 0
emptyRegion(2).contains([0, 0]); // => false
```

## See Also

[`fullRegion`](fullRegion.md), [`RegionUnion`](../r-1/RegionUnion.md), and [`regionQ`](../r-2/regionQ.md).
