# graphColoring

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/community-coloring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/community-coloring.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
graphColoring(input: number[][]): number[]
graphColoring(input: VectorMatrix): OutputMatrix
```

**See Also:** [`isIsomorphic`](../i-1/isIsomorphic.md) · [`katzCentrality`](../j-l/katzCentrality.md) · [`louvainCommunities`](../j-l/louvainCommunities.md) · [`maxClique`](../m-o/maxClique.md)
<!-- END GENERATED -->

Greedy proper vertex coloring by the Welsh–Powell heuristic.

## Details

- Vertices are processed in descending degree order, each taking the smallest color index that no colored neighbour uses; ties break by ascending index, so the result is deterministic.
- The coloring is always proper, but the color count is only an upper bound of the chromatic number.
- [`vertexChromaticNumber`](../v-1/vertexChromaticNumber.md) computes the exact number.
- The matrix is read as undirected.

## Examples

### Basic Examples

```ts
const k3 = [
  [0, 1, 1],
  [1, 0, 1],
  [1, 1, 0],
];
graphColoring(k3); // => [0,1,2]
```

## See Also

[`vertexChromaticNumber`](../v-1/vertexChromaticNumber.md), [`edgeChromaticNumber`](../e/edgeChromaticNumber.md), [`chromaticPolynomial`](../c/chromaticPolynomial.md).
