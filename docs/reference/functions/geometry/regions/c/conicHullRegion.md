# conicHullRegion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
conicHullRegion(pointsOrOrigin: readonly number[] | readonly (readonly number[])[], dirsOrRays?: readonly (readonly number[])[], rays?: readonly (readonly number[])[]): ConicHullRegionObject
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](canonicalizeRegion.md) · [`cone`](cone.md) · [`constantRegionQ`](constantRegionQ.md)
<!-- END GENERATED -->

Polyhedral conic hull region (Mathematica `ConicHullRegion` parity).

## Details

- Forms: `conicHullRegion([p0, ..., pm])` (affine hull), `conicHullRegion([p0, ...], [w1, ...])` (affine hull plus the conic hull of the rays `w`), and `conicHullRegion(p, [v1, ...], [w1, ...])` (`p + span(v) + cone(w)`).
- Directions with zero norm are dropped; the rank of the directions decides the dimension of the hull.
- Unbounded in the ray cone: the measure is `Infinity` whenever a ray is present, and the affine hull otherwise.

## Examples

### Basic Examples

```ts
const ch = conicHullRegion(
  [0, 0],
  [
    [1, 0],
    [0, 1],
  ]
);
ch.contains([1, 1]); // => true
ch.contains([-1, 0]); // => false
```

## See Also

[`affineSpace`](../a-b/affineSpace.md), [`affineHalfSpace`](../a-b/affineHalfSpace.md), and [`HalfLine`](../g-h/HalfLine.md).
