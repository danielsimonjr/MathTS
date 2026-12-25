# degreeCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
degreeCentrality(input: GraphInput, options: DegreeCentralityOptions = {}): number[]
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md) · [`graphDiameter`](../g-1/graphDiameter.md)
<!-- END GENERATED -->

Degree centrality of every vertex.

## Details

- Returns the raw vertex degree, the value Mathematica reports, in vertex order.
- `options.normalized: true` divides each value by `n - 1`, so the array then lies in `[0, 1]`.
- `options.mode` selects `'total'` (default), `'in'` or `'out'` for a directed graph.
- The raw value equals [`vertexDegree`](../v-1/vertexDegree.md); an empty graph returns an empty array.

## Examples

### Basic Examples

```ts
degreeCentrality(starGraph(4)); // => [3,1,1,1]
degreeCentrality(starGraph(4), { normalized: true }); // => [1,0.3333333333333333,0.3333333333333333,0.3333333333333333]
```

## See Also

[`vertexDegree`](../v-1/vertexDegree.md), [`eccentricityCentrality`](../e/eccentricityCentrality.md), [`graphDensity`](../g-1/graphDensity.md).
