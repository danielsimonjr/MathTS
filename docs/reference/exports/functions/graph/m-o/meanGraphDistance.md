# meanGraphDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
meanGraphDistance(input: GraphInput, options: GraphDistanceOptions = {}): number
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md)
<!-- END GENERATED -->

Mean shortest-path distance over all ordered pairs of distinct vertices.

## Details

- Reports `Infinity` when a pair is unreachable, and `0` with fewer than two vertices.
- The mean is over ordered pairs, so a directed graph can report a different value from its underlying undirected graph.
- `options.directed` and `options.weighted` select how the distances are read.

## Examples

### Basic Examples

```ts
meanGraphDistance(pathGraph(4)); // => 1.6666666666666667
meanGraphDistance(cycleGraph(4)); // => 1.3333333333333333
```

## See Also

[`graphDiameter`](../g-1/graphDiameter.md), [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md), [`graphRadius`](../g-1/graphRadius.md).
