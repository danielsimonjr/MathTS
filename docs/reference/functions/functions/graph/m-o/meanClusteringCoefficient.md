# meanClusteringCoefficient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
meanClusteringCoefficient(input: GraphInput): number
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md)
<!-- END GENERATED -->

Mean of the local clustering coefficients.

## Details

- The mean of the per-vertex values, so a graph without vertices reports `0`.
- [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) reports the share of closed triples of the whole graph instead, so the two values differ on a graph whose vertices have different degrees.
- A complete graph reports `1` under both definitions and a tree reports `0`.

## Examples

### Basic Examples

```ts
meanClusteringCoefficient(completeGraph(4)); // => 1
meanClusteringCoefficient(pathGraph(4)); // => 0
```

## See Also

[`localClusteringCoefficient`](../j-l/localClusteringCoefficient.md), [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md), [`graphDensity`](../g-1/graphDensity.md).
