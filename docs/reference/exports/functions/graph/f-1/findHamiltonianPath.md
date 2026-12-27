# findHamiltonianPath

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/path-subgraph-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/path-subgraph-search.ts)

**Surfaces:** functions export

**Usage**

```ts
findHamiltonianPath(input: GraphInput, options: HamiltonianPathOptions = {}): number[]
```

**See Also:** [`findIsomorphicSubgraph`](findIsomorphicSubgraph.md) · [`findPath`](findPath.md) · [`findSubgraphIsomorphism`](findSubgraphIsomorphism.md) · [`isIsomorphicSubgraph`](../i-1/isIsomorphicSubgraph.md)
<!-- END GENERATED -->

Hamiltonian path: a path that visits every vertex once.

## Details

- The path is a Hamiltonian cycle of the graph with one extra vertex joined to the possible ends, so the same limits apply: exact up to 19 vertices without a budget, and a bounded search above that.
- `options` fixes the two ends and bounds the search.
- Returns the vertex list, or `[]` when no such path exists.
- Exceeding `maxSteps` throws `RangeError`, which is not the same as a proof that no path exists.

## Examples

### Basic Examples

```ts
findHamiltonianPath(pathGraph(4)); // => [0,1,2,3]
```

## See Also

[`findHamiltonianCycle`](findHamiltonianCycle.md), [`isHamiltonianGraph`](../i-1/isHamiltonianGraph.md), [`findPath`](findPath.md).
