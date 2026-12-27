# regionDisjoint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-relations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-relations.ts)

**Surfaces:** functions export

**Usage**

```ts
regionDisjoint(...regions: RegionInput[]): boolean
```

**See Also:** [`regionEqual`](regionEqual.md) · [`regionHausdorffDistance`](../r-2/regionHausdorffDistance.md) · [`regionWithin`](../r-2/regionWithin.md)
<!-- END GENERATED -->

Whether regions are pairwise disjoint (Mathematica `RegionDisjoint` parity).

## Details

- Regions are closed, so touching regions are not disjoint.
- Piecewise-linear regions are compared by exact clipping with a `1e-11`-of-size tolerance; balls by centre and radius; other pairs numerically (extreme distances below `1e-8` of size count as zero).
- Operands share one embedding dimension.

## Examples

### Basic Examples

```ts
regionDisjoint(Disk([0, 0], 1), Disk([5, 0], 1)); // => true
regionDisjoint(Disk([0, 0], 1), Disk([2, 0], 1)); // => false
```

## See Also

[`regionWithin`](../r-2/regionWithin.md), [`regionEqual`](regionEqual.md), and [`regionHausdorffDistance`](../r-2/regionHausdorffDistance.md).
