# pearsinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/pearson-and-mathcad.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/pearson-and-mathcad.ts)

**Surfaces:** functions export

**Usage**

```ts
pearsinv(p: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`pgeom`](pgeom.md) · [`qgeom`](qgeom.md) · [`rcauchy`](../r-w/rcauchy.md) · [`rgeom`](../r-w/rgeom.md) · [`rlogis`](../r-w/rlogis.md)
<!-- END GENERATED -->

Quantile of the Pearson system: `pearsinv(p, mu, sigma, skew, kurt)`.

## Details

- `kurt` is the kurtosis (3 for the normal law) above `skew^2 + 1`; outside the parameter space the result is NaN.

## Examples

### Basic Examples

```ts
pearsinv(0.975, 0, 1, 0, 3); // => 1.9599639845400538
```

## See Also

{pearscdf@named-distributions} is the forward form.
