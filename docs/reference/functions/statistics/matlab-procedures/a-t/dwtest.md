# dwtest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/durbin-watson-test.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/durbin-watson-test.ts)

**Surfaces:** functions export

**Usage**

```ts
dwtest(residuals: ArrayLike<number> | VectorMatrix, X: NativeMatrixInput<readonly (readonly number[])[]>, options?: DwtestOptions): DwtestResult
```

<!-- END GENERATED -->

Durbin-Watson test of serial correlation of regression residuals.

## Details

- `dwtest(residuals, X, options)` needs the design matrix `X` (more residuals than columns); `method` is 'exact' (default below 400 residuals, the exact null of the quadratic-form statistic for `X`) or 'approximate' (the normal approximation with the exact mean and variance).
- `tail` is 'both' (default), 'left' or 'right', `alpha` (default 0.05) the level.

## Examples

### Basic Examples

```ts
dwtest([1, -1, 1, -1, 1, -1], [[1], [1], [1], [1], [1], [1]], { tail: 'left' }).pValue; // => 0.01901984485556102
dwtest([1, -1, 1, -1, 1, -1], [[1], [1], [1], [1], [1], [1]], { tail: 'left' }).statistic; // => 3.3333333333333335
```

## See Also

[`vartest`](../../matlab-inference/k-z/vartest.md) is the variance test; [`kstest`](../../matlab-inference/k-z/kstest.md) tests a distribution instead.
