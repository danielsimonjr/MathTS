# maxClique

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/community-coloring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/community-coloring.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
maxClique(adjInput: NativeMatrixInput<number[][]>): number[]
```

**See Also:** [`graphColoring`](../g-1/graphColoring.md) · [`isIsomorphic`](../i-1/isIsomorphic.md) · [`katzCentrality`](../j-l/katzCentrality.md) · [`louvainCommunities`](../j-l/louvainCommunities.md)
<!-- END GENERATED -->

Maximum clique by the Bron–Kerbosch algorithm with pivoting.

## Details

- Explores every maximal clique and keeps the largest, so the answer is exact.
- Returns the vertex indices in ascending order.
- The worst case is exponential, so the search suits small and moderate graphs.
- The matrix is read as undirected.

## Examples

### Basic Examples

```ts
maxClique([
  [0, 1, 1, 1],
  [1, 0, 1, 0],
  [1, 1, 0, 0],
  [1, 0, 0, 0],
]); // => [0,1,2]
```

## See Also

[`findIndependentVertexSet`](../f-1/findIndependentVertexSet.md), [`findKClub`](../f-1/findKClub.md), [`vertexChromaticNumber`](../v-1/vertexChromaticNumber.md).
