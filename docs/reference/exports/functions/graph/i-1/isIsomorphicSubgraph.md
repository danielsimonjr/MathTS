# isIsomorphicSubgraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/path-subgraph-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/path-subgraph-search.ts)

**Surfaces:** functions export

**Usage**

```ts
isIsomorphicSubgraph(pattern: GraphInput, host: GraphInput, options: Omit<SubgraphIsomorphismOptions, 'maxSolutions'> = {}): boolean
```

**See Also:** [`findHamiltonianPath`](../f-1/findHamiltonianPath.md) · [`findIsomorphicSubgraph`](../f-1/findIsomorphicSubgraph.md) · [`findPath`](../f-1/findPath.md) · [`findSubgraphIsomorphism`](../f-1/findSubgraphIsomorphism.md)
<!-- END GENERATED -->

Test whether the first graph is isomorphic to a subgraph of the second.

## Details

- The first argument is the pattern and the second the host, as in [`findSubgraphIsomorphism`](../f-1/findSubgraphIsomorphism.md).
- `options` selects an induced match and the search budget.
- Reports `true` when an embedding exists, so a `false` at the step budget only means the search gave up.
- Exceeding `maxSteps` throws `RangeError`.

## Examples

### Basic Examples

```ts
isIsomorphicSubgraph(cycleGraph(3), completeGraph(4)); // => true
isIsomorphicSubgraph(cycleGraph(5), completeGraph(4)); // => false
```

## See Also

[`findSubgraphIsomorphism`](../f-1/findSubgraphIsomorphism.md), [`findIsomorphicSubgraph`](../f-1/findIsomorphicSubgraph.md), [`isomorphism`](../i-2/isomorphism.md).
