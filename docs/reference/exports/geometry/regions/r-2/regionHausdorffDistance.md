# regionHausdorffDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-relations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-relations.ts)

**Surfaces:** functions export

**Usage**

```ts
regionHausdorffDistance(a: RegionInput, b: RegionInput): number
```

**See Also:** [`regionDisjoint`](../r-1/regionDisjoint.md) · [`regionEqual`](../r-1/regionEqual.md) · [`regionWithin`](regionWithin.md)
<!-- END GENERATED -->

Hausdorff distance between two regions (Mathematica `RegionHausdorffDistance` parity).

## Details

- `sup over a of inf over b of dist(a, b)` — the largest point-to-region gap between the two sets.
- Piecewise-linear pairs clip exactly; curved pairs search numerically with the shared tolerance.

## Examples

### Basic Examples

```ts
regionHausdorffDistance(rectangle([0, 0], [1, 1]), rectangle([0, 0], [1, 1])); // => 0
regionHausdorffDistance(Disk([0, 0], 1), Disk([0.5, 0], 1)); // => 0.5
```

## See Also

[`regionDisjoint`](../r-1/regionDisjoint.md), [`regionWithin`](regionWithin.md), and [`regionEqual`](../r-1/regionEqual.md).
