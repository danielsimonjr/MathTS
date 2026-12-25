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

- `a` — Array input.
- `q` — Probabilities in `[0, 1]`.

## Examples

### Basic Examples

```ts
nanquantile([1, 2, 3], 0.5); // => 2
```

## See Also

[[`nanpercentile`](nanpercentile.md)](nanpercentile.md) works in percent.
