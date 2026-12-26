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

### Applications

Compare two fixed models on the same measurements. At equal spread, moving the mean closer to these observations lowers the negative log-likelihood.

```ts
const data = [9, 10, 11];
negloglik(normalDist(10, 1), data) < negloglik(normalDist(8, 1), data); // => true
```

## See Also

[`mle`](mle.md) minimizes this quantity; [`mlecov`](mlecov.md) inverts its Hessian; [`proflik`](proflik.md) plots it along one parameter.
