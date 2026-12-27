# paramci

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-fitting/parameter-limits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-fitting/parameter-limits.ts)

**Surfaces:** functions export

**Usage**

```ts
paramci(pd: FittedDistribution, options?: ParamciOptions): [number[], number[]]
```

<!-- END GENERATED -->

Confidence limits of the parameters of a fitted distribution.

## Details

- `type` picks the kind of limit: 'exact' (from the law of the estimate; the normal, lognormal, half-normal, Poisson and binomial families have them for complete data, the exponential and Rayleigh families always), 'wald' (the estimate plus a multiple of its standard error, with `logFlag` per parameter) or 'lr' (the profile-likelihood values `chi2inv(1 - alpha, 1) / 2` below the maximum).
- The default is 'exact' where the family has it, then 'wald'; `parameter` selects one parameter, `alpha` (default 0.05) the level.

## Examples

### Basic Examples

```ts
const pd = fitdist([1, 2, 3, 4, 5], 'Normal');
paramci(pd); // => [[1.0367568385224415, 0.9473126706752236], [4.963243161477559, 4.543490393448267]]
paramci(pd, { parameter: 'mu', type: 'lr' }); // => [[1.4794211542973588], [4.520578845702628]]
```

## See Also

[`proflik`](../../likelihood-estimation/m-p/proflik.md) draws the same profile; [`bootci`](bootci.md) resamples instead.
