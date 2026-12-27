# cuboid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
cuboid(pMin?: readonly number[], pMax?: readonly number[]): CuboidRegion
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](canonicalizeRegion.md) · [`cone`](cone.md) · [`conicHullRegion`](conicHullRegion.md)
<!-- END GENERATED -->

Axis-aligned `d`-dimensional cuboid (Mathematica `Cuboid` parity).

## Details

- `cuboid()` is the unit cube `[0, 1]^3`; `cuboid(pMin, pMax)` spans the two corners; `cuboid(pMin)` is the unit cube at that corner.
- The measure is the product of the side lengths; `contains` is the per-axis closed interval test.
- Bounds are exactly `[pMin, pMax]`.

## Examples

### Basic Examples

```ts
cuboid().measure(); // => 1
cuboid([1, 1, 1], [3, 3, 3]).measure(); // => 8
```

### Scope

```ts
cuboid().bounds(); // => [[0, 1], [0, 1], [0, 1]]
```

## See Also

[`Hexahedron`](../g-h/Hexahedron.md), [`parallelepiped`](../o-p/parallelepiped.md), and [`csgRegion`](csgRegion.md).
