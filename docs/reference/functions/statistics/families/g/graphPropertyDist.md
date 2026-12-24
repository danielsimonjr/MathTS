# graphPropertyDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/graph-property.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/graph-property.ts)

**Surfaces:** functions export

**Usage**

```ts
graphPropertyDist(property: GraphPropertyName | ((graph: SampledGraph) => number | boolean), model: RandomGraphModel, options?: GraphPropertyOptions): GraphPropertyDistribution
```

<!-- END GENERATED -->

Distribution of a numeric property of a random graph.

## Details

- `property` is a named property (for example `'connected'`) or a function of the graph.
- `model` is `{ vertices, p }`, `{ vertices, edges }`, or a graph sampler.
- The degree and edge count have closed forms; other properties are exact by enumeration or an estimate from `samples` graphs.

## Examples

### Basic Examples

```ts
graphPropertyDist('connected', { vertices: 3, p: 0.5 }).pmf(1); // => 0.5
```

## See Also

[`uniformGraphDist`](../t-v/uniformGraphDist.md), [`wattsStrogatzGraphDist`](../w-z/wattsStrogatzGraphDist.md), [`binomialDist`](../a-b/binomialDist.md), and [`empiricalDist`](../e-f/empiricalDist.md).
