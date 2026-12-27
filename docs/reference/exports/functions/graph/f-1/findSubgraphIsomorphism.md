# findSubgraphIsomorphism

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/path-subgraph-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/path-subgraph-search.ts)

**Surfaces:** functions export

**Usage**

```ts
findSubgraphIsomorphism(pattern: GraphInput, host: GraphInput, options: SubgraphIsomorphismOptions = {}): number[][]
```

**See Also:** [`findHamiltonianPath`](findHamiltonianPath.md) · [`findIsomorphicSubgraph`](findIsomorphicSubgraph.md) · [`findPath`](findPath.md) · [`isIsomorphicSubgraph`](../i-1/isIsomorphicSubgraph.md)
<!-- END GENERATED -->

Find the embeddings of one graph into another.

## Details

- The argument order is Wolfram's: the first graph is the smaller pattern and the second the host that contains a copy, which is the reverse of [`findIsomorphicSubgraph`](findIsomorphicSubgraph.md).
- Returns mappings `m` where vertex `i` of the pattern corresponds to vertex `m[i]` of the host.
- Weights, names and multiplicities are ignored, and a directed and an undirected graph never match.
- `options` selects an induced match, the number of results and the search budget.

## Examples

### Basic Examples

```ts
findSubgraphIsomorphism(cycleGraph(3), completeGraph(4), { maxSolutions: Infinity }).length; // => 24
```

## See Also

[`findIsomorphicSubgraph`](findIsomorphicSubgraph.md), [`isIsomorphicSubgraph`](../i-1/isIsomorphicSubgraph.md), [`isomorphism`](../i-2/isomorphism.md).
