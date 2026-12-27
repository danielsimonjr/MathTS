# affineSpace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
affineSpace(pointsOrOrigin: readonly number[] | readonly (readonly number[])[], directions?: readonly (readonly number[])[]): AffineSpaceRegion
```

**See Also:** [`affineHalfSpace`](affineHalfSpace.md) · [`annulus`](annulus.md) · [`boundaryMeshRegionQ`](boundaryMeshRegionQ.md) · [`boundedRegionQ`](boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md) · [`constantRegionQ`](../c/constantRegionQ.md)
<!-- END GENERATED -->

Affine subspace `p + span(v1, ..., vk)` (Mathematica `AffineSpace` parity).

## Details

- Two-arg forms: `affineSpace([p0, ..., pk])` computes the affine hull of the points; `affineSpace(p, [v1, ..., vk])` spans from base point `p`.
- For `k + 1` points the directions are derived from the point differences, with rank-reduction of dependent directions.
- The measure is `Infinity` whenever the dimension is at least 1; a 0-dimensional (single point) affine space has measure `0`.
- `contains` points onto the affine hull within numerical tolerance.

## Examples

### Basic Examples

```ts
const as = affineSpace([
  [0, 0],
  [1, 0],
]);
as.regionDimension; // => 1
as.measure(); // => Infinity
```

## See Also

[`affineHalfSpace`](affineHalfSpace.md), [`InfiniteLine`](../i-l/InfiniteLine.md), and [`infinitePlane`](../i-l/infinitePlane.md).
