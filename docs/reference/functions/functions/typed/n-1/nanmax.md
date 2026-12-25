# nanmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/nan-aware.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/nan-aware.ts)

**Surfaces:** functions export

**Usage**

```ts
nanmax(x: AxisReductionInput, axis?: AxisArgument | NanExtremumOptions, options?: NanExtremumOptions): unknown
```

**See Also:** [`cumulativeProd`](../c-4/cumulativeProd.md) · [`cumulativeSum`](../c-4/cumulativeSum.md) · [`nancumprod`](nancumprod.md) · [`nancumsum`](nancumsum.md) · [`nanmin`](nanmin.md) · [`nanprod`](nanprod.md) · [`nansum`](nansum.md)
<!-- END GENERATED -->

Largest value with `NaN` left out (`numpy.nanmax`).

## Details

- `a` — Array input; a slice holding only `NaN` gives `NaN`.
- `options` — `{ axis, keepdims, where, initial, out }` in the NumPy sense.

## Examples

### Basic Examples

```ts
nanmax([1, NaN, 3]); // => 3
nanmax(
  [
    [1, NaN],
    [3, 2],
  ],
  { axis: 0 }
); // => [3, 2]
```

## See Also

[[`nanmin`](nanmin.md)](nanmin.md) is the small side, [[`maximum`](../m-1/maximum.md)](../m-1/maximum.md) propagates `NaN`.
