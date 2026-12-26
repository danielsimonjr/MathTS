# nancumprod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/nan-aware.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/nan-aware.ts)

**Surfaces:** functions export

**Usage**

```ts
nancumprod(x: AxisReductionInput, axis?: number | null | NanCumulateOptions, options?: NanCumulateOptions): unknown
```

**See Also:** [`cumulativeProd`](../c-4/cumulativeProd.md) · [`cumulativeSum`](../c-4/cumulativeSum.md) · [`nancumsum`](nancumsum.md) · [`nanmax`](nanmax.md) · [`nanmin`](nanmin.md) · [`nanprod`](nanprod.md) · [`nansum`](nansum.md)
<!-- END GENERATED -->

Cumulative product with `NaN` counted as 1 (`numpy.nancumprod`).

## Details

- Each missing value contributes a factor of one. The default scan flattens the input. Supply an axis for separate running products along rows or columns.

## Examples

### Basic Examples

```ts
nancumprod([2, NaN, 3]); // => [2, 2, 6]
```

### Options

```ts
nancumprod(
  [
    [2, NaN],
    [3, 4],
  ],
  0
); // => [[2, 1], [6, 4]]
```

## See Also

[`cumulativeProd`](../c-4/cumulativeProd.md) keeps `NaN` flowing through.
