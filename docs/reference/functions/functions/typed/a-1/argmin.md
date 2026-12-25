# argmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/index-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/index-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
argmin(a: ArrayOpsInput, axis?: number | null | ArgExtremumOptions, options?: ArgExtremumOptions): number | NestedValues<number>
```

**See Also:** [`argmax`](argmax.md) · [`countNonzero`](../c-4/countNonzero.md) · [`nanargmax`](../n-1/nanargmax.md) · [`nanargmin`](../n-1/nanargmin.md)
<!-- END GENERATED -->

Index of the smallest value along an axis (`numpy.argmin`).

## Details

- `a` — Array input; the options are those of [`argmax`](argmax.md).

## Examples

### Basic Examples

```ts
argmin([3, 1, 2]); // => 1
```

## See Also

[[`argmax`](argmax.md)](argmax.md) is the large side.
