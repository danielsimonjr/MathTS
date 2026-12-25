# mlecov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/likelihood-estimation/custom-likelihood.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/likelihood-estimation/custom-likelihood.ts)

**Surfaces:** functions export

**Usage**

```ts
mlecov(params: number | ArrayLike<number>, data: ArrayLike<number>, model: LikelihoodModel): number[][]
```

**See Also:** [`mle`](mle.md)
<!-- END GENERATED -->

Asymptotic covariance of maximum likelihood estimates: the inverse of the Hessian of the negative log-likelihood.

## Details

- `mlecov(params, data, model)` inverts the numeric Hessian of the negative log-likelihood at `params`; `model` takes `pdf`, `logpdf` or `nloglf`, with censoring and frequency options.
- Entries are NaN when the Hessian of the negative log-likelihood is not positive definite.

## Examples

### Basic Examples

```ts
mlecov([0.5], [1, 2, 3], { logpdf: (x, r) => Math.log(r) - r * x }); // => [[0.08333333333320407]]
```

## See Also

{mle@likelihood-estimation} estimates first; [`mlecov`](mlecov.md) needs the estimates that {mle@likelihood-estimation} returns.
