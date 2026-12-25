# mdscale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/multivariate-decomposition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/multivariate-decomposition.ts)

**Surfaces:** functions export

**Usage**

```ts
mdscale(DInput: NativeMatrixInput<number[][]> | ScientificVector, p: number, options?: MdScaleOptions): MdScaleResult
```

**See Also:** [`cmdscale`](../a-c/cmdscale.md) · [`factoran`](../f/factoran.md) · [`nnmf`](nnmf.md) · [`pcacov`](../p-r/pcacov.md) · [`pcares`](../p-r/pcares.md) · [`plsregress`](../p-r/plsregress.md) · [`ppca`](../p-r/ppca.md) · [`rotatefactors`](../p-r/rotatefactors.md)
<!-- END GENERATED -->

Stress-optimized multidimensional scaling.

## Details

- `mdscale(D, p, options?)` embeds the dissimilarity matrix `D` in `p` dimensions by minimizing a stress criterion (raw, `normalized` or `strain`, over `options.Dissimilarity`), returning `{ Y, stress, disparities, iterations, converged }`.
- `Y` is the `n x p` coordinate matrix and `disparities` the monotone- or metric-adjusted target distances the stress compares against.

## Examples

### Basic Examples

```ts
const r = mdscale(
  [
    [0, 1, 2],
    [1, 0, 1],
    [2, 1, 0],
  ],
  1
);
[Math.round(r.Y[0][0]), r.converged]; // => [1, true]
```

## See Also

[`cmdscale`](../a-c/cmdscale.md) is the closed-form classical scaling.
