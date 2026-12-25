# findEulerianCycle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/paths-cycles-covers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/paths-cycles-covers.ts)

**Surfaces:** functions export

**Usage**

```ts
findEulerianCycle(input: GraphInput): number[]
```

**See Also:** [`allCycles`](../a-b/allCycles.md) · [`allPaths`](../a-b/allPaths.md) · [`canonicalGraph`](../c/canonicalGraph.md) · [`chromaticPolynomial`](../c/chromaticPolynomial.md) · [`findHamiltonianCycle`](findHamiltonianCycle.md) · [`findIndependentVertexSet`](findIndependentVertexSet.md) · [`findVertexCover`](findVertexCover.md) · [`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md)
<!-- END GENERATED -->

Find a closed trail that traverses every edge exactly once.

## Details

- Uses Hierholzer's linear-time algorithm and reports the vertex sequence with the first vertex repeated at the end.
- Returns an empty array when the graph has no edge or is not Eulerian, so an empty result means "no such cycle" rather than "no edges".
- An undirected graph is Eulerian when every vertex has even degree; a directed graph when every vertex has equal in-degree and out-degree and the edges form one connected component.

## Examples

### Basic Examples

```ts
findEulerianCycle(cycleGraph(3)); // => [0,1,2,0]
findEulerianCycle(pathGraph(3)); // => []
```

## See Also

[`findHamiltonianCycle`](findHamiltonianCycle.md), [`isEulerianGraph`](../i-1/isEulerianGraph.md), [`findPostmanTour`](findPostmanTour.md).
