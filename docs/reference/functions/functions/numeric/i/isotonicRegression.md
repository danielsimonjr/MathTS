# isotonicRegression

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/isotonic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/isotonic.ts)

**Surfaces:** functions export

**Usage**

```ts
isotonicRegression(y: readonly number[], opts: IsotonicRegressionOptions = {}): IsotonicRegressionResult
```

<!-- END GENERATED -->

Weighted isotonic regression by pool-adjacent-violators (SciPy `isotonic_regression`).

## Details

- `isotonicRegression(y, opts?)` solves `min sum w_i (y_i - x_i)^2` over non-decreasing `x` (non-increasing with `opts.increasing: false`) in O(n) with the pool adjacent violators algorithm.
- The result `{ x, weights, blocks }` lists the fitted values, the merged-block weights and the block start indices (one entry per block, `[0, n]` for a strictly fitting vector).
- `opts.weights` must be strictly positive and the response finite.

## Examples

### Basic Examples

The violator `(5, 1, 3)` merges into one block at the mean 3:

```ts
isotonicRegression([5, 1, 3]); // => { x: [3, 3, 3], weights: [3], blocks: [0, 3] }
```

## See Also

[`LeastSquaresFit`](../l-1/LeastSquaresFit.md) fits general bases, and [`pspline`](../p/pspline.md) smooths without the monotone constraint.
