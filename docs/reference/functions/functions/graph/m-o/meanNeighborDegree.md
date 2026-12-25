# meanNeighborDegree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
meanNeighborDegree(input: GraphInput, options: NeighborDegreeOptions = {}): number[]
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md)
<!-- END GENERATED -->

Mean degree of the neighbours of each vertex.

## Details

- Returns one value per vertex, and `0` for a vertex without neighbours.
- Loops and parallel edges do not count, so the value is read on the underlying simple graph.
- `options` selects the direction and the weights.

## Examples

### Basic Examples

```ts
meanNeighborDegree(pathGraph(4)); // => [2,1.5,1.5,2]
```

## See Also

[`meanDegreeConnectivity`](meanDegreeConnectivity.md), [`neighbors`](neighbors.md), [`vertexDegree`](../v-1/vertexDegree.md).
