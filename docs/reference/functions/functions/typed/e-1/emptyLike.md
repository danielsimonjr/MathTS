# emptyLike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/fills.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/fills.ts)

**Surfaces:** functions export

**Usage**

```ts
emptyLike(a: ArrayCreationInput): NestedValues<number>
```

**See Also:** [`empty`](empty.md) · [`full`](../f-2/full.md) · [`fullLike`](../f-2/fullLike.md) · [`onesLike`](../o/onesLike.md) · [`zerosLike`](../w-z/zerosLike.md)
<!-- END GENERATED -->

Zero-filled array with the shape of another array (`numpy.empty_like`).

## Details

- `a` — Nested arrays, TypedArrays, matrices, tensors, or scalars.
- JavaScript exposes no uninitialized memory, so entries are deterministically `0`.

## Examples

### Basic Examples

```ts
emptyLike([[1, 2]]); // => [[0, 0]]
```

## See Also

[`fullLike`](../f-2/fullLike.md) fills a chosen value.
