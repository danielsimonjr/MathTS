# katzCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/community-coloring.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/community-coloring.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
katzCentrality(input: number[][], alpha: number, beta?: number): number[]
katzCentrality(input: VectorMatrix, alpha: number, beta?: number): OutputMatrix
```

**See Also:** [`graphColoring`](../g-1/graphColoring.md) · [`isIsomorphic`](../i-1/isIsomorphic.md) · [`louvainCommunities`](louvainCommunities.md) · [`maxClique`](../m-o/maxClique.md)
<!-- END GENERATED -->

Katz centrality: `x = alpha A^T x + beta`, normalized to unit length.

## Details

- Solves the linear system directly and normalizes so that `sign(sum(x)) * ||x||_2 = 1`, matching `networkx.katz_centrality_numpy`.
- The transpose is used, so a directed graph measures the in-edges; a symmetric matrix is unchanged by it.
- `alpha` must be below `1 / λ_max` of the adjacency matrix; an ill-conditioned or singular system throws.
- `beta` defaults to `1` and is added at every vertex.

## Examples

### Basic Examples

```ts
const k3 = [
  [0, 1, 1],
  [1, 0, 1],
  [1, 1, 0],
];
katzCentrality(k3, 0.1); // => [0.5773502691896257,0.5773502691896257,0.5773502691896258]
```

### Scope

```ts
katzCentrality(pathGraph(3).toAdjacency(), 0.1); // => [0.5598852584152163,0.6107839182711451,0.5598852584152162]
```

## See Also

[`statusCentrality`](../s/statusCentrality.md), [`hitsCentrality`](../h/hitsCentrality.md), [`closenessCentrality`](../c/closenessCentrality.md).
