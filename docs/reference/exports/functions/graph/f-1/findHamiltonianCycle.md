# findHamiltonianCycle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/paths-cycles-covers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/paths-cycles-covers.ts)

**Surfaces:** functions export

**Usage**

```ts
findHamiltonianCycle(input: GraphInput, options: HamiltonianOptions = {}): number[]
```

**See Also:** [`allCycles`](../a-b/allCycles.md) · [`allPaths`](../a-b/allPaths.md) · [`canonicalGraph`](../c/canonicalGraph.md) · [`chromaticPolynomial`](../c/chromaticPolynomial.md) · [`findEulerianCycle`](findEulerianCycle.md) · [`findIndependentVertexSet`](findIndependentVertexSet.md) · [`findVertexCover`](findVertexCover.md) · [`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md)
<!-- END GENERATED -->

Find a cycle that visits every vertex exactly once.

## Details

- Uses an exact bitmask dynamic program for up to 20 vertices and an ordered backtracking search with a step budget above that.
- Returns the vertex sequence with the first vertex repeated at the end, or an empty array when no such cycle exists.
- `options.maxSteps` bounds the backtracking search, and `options.directed` selects the reading of a matrix.
- The problem is NP-complete, so a non-empty answer is a witness while an empty answer at the step budget only means the search gave up.

## Examples

### Basic Examples

```ts
findHamiltonianCycle(cycleGraph(4)); // => [0,3,2,1,0]
```

## See Also

[`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md), [`findEulerianCycle`](findEulerianCycle.md), [`findHamiltonianPath`](findHamiltonianPath.md).
