# copyto

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/broadcasting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/broadcasting.ts)

**Surfaces:** functions export

**Usage**

```ts
copyto<TDst extends unknown[] | NumericTypedArray>(dst: TDst, src: ArrayManipulationInput, whereOrOptions?: CopytoOptions | ArrayManipulationInput): TDst
```

**See Also:** [`broadcastArrays`](../b-2/broadcastArrays.md) · [`broadcastShapes`](../b-2/broadcastShapes.md) · [`broadcastTo`](../b-2/broadcastTo.md) · [`bsxfun`](../b-2/bsxfun.md)
<!-- END GENERATED -->

Write flat row-major values into an existing mutable nested array in place, with broadcasting and an optional boolean mask.

## Details

- [`dst`](../d-1/dst.md) — Existing mutable nested array; written in place.
- `src` — Values to write, broadcast to the shape of [`dst`](../d-1/dst.md).
- `options` — Optional `{ mask }` of truthy/falsy values selecting which entries receive the write.

## Examples

### Basic Examples

```ts
copyto([[0, 0]], [7, 8]); // => [[7, 8]]
```

## See Also

[`broadcastTo`](../b-2/broadcastTo.md) produces a fresh array instead.
