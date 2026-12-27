# graphPeriphery

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
graphPeriphery(input: GraphInput, options: GraphDistanceOptions = {}): number[]
```

**See Also:** [`graphCenter`](graphCenter.md) · [`graphDensity`](graphDensity.md) · [`graphHub`](graphHub.md) · [`graphLinkEfficiency`](graphLinkEfficiency.md) · [`graphRadius`](graphRadius.md) · [`graphReciprocity`](graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md) · [`linkRankCentrality`](../j-l/linkRankCentrality.md)
<!-- END GENERATED -->

The periphery: the vertices with the largest eccentricity.

## Details

- Returns the vertex indices in ascending order.
- The periphery of a path is its two ends; the periphery of a cycle is every vertex.
- For a disconnected undirected graph every vertex has infinite eccentricity, so the whole vertex set is returned.
- `options.directed` and `options.weighted` select how the distances are read.

## Examples

### Basic Examples

```ts
graphPeriphery(pathGraph(5)); // => [0,4]
```

## See Also

[`graphCenter`](graphCenter.md), [`graphRadius`](graphRadius.md), [`graphDiameter`](graphDiameter.md).
