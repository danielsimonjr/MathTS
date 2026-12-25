# nanargmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/index-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/index-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
nanargmin(a: ArrayOpsInput, axis?: number | null | ArgExtremumOptions, options?: ArgExtremumOptions): number | NestedValues<number>
```

**See Also:** [`argmax`](../a-1/argmax.md) · [`argmin`](../a-1/argmin.md) · [`countNonzero`](../c-4/countNonzero.md) · [`nanargmax`](nanargmax.md)
<!-- END GENERATED -->

Index of the smallest value with `NaN` ignored (`numpy.nanargmin`).

## Details

- `a` — Array input.

## Examples

### Basic Examples

```ts
nanargmin([1, NaN, 3]); // => 0
```

## See Also

[[`argmin`](../a-1/argmin.md)](../a-1/argmin.md) treats the first `NaN` as the smallest.
