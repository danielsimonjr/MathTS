# priceGraphDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/graph-families/random-graph-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/graph-families/random-graph-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
priceGraphDist(n: number, k: number, a: number): RandomGraphLaw
```

**See Also:** [`spatialGraphDist`](../s/spatialGraphDist.md) · [`uniformGraphDist`](../t-v/uniformGraphDist.md) · [`wattsStrogatzGraphDist`](../w-z/wattsStrogatzGraphDist.md)
<!-- END GENERATED -->

Price random graph, the model of a citation network.

## Details

- Each new vertex sends `k` edges to older vertices, chosen with probability proportional to in-degree plus `a`.

## Examples

### Basic Examples

```ts
priceGraphDist(5, 1, 1).meanEdgeCount; // => 4
```

## See Also

[`wattsStrogatzGraphDist`](../w-z/wattsStrogatzGraphDist.md), [`uniformGraphDist`](../t-v/uniformGraphDist.md), [`spatialGraphDist`](../s/spatialGraphDist.md), and [`graphPropertyDist`](../g/graphPropertyDist.md).
