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

- Specify a percentile between 0 and 100. The calculation excludes missing observations before interpolation. A slice containing only `NaN` gives `NaN`.

## Examples

### Basic Examples

```ts
nanpercentile([1, NaN, 3], 50); // => 2
```

### Scope

```ts
nanpercentile([1, NaN, 3], 25); // => 1.5
```

## See Also

[`percentile`](../p-1/percentile.md) keeps `NaN`.
