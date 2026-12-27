# cmdscale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/multivariate-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/multivariate-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
cmdscale(DInput: NativeMatrixInput<number[][]> | ScientificVector, p?: number): CmdScaleResult
```

**See Also:** [`factoran`](../f/factoran.md) · [`mdscale`](../m-o/mdscale.md) · [`nnmf`](../m-o/nnmf.md) · [`pcacov`](../p-r/pcacov.md) · [`pcares`](../p-r/pcares.md) · [`plsregress`](../p-r/plsregress.md) · [`ppca`](../p-r/ppca.md) · [`rotatefactors`](../p-r/rotatefactors.md)
<!-- END GENERATED -->

Classical multidimensional scaling of a distance matrix.

## Details

- `cmdscale(D, p?)` double-centers the dissimilarity matrix `D`, takes the largest `p` (default `min(n - 1, ...)`) positive eigenvalues of the double-centered gram matrix, and reports the point coordinates.
- The result is `{ Y, eigenvalues, maxRelativeError }`: the `n x p` coordinate matrix, the top eigenvalues (their signs tell whether the dissimilarities are Euclidean-embeddable), and the error between the distances of `Y` and the input.

## Examples

### Basic Examples

```ts
const r = cmdscale([
  [0, 1, 2],
  [1, 0, 1],
  [2, 1, 0],
]);
[Math.round(r.Y[0][0]), Math.round(r.Y[2][0])]; // => [1, -1]
```

## See Also

[`mdscale`](../m-o/mdscale.md) optimizes the stress of a non-classical embedding.
