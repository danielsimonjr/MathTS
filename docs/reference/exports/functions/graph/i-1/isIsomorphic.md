# isIsomorphic

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/community-coloring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/community-coloring.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isIsomorphic(graphAInput: NativeMatrixInput<number[][]>, graphBInput: NativeMatrixInput<number[][]>): boolean
```

**See Also:** [`graphColoring`](../g-1/graphColoring.md) · [`katzCentrality`](../j-l/katzCentrality.md) · [`louvainCommunities`](../j-l/louvainCommunities.md) · [`maxClique`](../m-o/maxClique.md)
<!-- END GENERATED -->

Test whether two graphs are isomorphic.

## Details

- The search is sound and complete: a quick reject compares the sorted degree sequences, then the bijection is built vertex by vertex with an edge-consistency check.
- Both inputs are read as directed adjacency matrices.
- The worst case is exponential, so the test suits small and moderate graphs.
- [`isomorphism`](../i-2/isomorphism.md) also returns the mapping.

## Examples

### Basic Examples

```ts
const k3 = [
  [0, 1, 1],
  [1, 0, 1],
  [1, 1, 0],
];
isIsomorphic(k3, k3); // => true
isIsomorphic(k3, pathGraph(3).toAdjacency()); // => false
```

## See Also

[`isomorphism`](../i-2/isomorphism.md), [`isIsomorphicSubgraph`](isIsomorphicSubgraph.md), [`canonicalGraph`](../c/canonicalGraph.md).
