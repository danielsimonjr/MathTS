# mvksdensity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/smoothed-densities/matlab-kernel-density.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/smoothed-densities/matlab-kernel-density.ts)

**Surfaces:** functions export

**Usage**

```ts
mvksdensity(x: Rows | VectorMatrix, pts: Rows | VectorMatrix, options?: MvksdensityOptions): MvksdensityResult
```

**See Also:** [`ksdensity`](ksdensity.md)
<!-- END GENERATED -->

Multivariate kernel smoothing estimate with a product kernel.

## Details

- `mvksdensity(x, pts, options)` evaluates the estimate of the rows of `x` at each row of `pts`; the result is `{ f, bandwidth }`.
- `function` is `'pdf'` (default), `'cdf'` or `'survivor'`, because the product form needs no inversion.
- `bandwidth` takes one scale per variable, `support` one setting per axis or a shared one, `weights` one weight per row, and `kernel` names the kernel.

## Examples

### Basic Examples

```ts
const m = mvksdensity([[0, 0]], [[0, 0]], { bandwidth: [1, 1] });
m.f; // => [0.15915494309189535]
m.bandwidth; // => [1, 1]
```

## See Also

[`ksdensity`](ksdensity.md) is the univariate form; [`ripleyK`](../../spatial-statistics/c-s/ripleyK.md) measures the second-order structure of the same rows.
