# wattsStrogatzGraphDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/graph-families/random-graph-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/graph-families/random-graph-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
wattsStrogatzGraphDist(n: number, p: number, k?: number): RandomGraphLaw
```

**See Also:** [`priceGraphDist`](../p-q/priceGraphDist.md) · [`spatialGraphDist`](../s/spatialGraphDist.md) · [`uniformGraphDist`](../t-v/uniformGraphDist.md)
<!-- END GENERATED -->

Watts–Strogatz random graph.

## Details

- `n` vertices form a ring, each joined to its `k` nearest neighbours on each side; every far end rewires with probability `p`.

## Examples

### Basic Examples

```ts
wattsStrogatzGraphDist(20, 0.1).meanEdgeCount; // => 40
```

## See Also

[`uniformGraphDist`](../t-v/uniformGraphDist.md), [`priceGraphDist`](../p-q/priceGraphDist.md), [`spatialGraphDist`](../s/spatialGraphDist.md), and [`graphPropertyDist`](../g/graphPropertyDist.md).
