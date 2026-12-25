# nanmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/nan-aware.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/nan-aware.ts)

**Surfaces:** functions export

**Usage**

```ts
nanmin(x: AxisReductionInput, axis?: AxisArgument | NanExtremumOptions, options?: NanExtremumOptions): unknown
```

**See Also:** [`cumulativeProd`](../c-4/cumulativeProd.md) · [`cumulativeSum`](../c-4/cumulativeSum.md) · [`nancumprod`](nancumprod.md) · [`nancumsum`](nancumsum.md) · [`nanmax`](nanmax.md) · [`nanprod`](nanprod.md) · [`nansum`](nansum.md)
<!-- END GENERATED -->

Smallest value with `NaN` left out (`numpy.nanmin`).

## Details

- `a` — Array input; the options are those of [`nanmax`](nanmax.md).

## Examples

### Basic Examples

```ts
nanmin([1, NaN, 3]); // => 1
```

## See Also

[[`nanmax`](nanmax.md)](nanmax.md) is the large side.
