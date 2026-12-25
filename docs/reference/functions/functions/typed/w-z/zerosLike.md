# zerosLike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/fills.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/fills.ts)

**Surfaces:** functions export

**Usage**

```ts
zerosLike(a: ArrayCreationInput): NestedValues<number>
```

**See Also:** [`empty`](../e-1/empty.md) · [`emptyLike`](../e-1/emptyLike.md) · [`full`](../f-2/full.md) · [`fullLike`](../f-2/fullLike.md) · [`onesLike`](../o/onesLike.md)
<!-- END GENERATED -->

Array of zeros with the shape of another array (`numpy.zeros_like`).

## Details

- `a` — Nested arrays, TypedArrays, matrices, tensors, or scalars.
- Every entry is `0` after any element-type conversion.

## Examples

### Basic Examples

```ts
zerosLike([1, 2, 3]); // => [0, 0, 0]
```

## See Also

[`onesLike`](../o/onesLike.md) and [`emptyLike`](../e-1/emptyLike.md) fill other values.
