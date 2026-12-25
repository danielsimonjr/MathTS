# linkRankCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
function linkRankCentrality(input: GraphInput, options: PageRankOptions = {}): Promise<number[]>;
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md)
<!-- END GENERATED -->

Link-rank centrality: the rate at which a random surfer follows each edge.

## Details

- The value of an edge is the PageRank of its start vertex times the share of that vertex's outgoing weight that the edge carries; for an undirected edge both directions are added.
- The call is asynchronous because `pageRank` is, so it resolves to one value per edge in stored order.
- `options` carries the damping factor and the convergence control of `pageRank`, with a tolerance of `1e-13` and 10,000 iterations by default.
- The weights must be positive.

## Examples

For `cycleGraph(4)` with the default options the awaited result is `[0.25, 0.25, 0.25, 0.25]`: every edge of a symmetric cycle carries the same value. The function is async, so a fenced sample would need to await the call; keep the values in prose.

## See Also

[`hitsCentrality`](../h/hitsCentrality.md), [`katzCentrality`](katzCentrality.md), [`statusCentrality`](../s/statusCentrality.md).
