# meanDegreeConnectivity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
meanDegreeConnectivity(input: GraphInput, options: NeighborDegreeOptions = {}): number[]
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md)
<!-- END GENERATED -->

Mean neighbour degree of the vertices of each degree.

## Details

- Returns `m`, where `m[k]` is the mean of [`meanNeighborDegree`](meanNeighborDegree.md) over the vertices of degree `k`, for `k` from `0` to the largest degree.
- A degree that no vertex has reports `0`, so the array length is the largest degree plus one.
- `options` selects the direction and the weights.

## Examples

### Basic Examples

```ts
meanDegreeConnectivity(pathGraph(4)); // => [0,2,1.5]
```

## See Also

[`meanNeighborDegree`](meanNeighborDegree.md), [`graphAssortativity`](../g-1/graphAssortativity.md), [`vertexDegree`](../v-1/vertexDegree.md).
