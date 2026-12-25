# nansum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/nan-aware.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/nan-aware.ts)

**Surfaces:** functions export

**Usage**

```ts
nansum(x: AxisReductionInput, axis?: AxisArgument | NanAccumulateOptions, options?: NanAccumulateOptions): unknown
```

**See Also:** [`cumulativeProd`](../c-4/cumulativeProd.md) · [`cumulativeSum`](../c-4/cumulativeSum.md) · [`nancumprod`](nancumprod.md) · [`nancumsum`](nancumsum.md) · [`nanmax`](nanmax.md) · [`nanmin`](nanmin.md) · [`nanprod`](nanprod.md)
<!-- END GENERATED -->

Sum with `NaN` counted as 0 (`numpy.nansum`).

## Details

- `a` — Array input; an empty or all-`NaN` slice gives 0.
- `options` — `{ axis, keepdims, where, initial, dtype, out }`.

## Examples

### Basic Examples

```ts
nansum([1, NaN, 3]); // => 4
```

## See Also

[[`nanprod`](nanprod.md)](nanprod.md) counts `NaN` as 1 instead.
