# proflik

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/likelihood-estimation/profile-likelihood.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/likelihood-estimation/profile-likelihood.ts)

**Surfaces:** functions export

**Usage**

```ts
proflik(pd: FittedDistribution, parameter: number | string, setparam?: number | ArrayLike<number>): ProfileLikelihood
```

**See Also:** [`negloglik`](negloglik.md)
<!-- END GENERATED -->

Profile likelihood of one parameter of a fitted distribution.

## Details

- `proflik(pd, parameter, values)` maximizes the log-likelihood over the other parameters at the fixed values of `parameter`; `parameter` is a name or a 0-based index.
- Without `values`, 21 points cover the 99 % confidence interval of the parameter; the result is `{ ll, param, parameters }`.

## Examples

### Basic Examples

```ts
const pd = fitdist([1, 2, 3, 4, 5], 'Normal');
proflik(pd, 'mu', [2, 3, 4]).ll; // => [-9.841223387693638, -8.827560617423227, -9.841223387693637]
```

## See Also

[`mlecov`](mlecov.md) gives a quadratic approximation of the same information; [`negloglik`](negloglik.md) reads the fit itself; [`paramci`](../../matlab-fitting/b-w/paramci.md) inverts it into intervals.
