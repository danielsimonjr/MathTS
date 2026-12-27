# fullRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
fullRegion(dim: number): FullRegionObject
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md)
<!-- END GENERATED -->

Full Euclidean space `R^d` (Mathematica `FullRegion[d]` parity).

## Details

- `fullRegion(d)` contains every point: measure `Infinity`, bounds `[-Infinity, Infinity]` per axis, and `contains` always `true`.
- The dimension is `d`, and the region is unbounded and convex.

## Examples

### Basic Examples

```ts
fullRegion(2).measure(); // => Infinity
fullRegion(2).contains([7, -3]); // => true
```

## See Also

[`emptyRegion`](emptyRegion.md), [`hyperplane`](../g-h/hyperplane.md), and [`boundedRegionQ`](../a-b/boundedRegionQ.md).
