# argmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/axis-reductions/index-extrema.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/axis-reductions/index-extrema.ts)

**Surfaces:** functions export

**Usage**

```ts
argmax(a: ArrayOpsInput, axis?: number | null | ArgExtremumOptions, options?: ArgExtremumOptions): number | NestedValues<number>
```

**See Also:** [`argmin`](argmin.md) · [`countNonzero`](../c-4/countNonzero.md) · [`nanargmax`](../n-1/nanargmax.md) · [`nanargmin`](../n-1/nanargmin.md)
<!-- END GENERATED -->

Index of the largest value along an axis (`numpy.argmax`).

## Details

- `a` — Array input.
- `options` — `{ axis, keepdims }`; the first of equal values wins, and the first `NaN` counts as the largest.

## Examples

### Basic Examples

```ts
argmax([3, 1, 2]); // => 0
```

## See Also

[[`argmin`](argmin.md)](argmin.md) is the small side, [[`nanargmax`](../n-1/nanargmax.md)](../n-1/nanargmax.md) ignores `NaN`.
