# negloglik

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/likelihood-estimation/profile-likelihood.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/likelihood-estimation/profile-likelihood.ts)

**Surfaces:** functions export

**Usage**

```ts
negloglik(pd: Distribution | FittedDistribution, data?: ArrayLike<number>): number
```

**See Also:** [`proflik`](proflik.md)
<!-- END GENERATED -->

Negative log-likelihood of a fitted distribution, or of any distribution at given data.

## Details

- `negloglik(pd)` reads the value the fit recorded; `negloglik(pd, data)` sums `-logpdf(x)` over the given observations.
- A distribution that was not fitted needs data.

## Examples

### Basic Examples

```ts
const pd = fitdist([1, 2, 3, 4, 5], 'Normal');
negloglik(pd); // => 8.885419495708751
negloglik(normalDist(0, 1), [0]); // => 0.9189385332046727
```

## See Also

[`mle`](mle.md) minimizes this quantity; {mlecov@likelihood-estimation} inverts its Hessian; {proflik@likelihood-estimation} plots it along one parameter.
