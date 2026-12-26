# csgRegionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
csgRegionQ(val: unknown): val is CSGRegionObject
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](canonicalizeRegion.md) · [`cone`](cone.md) · [`conicHullRegion`](conicHullRegion.md)
<!-- END GENERATED -->

Type guard for CSG region objects (Mathematica `CSGRegionQ` parity).

## Details

- Returns `true` when `val` carries the `Region` marker, the `csg` kind, and a CSG operation with operands; `false` otherwise.
- A primitive `cuboid` region is a valid `Region` but not a CSG region, so the guard returns `false` for it.

## Examples

### Basic Examples

```ts
csgRegionQ(csgRegion('Union', [cuboid([0, 0, 0], [1, 1, 1]), cuboid([2, 0, 0], [3, 1, 1])])); // => true
csgRegionQ(cuboid([0, 0, 0], [1, 1, 1])); // => false
```

## See Also

[`csgRegion`](csgRegion.md), [`csgRegionTree`](csgRegionTree.md), and [`regionQ`](../r-2/regionQ.md).
