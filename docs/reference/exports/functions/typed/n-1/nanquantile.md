# nanquantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/percentiles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/percentiles.ts)

**Surfaces:** functions export

**Usage**

```ts
nanquantile(a: ArrayOpsInput, q: ArrayOpsInput, axis?: AxisArgument | PercentileOptions, options?: PercentileOptions): number | NestedValues<number>
```

**See Also:** [`nanpercentile`](nanpercentile.md) · [`percentile`](../p-1/percentile.md)
<!-- END GENERATED -->

Quantiles with `NaN` left out (`numpy.nanquantile`).

## Details

- The probability `q` ranges from 0 to 1. A probability of 0.5 selects the median of the observed values. Missing entries are excluded before interpolation.

## Examples

### Basic Examples

```ts
nanquantile([1, 2, 3], 0.5); // => 2
```

### Scope

```ts
nanquantile([1, NaN, 3], 0.25); // => 1.5
```

## See Also

[`nanpercentile`](nanpercentile.md) works in percent.
