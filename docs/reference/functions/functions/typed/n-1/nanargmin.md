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

- The zero-based index refers to the original positions, including gaps left by `NaN`. Ties select the first smallest value. Without an axis the index refers to the flattened array.
- A slice containing only `NaN` has no valid index and raises a `RangeError`.

## Examples

### Basic Examples

```ts
nanargmin([1, NaN, 3]); // => 0
```

### Scope

Read the column index in each row. The tie in the first row goes to column one.

```ts
nanargmin(
  [
    [NaN, 3, 3],
    [4, NaN, 2],
  ],
  1
); // => [1, 2]
```

## See Also

[`argmin`](../a-1/argmin.md) treats the first `NaN` as the smallest.
