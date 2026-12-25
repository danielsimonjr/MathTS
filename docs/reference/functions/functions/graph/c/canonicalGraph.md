# canonicalGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/paths-cycles-covers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/paths-cycles-covers.ts)

**Surfaces:** functions export

**Usage**

```ts
canonicalGraph(input: GraphInput, options: CanonicalGraphOptions = {}): Graph
```

**See Also:** [`allCycles`](../a-b/allCycles.md) · [`allPaths`](../a-b/allPaths.md) · [`chromaticPolynomial`](chromaticPolynomial.md) · [`findEulerianCycle`](../f-1/findEulerianCycle.md) · [`findHamiltonianCycle`](../f-1/findHamiltonianCycle.md) · [`findIndependentVertexSet`](../f-1/findIndependentVertexSet.md) · [`findVertexCover`](../f-1/findVertexCover.md) · [`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md)
<!-- END GENERATED -->

Compute a canonical form of a graph, so isomorphic graphs render the same adjacency.

## Details

- Two isomorphic unweighted graphs produce byte-identical canonical adjacency matrices.
- The search refines an equitable partition and individualizes vertices with prefix pruning; `options.maxSearchNodes` caps the search.
- A graph of at most one vertex is returned as a copy.
- The result is isomorphic to the input, so its vertex count and edge count are unchanged.

## Examples

### Basic Examples

```ts
const a = canonicalGraph(pathGraph(3));
const b = canonicalGraph(starGraph(3));
JSON.stringify(a.toAdjacency()) === JSON.stringify(b.toAdjacency()); // => true
```

## See Also

[`isIsomorphic`](../i-1/isIsomorphic.md), [`isomorphism`](../i-2/isomorphism.md), [`graphAutomorphismGroup`](../g-1/graphAutomorphismGroup.md).
