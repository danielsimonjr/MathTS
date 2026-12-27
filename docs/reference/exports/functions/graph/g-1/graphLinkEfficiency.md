# graphLinkEfficiency

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
graphLinkEfficiency(input: GraphInput): number
```

**See Also:** [`graphCenter`](graphCenter.md) · [`graphDensity`](graphDensity.md) · [`graphHub`](graphHub.md) · [`graphPeriphery`](graphPeriphery.md) · [`graphRadius`](graphRadius.md) · [`graphReciprocity`](graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md) · [`linkRankCentrality`](../j-l/linkRankCentrality.md)
<!-- END GENERATED -->

Link efficiency of a graph.

## Details

- Computes `1 - meanGraphDistance / edges` on the simplified graph with unweighted distances, so a tight graph with few edges scores high.
- A disconnected graph reports `-Infinity`.
- A graph with fewer than two vertices throws `RangeError`, because the ratio is undefined there.
- A single edge reports `0`, because the mean distance equals the edge count.

## Examples

### Basic Examples

```ts
graphLinkEfficiency(pathGraph(4)); // => 0.4444444444444444
graphLinkEfficiency(cycleGraph(4)); // => 0.6666666666666667
```

## See Also

[`meanGraphDistance`](../m-o/meanGraphDistance.md), [`graphDensity`](graphDensity.md), [`graphDiameter`](graphDiameter.md).
