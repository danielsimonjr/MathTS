# graphHub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
graphHub(input: GraphInput, direction: NeighborDirection = 'all'): number[]
```

**See Also:** [`graphCenter`](graphCenter.md) · [`graphDensity`](graphDensity.md) · [`graphLinkEfficiency`](graphLinkEfficiency.md) · [`graphPeriphery`](graphPeriphery.md) · [`graphRadius`](graphRadius.md) · [`graphReciprocity`](graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md) · [`linkRankCentrality`](../j-l/linkRankCentrality.md)
<!-- END GENERATED -->

The hubs: the vertices of largest degree.

## Details

- Returns the vertex indices in ascending order, read on the underlying simple graph.
- `direction` selects `'in'` or `'out'` for a directed graph and `'all'` by default.
- In a star the center is the only hub; in a regular graph every vertex is a hub.

## Examples

### Basic Examples

```ts
graphHub(starGraph(4)); // => [0]
graphHub(digraph([0, 1], [1, 0]), 'out'); // => [0,1]
```

## See Also

[`degreeCentrality`](../d/degreeCentrality.md), [`graphCenter`](graphCenter.md), [`graphPeriphery`](graphPeriphery.md).
