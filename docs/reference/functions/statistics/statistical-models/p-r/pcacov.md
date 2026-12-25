# pcacov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/multivariate-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/multivariate-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
pcacov(VInput: NativeMatrixInput<number[][]>): PcaCovResult
```

**See Also:** [`cmdscale`](../a-c/cmdscale.md) · [`factoran`](../f/factoran.md) · [`mdscale`](../m-o/mdscale.md) · [`nnmf`](../m-o/nnmf.md) · [`pcares`](pcares.md) · [`plsregress`](plsregress.md) · [`ppca`](ppca.md) · [`rotatefactors`](rotatefactors.md)
<!-- END GENERATED -->

Principal components from a covariance matrix.

## Details

- `pcacov(V)` eigendecomposes the square covariance matrix `V` and returns `{ coeff, latent, explained }`: the eigenvector columns (one component per column), the eigenvalues in descending order, and the percentage of variance each explains.

## Examples

### Basic Examples

```ts
const r = pcacov([
  [1, 0],
  [0, 1],
]);
[r.latent, r.explained]; // => [[1, 1], [50, 50]]
```

## See Also

[`pcares`](pcares.md) reconstructs data rather than the covariance, and [`ppca`](ppca.md) adds the likelihood model.
