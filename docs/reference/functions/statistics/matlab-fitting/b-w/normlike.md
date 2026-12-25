# normlike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/negative-log-likelihoods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/negative-log-likelihoods.ts)

**Surfaces:** functions export

**Usage**

```ts
normlike(params: ArrayLike<number>, data: ArrayLike<number>, options?: LikelihoodOptions): LikelihoodValue
```

**See Also:** [`betalike`](betalike.md) · [`evlike`](evlike.md) · [`explike`](explike.md) · [`gamlike`](gamlike.md) · [`gevlike`](gevlike.md) · [`gplike`](gplike.md) · [`lognlike`](lognlike.md) · [`wbllike`](wbllike.md)
<!-- END GENERATED -->

Negative log-likelihood of the normal law at `[mu, sigma]`.

## Details

- `sigma <= 0` gives NaN; `censoring` (1 for a right-censored value) and `frequency` weight the observations. The second result is the asymptotic variance of the estimate.

## Examples

### Basic Examples

```ts
normlike([0, 1], [0])[0]; // => 0.9189385332046727
```

## See Also

{normfit@matlab-fitting} estimates the same parameters from data.
