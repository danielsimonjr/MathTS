# constantRegionQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-primitives.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-primitives.ts)

**Surfaces:** functions export

**Usage**

```ts
constantRegionQ(val: unknown): boolean
```

**See Also:** [`affineHalfSpace`](../a-b/affineHalfSpace.md) · [`affineSpace`](../a-b/affineSpace.md) · [`annulus`](../a-b/annulus.md) · [`boundaryMeshRegionQ`](../a-b/boundaryMeshRegionQ.md) · [`boundedRegionQ`](../a-b/boundedRegionQ.md) · [`canonicalizeRegion`](canonicalizeRegion.md) · [`cone`](cone.md) · [`conicHullRegion`](conicHullRegion.md)
<!-- END GENERATED -->

Type guard for a constant (fully concrete numeric) region (Mathematica `ConstantRegionQ` parity).

## Details

- Returns `true` when a region specification carries no unresolved degrees of freedom (every coordinate concrete).
- Guards of this family recognize region specifications (`cuboid`, `annulus`, `csgRegion` results, ...); a `RegionObject` value such as `Disk()` is not recognized and yields `false`.
- Unbounded but concrete regions (`fullRegion`) still pass: constant refers to the parameters, not the extent.

## Examples

### Basic Examples

```ts
constantRegionQ(cuboid([0, 0], [1, 1])); // => true
```

### Scope

```ts
constantRegionQ(csgRegion('Union', [cuboid([0, 0, 0], [1, 1, 1]), cuboid([2, 0, 0], [3, 1, 1])])); // => true
constantRegionQ(Disk()); // => false
```

## See Also

[`boundedRegionQ`](../a-b/boundedRegionQ.md), [`convexRegionQ`](convexRegionQ.md), and [`regionQ`](../r-2/regionQ.md).
