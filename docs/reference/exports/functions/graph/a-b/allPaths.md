# allPaths

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/paths-cycles-covers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/paths-cycles-covers.ts)

**Surfaces:** functions export

**Usage**

```ts
allPaths(input: GraphInput, source: GraphNodeRef, target: GraphNodeRef, options: AllPathsOptions = {}): number[][]
```

**See Also:** [`allCycles`](allCycles.md) · [`canonicalGraph`](../c/canonicalGraph.md) · [`chromaticPolynomial`](../c/chromaticPolynomial.md) · [`findEulerianCycle`](../f-1/findEulerianCycle.md) · [`findHamiltonianCycle`](../f-1/findHamiltonianCycle.md) · [`findIndependentVertexSet`](../f-1/findIndependentVertexSet.md) · [`findVertexCover`](../f-1/findVertexCover.md) · [`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md)
<!-- END GENERATED -->

Enumerate every simple path between two vertices (MATLAB `allpaths`).

## Details

- Each path is a vertex sequence that starts at `source` and ends at `target`, and visits no vertex twice.
- `options.maxPathLength` bounds the length, and an output cap limits the enumeration.
- A pair that no path joins returns an empty array.

## Examples

### Basic Examples

```ts
allPaths(pathGraph(4), 0, 3); // => [[0,1,2,3]]
```

## See Also

[`allCycles`](allCycles.md), [`findPath`](../f-1/findPath.md), [`shortestPathTree`](../s/shortestPathTree.md).
