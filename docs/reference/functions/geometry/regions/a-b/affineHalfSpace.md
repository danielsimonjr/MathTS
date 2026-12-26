# affineHalfSpace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
affineHalfSpace(pointsOrOrigin: readonly number[] | readonly (readonly number[])[], directionsOrW: readonly number[] | readonly (readonly number[])[], w?: readonly number[]): AffineHalfSpaceRegion
```

**See Also:** [`affineSpace`](affineSpace.md) · [`annulus`](annulus.md) · [`boundaryMeshRegionQ`](boundaryMeshRegionQ.md) · [`boundedRegionQ`](boundedRegionQ.md) · [`canonicalizeRegion`](../c/canonicalizeRegion.md) · [`cone`](../c/cone.md) · [`conicHullRegion`](../c/conicHullRegion.md) · [`constantRegionQ`](../c/constantRegionQ.md)
<!-- END GENERATED -->

Affine half-space `{ p + sum s_i v_i + t w : s in R, t >= 0 }` (Mathematica `AffineHalfSpace` parity).

## Details

- Two-arg form: `affineHalfSpace([p0, ..., pk], w)` extends the affine hull of the boundary points along the ray `w`.
- Three-arg form: `affineHalfSpace(p, [v1, ..., vk], w)` spans from the base point `p`.
- The boundary (the affine hull) belongs to the region; `contains` is true for `t >= 0` within numerical tolerance.
- Unbounded: `measure()` is `Infinity`.

## Examples

### Basic Examples

```ts
const hs = affineHalfSpace(
  [
    [0, 0],
    [1, 0],
  ],
  [0, 1]
);
hs.contains([0, 1]); // => true
hs.contains([0, -1]); // => false
```

## See Also

[`affineSpace`](affineSpace.md), [`halfPlane`](../g-h/halfPlane.md), and [`hyperplane`](../g-h/hyperplane.md).
