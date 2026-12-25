# broadcastArrays

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/broadcasting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/broadcasting.ts)

**Surfaces:** functions export

**Usage**

```ts
broadcastArrays(...arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput[]
```

**See Also:** [`broadcastShapes`](broadcastShapes.md) · [`broadcastTo`](broadcastTo.md) · [`bsxfun`](bsxfun.md) · [`copyto`](../c-3/copyto.md)
<!-- END GENERATED -->

Broadcast several arrays against each other to one common shape (`numpy.broadcast_arrays`).

## Details

- `...arrays` — Arrays to broadcast; the result list has the same length as the call.
- Zero arguments return `[]`.

## Examples

### Basic Examples

```ts
broadcastArrays([[1, 2]], [[3], [4]]); // => [[[1, 2], [1, 2]], [[3, 3], [4, 4]]]
```

## See Also

[`broadcastShapes`](broadcastShapes.md) gives only the shape.
