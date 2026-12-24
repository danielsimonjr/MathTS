# spatialGraphDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/graph-families/random-graph-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/graph-families/random-graph-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
spatialGraphDist(n: number, r: number, d?: number): SpatialGraphDistribution
```

**See Also:** [`priceGraphDist`](../p-q/priceGraphDist.md) · [`uniformGraphDist`](../t-v/uniformGraphDist.md) · [`wattsStrogatzGraphDist`](../w-z/wattsStrogatzGraphDist.md)
<!-- END GENERATED -->

Spatial (random geometric) graph.

## Details

- `n` uniform points in the unit cube of `d` dimensions are joined when their distance is at most `r`.
- `edgeProbability` is the probability that two given vertices are joined.

## Examples

### Basic Examples

```ts
spatialGraphDist(100, 0.1).edgeProbability; // => 0.02879925986923127
```

## See Also

[`uniformGraphDist`](../t-v/uniformGraphDist.md), [`wattsStrogatzGraphDist`](../w-z/wattsStrogatzGraphDist.md), [`priceGraphDist`](../p-q/priceGraphDist.md), and [`graphPropertyDist`](../g/graphPropertyDist.md).
