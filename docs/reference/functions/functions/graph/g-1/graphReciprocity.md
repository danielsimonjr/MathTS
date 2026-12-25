# graphReciprocity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
graphReciprocity(input: GraphInput): number
```

**See Also:** [`graphCenter`](graphCenter.md) · [`graphDensity`](graphDensity.md) · [`graphHub`](graphHub.md) · [`graphLinkEfficiency`](graphLinkEfficiency.md) · [`graphPeriphery`](graphPeriphery.md) · [`graphRadius`](graphRadius.md) · [`hitsCentrality`](../h/hitsCentrality.md) · [`linkRankCentrality`](../j-l/linkRankCentrality.md)
<!-- END GENERATED -->

Reciprocity: the share of directed edges whose opposite edge also exists.

## Details

- Reports a number in `[0, 1]`; loops and parallel edges do not count.
- An undirected graph reports `1`, because every edge runs both ways.
- A directed graph without a mutual pair reports `0`.

## Examples

### Basic Examples

```ts
graphReciprocity(cycleGraph(4)); // => 1
graphReciprocity(digraph([0, 1], [1, 2])); // => 0
graphReciprocity(digraph([0, 1], [1, 0])); // => 1
```

## See Also

[`graphAssortativity`](graphAssortativity.md), [`isDirectedGraph`](../i-1/isDirectedGraph.md), [`degreeCentrality`](../d/degreeCentrality.md).
