# regionEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-relations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-relations.ts)

**Surfaces:** functions export

**Usage**

```ts
regionEqual(...regions: RegionInput[]): boolean
```

**See Also:** [`regionDisjoint`](regionDisjoint.md) · [`regionHausdorffDistance`](../r-2/regionHausdorffDistance.md) · [`regionWithin`](../r-2/regionWithin.md)
<!-- END GENERATED -->

Whether regions cover the same point set (Mathematica `RegionEqual` parity).

## Details

- Two or more regions of one embedding dimension.
- Piecewise-linear regions compare by exact clipping; balls by centre and radius; other pairs decide numerically with a `1e-8`-of-size zero-distance tolerance.

## Examples

### Basic Examples

```ts
regionEqual(Disk([0, 0], 1), Disk([0, 0], 1)); // => true
```

## See Also

[`regionDisjoint`](regionDisjoint.md), [`regionWithin`](../r-2/regionWithin.md), and [`regionCongruent`](regionCongruent.md).
