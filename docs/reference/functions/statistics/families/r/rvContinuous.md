# rvContinuous

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/derived/rv-continuous.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/derived/rv-continuous.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rvContinuous(spec: RvContinuousSpec): Distribution
```

<!-- END GENERATED -->

Custom continuous distribution from a user-supplied density.

## Details

- `spec` gives at least one of `pdf`, `logpdf` or `cdf`, with an optional `support`.
- Missing functions are derived by quadrature, finite differences or monotone inversion.
- Optional `mean`, `variance`, `skewness`, `kurtosis`, `mode` and `sample` override the derived values.

## Examples

### Basic Examples

```ts
rvContinuous({ pdf: () => 0.5, support: [0, 2] }).mean; // => 1
rvContinuous({ pdf: () => 0.5, support: [0, 2] }).cdf(1); // => 0.5
rvContinuous({ pdf: () => 0.5, support: [0, 2] }).variance; // => 0.3333333333333333
```

## See Also

[`rvDiscrete`](../r/rvDiscrete.md), [`rvHistogram`](../r/rvHistogram.md), [`probabilityDist`](../p-q/probabilityDist.md), and [`transformedDist`](../t-v/transformedDist.md).
