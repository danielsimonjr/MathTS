# cumulativeProd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/nan-aware.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/nan-aware.ts)

**Surfaces:** functions export

**Usage**

```ts
cumulativeProd(x: AxisReductionInput, options?: NanCumulateOptions): unknown
```

**See Also:** [`cumulativeSum`](cumulativeSum.md) · [`nancumprod`](../n-1/nancumprod.md) · [`nancumsum`](../n-1/nancumsum.md) · [`nanmax`](../n-1/nanmax.md) · [`nanmin`](../n-1/nanmin.md) · [`nanprod`](../n-1/nanprod.md) · [`nansum`](../n-1/nansum.md)
<!-- END GENERATED -->

Cumulative product in the array API layout (`numpy.cumulative_prod`).

## Details

- `x` — Array input.
- `options` — `{ axis, includeInitial }`; `includeInitial: true` puts a 1 in front of each line.

## Examples

### Basic Examples

```ts
cumulativeProd([2, 3, 4]); // => [2, 6, 24]
```

## See Also

[`cumulativeSum`](cumulativeSum.md) adds instead.
