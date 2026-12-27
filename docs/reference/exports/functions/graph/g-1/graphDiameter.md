# graphDiameter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
graphDiameter(input: GraphInput, options: GraphDiameterOptions = {}): number
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](globalClusteringCoefficient.md) · [`graphAssortativity`](graphAssortativity.md)
<!-- END GENERATED -->

Diameter of a graph: the largest shortest-path distance over all ordered vertex pairs.

## Details

- Reports `0` for a graph of at most one vertex, and `Infinity` when some pair is unreachable.
- `options.directed` and `options.weighted` select how distances are read; weights are used by default.
- [`graphRadius`](graphRadius.md) is the smallest vertex eccentricity and [`graphCenter`](graphCenter.md) collects the vertices that reach it.

## Examples

### Basic Examples

```ts
graphDiameter(pathGraph(4)); // => 3
graphDiameter(cycleGraph(5)); // => 2
```

## See Also

[`graphRadius`](graphRadius.md), [`graphCenter`](graphCenter.md), [`vertexEccentricity`](../v-1/vertexEccentricity.md).
