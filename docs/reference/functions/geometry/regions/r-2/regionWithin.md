# regionWithin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/region-queries/region-relations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/region-queries/region-relations.ts)

**Surfaces:** functions export

**Usage**

```ts
regionWithin(outer: RegionInput, inner: RegionInput): boolean
```

**See Also:** [`regionDisjoint`](../r-1/regionDisjoint.md) · [`regionEqual`](../r-1/regionEqual.md) · [`regionHausdorffDistance`](regionHausdorffDistance.md)
<!-- END GENERATED -->

Whether `inner` is a subset of `outer` (Mathematica `RegionWithin[r1, r2]` parity).

## Details

- "r2 is within r1": `regionWithin(outer, inner)`.
- Piecewise-linear regions clip exactly; balls compare centre and radius; other pairs decide numerically.

## Examples

### Basic Examples

```ts
regionWithin(rectangle([0, 0], [2, 2]), rectangle([0.5, 0.5], [1, 1])); // => true
regionWithin(rectangle([0, 0], [1, 1]), rectangle([0.5, 0.5], [2, 2])); // => false
```

## See Also

[`regionDisjoint`](../r-1/regionDisjoint.md), [`regionEqual`](../r-1/regionEqual.md), and [`shellRegion`](../s/shellRegion.md).
