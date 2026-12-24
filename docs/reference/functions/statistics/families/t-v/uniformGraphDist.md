# uniformGraphDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/graph-families/random-graph-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/graph-families/random-graph-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
uniformGraphDist(n: number, m: number, options?: UniformGraphOptions): UniformGraphDistribution
```

**See Also:** [`priceGraphDist`](../p-q/priceGraphDist.md) · [`spatialGraphDist`](../s/spatialGraphDist.md) · [`wattsStrogatzGraphDist`](../w-z/wattsStrogatzGraphDist.md)
<!-- END GENERATED -->

Uniform random graph: every simple graph on `n` vertices with `m` edges is equally likely.

## Details

- `n` is the number of vertices and `m` the number of edges; `options.directed` draws directed graphs.

## Examples

### Basic Examples

```ts
uniformGraphDist(3, 1).pmf([[0, 2]]); // => 0.3333333333333337
```

## See Also

[`wattsStrogatzGraphDist`](../w-z/wattsStrogatzGraphDist.md), [`priceGraphDist`](../p-q/priceGraphDist.md), [`spatialGraphDist`](../s/spatialGraphDist.md), and [`graphPropertyDist`](../g/graphPropertyDist.md).
