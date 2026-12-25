# rotatefactors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/multivariate-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/multivariate-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
rotatefactors(AInput: NativeMatrixInput<number[][]>, options?: RotateFactorsOptions): RotateFactorsResult
```

**See Also:** [`cmdscale`](../a-c/cmdscale.md) · [`factoran`](../f/factoran.md) · [`mdscale`](../m-o/mdscale.md) · [`nnmf`](../m-o/nnmf.md) · [`pcacov`](pcacov.md) · [`pcares`](pcares.md) · [`plsregress`](plsregress.md) · [`ppca`](ppca.md)
<!-- END GENERATED -->

Rotates a loadings matrix by an orthogonal or oblique criterion.

## Details

- `rotatefactors(A, options?)` returns `{ B, T, phi }`: the rotated loadings `B`, the rotation transformation `T` that normalizes the loadings before rotation and unnormalize after (`options.Normalize`, default `true`), and the factor correlation matrix `phi` (identity for orthogonal rotations such as `varimax` and `quartimax`; an oblique method such as `promax` can correlate the factors).
- The result also reports the rotation method and its details.

## Examples

### Basic Examples

```ts
const r = rotatefactors([
  [0.8, 0.5],
  [0.6, 0.3],
]);
Math.round(r.T[0][0] * 1e12) / 1e12; // => 0.962621897126
```

## See Also

[`factoran`](../f/factoran.md) is the natural caller of this rotation.
