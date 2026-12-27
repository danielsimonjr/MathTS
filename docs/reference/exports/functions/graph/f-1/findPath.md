# findPath

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/path-subgraph-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/path-subgraph-search.ts)

**Surfaces:** functions export

**Usage**

```ts
findPath(input: GraphInput, s: GraphNodeRef, t: GraphNodeRef, options: FindPathOptions = {}): number[][]
```

**See Also:** [`findHamiltonianPath`](findHamiltonianPath.md) · [`findIsomorphicSubgraph`](findIsomorphicSubgraph.md) · [`findSubgraphIsomorphism`](findSubgraphIsomorphism.md) · [`isIsomorphicSubgraph`](../i-1/isIsomorphicSubgraph.md)
<!-- END GENERATED -->

Find paths without a repeated vertex between two vertices.

## Details

- With the default options the call returns one path with the fewest edges.
- `options.minLength` and `options.maxLength` bound the length, and `options.maxPaths` caps the result.
- Edge weights are ignored, so the shortest path has the fewest edges.
- Returns `[]` when no such path exists; [`allPaths`](../a-b/allPaths.md) lists every path instead.

## Examples

### Basic Examples

```ts
findPath(cycleGraph(5), 0, 2); // => [[0,1,2]]
findPath(cycleGraph(5), 0, 2, { minLength: 3 }); // => [[0,4,3,2]]
```

## See Also

[`allPaths`](../a-b/allPaths.md), [`shortestPathTree`](../s/shortestPathTree.md), [`findHamiltonianPath`](findHamiltonianPath.md).
