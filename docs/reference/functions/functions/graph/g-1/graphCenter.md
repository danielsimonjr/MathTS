# graphCenter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
graphCenter(input: GraphInput, options: GraphDistanceOptions = {}): number[]
```

**See Also:** [`graphDensity`](graphDensity.md) · [`graphHub`](graphHub.md) · [`graphLinkEfficiency`](graphLinkEfficiency.md) · [`graphPeriphery`](graphPeriphery.md) · [`graphRadius`](graphRadius.md) · [`graphReciprocity`](graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md) · [`linkRankCentrality`](../j-l/linkRankCentrality.md)
<!-- END GENERATED -->

The center: the vertices with the smallest eccentricity.

## Details

- Returns the vertex indices in ascending order.
- A connected graph has at least one center vertex; the center of a path is its middle vertex or its two middle vertices.
- For a disconnected undirected graph every vertex has infinite eccentricity, so the whole vertex set is returned.
- `options.directed` and `options.weighted` select how the distances are read.

## Examples

### Basic Examples

```ts
graphCenter(pathGraph(5)); // => [2]
graphCenter(cycleGraph(5)); // => [0,1,2,3,4]
```

## See Also

[`graphRadius`](graphRadius.md), [`graphPeriphery`](graphPeriphery.md), [`vertexEccentricity`](../v-1/vertexEccentricity.md).
