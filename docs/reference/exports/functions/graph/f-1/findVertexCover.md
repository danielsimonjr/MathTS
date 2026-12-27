# findVertexCover

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/paths-cycles-covers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/paths-cycles-covers.ts)

**Surfaces:** functions export

**Usage**

```ts
findVertexCover(input: GraphInput, options: CombinatorialSearchOptions = {}): number[]
```

**See Also:** [`allCycles`](../a-b/allCycles.md) · [`allPaths`](../a-b/allPaths.md) · [`canonicalGraph`](../c/canonicalGraph.md) · [`chromaticPolynomial`](../c/chromaticPolynomial.md) · [`findEulerianCycle`](findEulerianCycle.md) · [`findHamiltonianCycle`](findHamiltonianCycle.md) · [`findIndependentVertexSet`](findIndependentVertexSet.md) · [`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md)
<!-- END GENERATED -->

Find a minimum set of vertices that touches every edge.

## Details

- A vertex with a self-loop is always in the cover; on the loopless part the cover is the complement of a maximum independent set, by Gallai's theorem.
- Returns the vertex indices in ascending order.
- `options.maxSteps` bounds the search.
- The result and [`findIndependentVertexSet`](findIndependentVertexSet.md) partition the vertices.

## Examples

### Basic Examples

```ts
findVertexCover(cycleGraph(4)); // => [0,2]
```

## See Also

[`findIndependentVertexSet`](findIndependentVertexSet.md), [`isVertexCover`](../i-2/isVertexCover.md), [`findEdgeCover`](findEdgeCover.md).
