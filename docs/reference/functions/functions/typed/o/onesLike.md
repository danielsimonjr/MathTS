# onesLike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/fills.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/fills.ts)

**Surfaces:** functions export

**Usage**

```ts
onesLike(a: ArrayCreationInput): NestedValues<number>
```

**See Also:** [`empty`](../e-1/empty.md) · [`emptyLike`](../e-1/emptyLike.md) · [`full`](../f-2/full.md) · [`fullLike`](../f-2/fullLike.md) · [`zerosLike`](../w-z/zerosLike.md)
<!-- END GENERATED -->

Array of ones with the shape of another array (`numpy.ones_like`).

## Details

- `a` — Nested arrays, TypedArrays, matrices, tensors, or scalars.
- Every entry is `1` after any element-type conversion.

## Examples

### Basic Examples

```ts
onesLike([1, 2, 3]); // => [1, 1, 1]
```

## See Also

[`zerosLike`](../w-z/zerosLike.md) and [`emptyLike`](../e-1/emptyLike.md) fill other values.
