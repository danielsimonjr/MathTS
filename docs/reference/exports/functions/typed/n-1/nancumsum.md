# nancumsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/nan-aware.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/nan-aware.ts)

**Surfaces:** functions export

**Usage**

```ts
nancumsum(x: AxisReductionInput, axis?: number | null | NanCumulateOptions, options?: NanCumulateOptions): unknown
```

**See Also:** [`cumulativeProd`](../c-4/cumulativeProd.md) · [`cumulativeSum`](../c-4/cumulativeSum.md) · [`nancumprod`](nancumprod.md) · [`nanmax`](nanmax.md) · [`nanmin`](nanmin.md) · [`nanprod`](nanprod.md) · [`nansum`](nansum.md)
<!-- END GENERATED -->

Cumulative sum with `NaN` counted as 0 (`numpy.nancumsum`); flat data without an axis.

## Details

- A missing value leaves the running total unchanged, so leading missing values give zero. The default scan flattens the input. Supply an axis to start a separate total along each slice.

## Examples

### Basic Examples

```ts
nancumsum([1, NaN, 3]); // => [1, 1, 4]
```

### Options

```ts
nancumsum(
  [
    [1, NaN],
    [2, 3],
  ],
  1
); // => [[1, 1], [2, 5]]
```

## See Also

[`cumulativeSum`](../c-4/cumulativeSum.md) keeps `NaN` flowing through.
