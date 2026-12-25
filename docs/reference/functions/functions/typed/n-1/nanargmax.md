# nanargmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/index-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/index-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
nanargmax(a: ArrayOpsInput, axis?: number | null | ArgExtremumOptions, options?: ArgExtremumOptions): number | NestedValues<number>
```

**See Also:** [`argmax`](../a-1/argmax.md) · [`argmin`](../a-1/argmin.md) · [`countNonzero`](../c-4/countNonzero.md) · [`nanargmin`](nanargmin.md)
<!-- END GENERATED -->

Index of the largest value with `NaN` ignored (`numpy.nanargmax`).

## Details

- `a` — Array input.

## Examples

### Basic Examples

```ts
nanargmax([1, NaN, 3]); // => 2
```

## See Also

[[`argmax`](../a-1/argmax.md)](../a-1/argmax.md) treats the first `NaN` as the largest.
