# broadcastShapes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/broadcasting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/broadcasting.ts)

**Surfaces:** functions export

**Usage**

```ts
broadcastShapes(...shapes: readonly (number | readonly number[] | NumericTypedArray)[]): number[]
```

**See Also:** [`broadcastArrays`](broadcastArrays.md) · [`broadcastTo`](broadcastTo.md) · [`bsxfun`](bsxfun.md) · [`copyto`](../c-3/copyto.md)
<!-- END GENERATED -->

Broadcasted shape of zero or more input shapes, right-aligned with size-1 axes expanding (`numpy.broadcast_shapes`).

## Details

- Each argument may be a non-negative integer (shorthand for a length-1 shape) or an array or TypedArray of non-negative integers.
- Shapes align at the trailing axes; an axis of length `1` broadcasts to any length, including `0`.

## Examples

### Basic Examples

```ts
broadcastShapes([2, 1], [3]); // => [2, 3]
```

## See Also

[`broadcastTo`](broadcastTo.md) expands one array, [`broadcastArrays`](broadcastArrays.md) expands several.
