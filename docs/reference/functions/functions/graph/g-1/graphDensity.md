# graphDensity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
graphDensity(input: GraphInput): number
```

**See Also:** [`graphCenter`](graphCenter.md) · [`graphHub`](graphHub.md) · [`graphLinkEfficiency`](graphLinkEfficiency.md) · [`graphPeriphery`](graphPeriphery.md) · [`graphRadius`](graphRadius.md) · [`graphReciprocity`](graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md) · [`linkRankCentrality`](../j-l/linkRankCentrality.md)
<!-- END GENERATED -->

Density: the share of vertex pairs that an edge joins.

## Details

- Computes `2m / (n (n - 1))` for an undirected graph, where `m` counts the edges of the underlying simple graph, and `m / (n (n - 1))` for a directed graph.
- A complete graph reports `1` and a path reports `2 / n`.
- Parallel edges and self-loops do not raise the value, because the count is over distinct pairs.
- A graph with fewer than two vertices reports `0`.

## Examples

### Basic Examples

```ts
graphDensity(completeGraph(4)); // => 1
graphDensity(pathGraph(4)); // => 0.5
```

### Scope

A directed graph counts each ordered pair, so a two-cycle is complete:

```ts
graphDensity(digraph([0, 1], [1, 0])); // => 1
```

## See Also

[`degreeCentrality`](../d/degreeCentrality.md), [`graphAssortativity`](graphAssortativity.md), [`edgeCount`](../e/edgeCount.md).
