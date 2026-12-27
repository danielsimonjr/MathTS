# findIsomorphicSubgraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/path-subgraph-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/path-subgraph-search.ts)

**Surfaces:** functions export

**Usage**

```ts
findIsomorphicSubgraph(host: GraphInput, pattern: GraphInput, options: SubgraphIsomorphismOptions = {}): Graph[]
```

**See Also:** [`findHamiltonianPath`](findHamiltonianPath.md) · [`findPath`](findPath.md) · [`findSubgraphIsomorphism`](findSubgraphIsomorphism.md) · [`isIsomorphicSubgraph`](../i-1/isIsomorphicSubgraph.md)
<!-- END GENERATED -->

Find the subgraphs of a host graph that are isomorphic to a pattern.

## Details

- Two results never share their vertices and edges, so one subgraph with many symmetries counts once.
- A returned subgraph keeps the host vertex names and attributes, in ascending host order, and each vertex records its host index in `attributes.hostVertex`.
- `options` selects an induced match, the number of results and the search budget.
- `options.maxSteps` bounds the search, and exceeding it throws `RangeError`.

## Examples

### Basic Examples

```ts
findIsomorphicSubgraph(completeGraph(4), cycleGraph(3)).length; // => 1
```

## See Also

[`findSubgraphIsomorphism`](findSubgraphIsomorphism.md), [`isIsomorphicSubgraph`](../i-1/isIsomorphicSubgraph.md), [`isomorphism`](../i-2/isomorphism.md).
