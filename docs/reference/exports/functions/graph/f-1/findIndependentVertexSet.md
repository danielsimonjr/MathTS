# findIndependentVertexSet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/paths-cycles-covers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/paths-cycles-covers.ts)

**Surfaces:** functions export

**Usage**

```ts
findIndependentVertexSet(input: GraphInput, options: CombinatorialSearchOptions = {}): number[]
```

**See Also:** [`allCycles`](../a-b/allCycles.md) · [`allPaths`](../a-b/allPaths.md) · [`canonicalGraph`](../c/canonicalGraph.md) · [`chromaticPolynomial`](../c/chromaticPolynomial.md) · [`findEulerianCycle`](findEulerianCycle.md) · [`findHamiltonianCycle`](findHamiltonianCycle.md) · [`findVertexCover`](findVertexCover.md) · [`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md)
<!-- END GENERATED -->

Find a maximum set of pairwise non-adjacent vertices.

## Details

- Runs an exact branch-and-bound search with greedy coloring bounds on the complement graph, so the answer is a maximum, not a heuristic.
- Returns the vertex indices in ascending order.
- `options.maxSteps` bounds the search.
- The complement relation is [`findVertexCover`](findVertexCover.md): the two sets partition the vertices of a loopless graph.

## Examples

### Basic Examples

```ts
findIndependentVertexSet(cycleGraph(4)); // => [1,3]
```

## See Also

[`findVertexCover`](findVertexCover.md), [`isIndependentVertexSet`](../i-1/isIndependentVertexSet.md), [`maxClique`](../m-o/maxClique.md).
