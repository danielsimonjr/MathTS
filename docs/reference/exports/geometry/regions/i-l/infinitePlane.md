# infinitePlane

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
infinitePlane(pointsOrOrigin: readonly number[] | readonly (readonly number[])[], directions?: readonly [readonly number[], readonly number[]]): InfinitePlaneRegion
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md)
<!-- END GENERATED -->

2-D infinite plane in `R^d`, `d >= 2` (Mathematica `InfinitePlane` parity).

## Details

- `infinitePlane([p1, p2, p3])` spans the non-collinear points; `infinitePlane(p, [v1, v2])` spans the two directions from `p`.
- `measure()` is `Infinity` (the plane is unbounded); `contains` tests rank-2 membership within tolerance.
- Degenerate (collinear or zero) inputs throw.

## Examples

### Basic Examples

```ts
const pl = infinitePlane([
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
]);
pl.contains([5, 7, 0]); // => true
```

## See Also

[`hyperplane`](../g-h/hyperplane.md), [`affineSpace`](../a-b/affineSpace.md), and [`affineHalfSpace`](../a-b/affineHalfSpace.md).
