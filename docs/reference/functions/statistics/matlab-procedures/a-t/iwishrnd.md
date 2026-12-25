# iwishrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/matrix-and-johnson-draws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/matrix-and-johnson-draws.ts)

**Surfaces:** functions export

**Usage**

```ts
iwishrnd(tau: readonly (readonly number[])[], df: number, options?: StreamOptions): number[][]
```

**See Also:** [`johnsrnd`](johnsrnd.md)
<!-- END GENERATED -->

Random matrix from the inverse Wishart distribution.

## Details

- `iwishrnd(tau, df, options?)` draws with the Bartlett factorization; `tau` must be a symmetric positive definite `p x p` scale matrix and `df` finite and above `p - 1`.
- Its inverse has the Wishart distribution with scale `inv(tau)`, and the mean of a draw is `tau / (df - p - 1)`; `seed` or `stream` selects the randomness.

## Examples

### Basic Examples

```ts
const w = iwishrnd(
  [
    [2, 0.5],
    [0.5, 1],
  ],
  6,
  { seed: 1 }
);
w.length; // => 2
w[0][1] === w[1][0]; // => true
```

## See Also

[`covarianceFunction`](../../spatial-statistics/c-s/covarianceFunction.md) builds a covariance kernel instead of one draw.
