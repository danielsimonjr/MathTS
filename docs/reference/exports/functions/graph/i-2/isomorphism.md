# isomorphism

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/structural-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/structural-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
isomorphism(g1Input: GraphInput, g2Input: GraphInput): number[]
```

**See Also:** [`condensation`](../c/condensation.md) · [`connectedGraphComponents`](../c/connectedGraphComponents.md) · [`degreeCentrality`](../d/degreeCentrality.md) · [`eccentricityCentrality`](../e/eccentricityCentrality.md) · [`edgeBetweennessCentrality`](../e/edgeBetweennessCentrality.md) · [`edgeConnectivity`](../e/edgeConnectivity.md) · [`globalClusteringCoefficient`](../g-1/globalClusteringCoefficient.md) · [`graphAssortativity`](../g-1/graphAssortativity.md)
<!-- END GENERATED -->

Find a vertex permutation that maps one graph onto another (MATLAB `isomorphism`).

## Details

- Returns a permutation `p` where vertex `i` of the first graph corresponds to vertex `p[i]` of the second.
- Returns an empty array when the two graphs are not isomorphic, or when their vertex counts differ.
- The test reads the adjacency structure, so vertex names and annotations do not affect the answer.
- [`reorderNodes`](../p-r/reorderNodes.md) applies a permutation to a graph; [`isIsomorphic`](../i-1/isIsomorphic.md) only answers the question.

## Examples

### Basic Examples

```ts
isomorphism(cycleGraph(4), cycleGraph(4)); // => [0,1,2,3]
isomorphism(cycleGraph(4), graph([0, 1], [1, 0])); // => []
```

## See Also

[`isIsomorphic`](../i-1/isIsomorphic.md), [`reorderNodes`](../p-r/reorderNodes.md), [`graphAutomorphismGroup`](../g-1/graphAutomorphismGroup.md).
