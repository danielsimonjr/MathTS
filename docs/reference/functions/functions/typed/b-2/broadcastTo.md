# broadcastTo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/broadcasting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/broadcasting.ts)

**Surfaces:** functions export

**Usage**

```ts
broadcastTo(array: ArrayManipulationInput, shape: number | readonly number[] | NumericTypedArray): ArrayManipulationOutput
```

**See Also:** [`broadcastArrays`](broadcastArrays.md) · [`broadcastShapes`](broadcastShapes.md) · [`bsxfun`](bsxfun.md) · [`copyto`](../c-3/copyto.md)
<!-- END GENERATED -->

Broadcast an array-like input to a new shape (`numpy.broadcast_to`), always returning a fresh array.

## Details

- [`array`](../a-1/array.md) — Array-like input.
- `shape` — Target shape; trailing axes must match or equal `1`, leading axes are prepended.
- A `shape` of `[]` returns the 0-D scalar.

## Examples

### Basic Examples

```ts
broadcastTo([1, 2], [2, 2]); // => [[1, 2], [1, 2]]
```

## See Also

[`broadcastShapes`](broadcastShapes.md) computes the target, [[`bsxfun`](bsxfun.md)](bsxfun.md) broadcasts through a function.
