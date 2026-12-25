# nanpercentile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/percentiles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/percentiles.ts)

**Surfaces:** functions export

**Usage**

```ts
nanpercentile(a: ArrayOpsInput, q: ArrayOpsInput, axis?: AxisArgument | PercentileOptions, options?: PercentileOptions): number | NestedValues<number>
```

**See Also:** [`nanquantile`](nanquantile.md) · [`percentile`](../p-1/percentile.md)
<!-- END GENERATED -->

Percentiles with `NaN` left out (`numpy.nanpercentile`).

## Details

- `a` — Array input; an all-`NaN` slice gives `NaN`.

## Examples

### Basic Examples

```ts
nanpercentile([1, NaN, 3], 50); // => 2
```

## See Also

[[`percentile`](../p-1/percentile.md)](../p-1/percentile.md) keeps `NaN`.
