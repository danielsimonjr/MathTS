# eccentricityCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
eccentricityCentrality(input: GraphInput, options: EccentricityCentralityOptions = {}): number[]
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`edgeBetweennessCentrality`](edgeBetweennessCentrality.md) · [`edgeConnectivity`](edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md) · [`graphDiameter`](../g-1/graphDiameter.md)
<!-- END GENERATED -->

Eccentricity centrality: the reciprocal of each vertex eccentricity.

## Details

- Computes `1 / eccentricity(v)`, where `eccentricity(v)` is the largest shortest-path distance from `v`.
- A disconnected vertex, or a single-vertex graph, reports `0`.
- `options.directed` and `options.weighted` select how the distances are read; distances are unweighted unless asked otherwise.
- [`vertexEccentricity`](../v-1/vertexEccentricity.md) returns the eccentricity itself.

## Examples

### Basic Examples

```ts
eccentricityCentrality(pathGraph(4)); // => [0.3333333333333333,0.5,0.5,0.3333333333333333]
```

## See Also

[`vertexEccentricity`](../v-1/vertexEccentricity.md), [`degreeCentrality`](../d/degreeCentrality.md), [`graphRadius`](../g-1/graphRadius.md).
