# nanprod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/nan-aware.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/nan-aware.ts)

**Surfaces:** functions export

**Usage**

```ts
nanprod(x: AxisReductionInput, axis?: AxisArgument | NanAccumulateOptions, options?: NanAccumulateOptions): unknown
```

**See Also:** [`cumulativeProd`](../c-4/cumulativeProd.md) · [`cumulativeSum`](../c-4/cumulativeSum.md) · [`nancumprod`](nancumprod.md) · [`nancumsum`](nancumsum.md) · [`nanmax`](nanmax.md) · [`nanmin`](nanmin.md) · [`nansum`](nansum.md)
<!-- END GENERATED -->

Product with `NaN` counted as 1 (`numpy.nanprod`).

## Details

- The empty product is one, so a slice containing only `NaN` also gives one. A zero among the finite factors still gives a product of zero.

## Examples

### Basic Examples

```ts
nanprod([2, NaN, 3]); // => 6
```

### Scope

```ts
nanprod([NaN, NaN]); // => 1
nanprod([2, NaN, 0]); // => 0
```

## See Also

[`nansum`](nansum.md) counts `NaN` as 0 instead.
