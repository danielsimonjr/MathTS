# cumulativeSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/nan-aware.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/nan-aware.ts)

**Surfaces:** functions export

**Usage**

```ts
cumulativeSum(x: AxisReductionInput, options?: NanCumulateOptions): unknown
```

**See Also:** [`cumulativeProd`](cumulativeProd.md) · [`nancumprod`](../n-1/nancumprod.md) · [`nancumsum`](../n-1/nancumsum.md) · [`nanmax`](../n-1/nanmax.md) · [`nanmin`](../n-1/nanmin.md) · [`nanprod`](../n-1/nanprod.md) · [`nansum`](../n-1/nansum.md)
<!-- END GENERATED -->

Cumulative sum in the array API layout (`numpy.cumulative_sum`).

## Details

- `x` — Array input.
- `options` — `{ axis, includeInitial }`; for a vector the axis defaults to the only one, and other ranks require an explicit axis. `includeInitial: true` puts a 0 in front of each line.

## Examples

### Basic Examples

```ts
cumulativeSum([1, 2, 3]); // => [1, 3, 6]
```

## See Also

[`cumulativeProd`](cumulativeProd.md) multiplies instead.
