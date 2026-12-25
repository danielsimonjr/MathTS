# fullLike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/fills.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/fills.ts)

**Surfaces:** functions export

**Usage**

```ts
fullLike<T>(a: ArrayCreationInput, fillValue: T): NestedValues<T>
```

**See Also:** [`empty`](../e-1/empty.md) · [`emptyLike`](../e-1/emptyLike.md) · [`full`](full.md) · [`onesLike`](../o/onesLike.md) · [`zerosLike`](../w-z/zerosLike.md)
<!-- END GENERATED -->

Full array with the shape of another array, filled with a value (`numpy.full_like`).

## Details

- `a` — Nested JS arrays, TypedArrays, MathTS matrices, tensors, or scalars.
- `fillValue` — Filling value.

## Examples

### Basic Examples

```ts
fullLike([1, 2], 5); // => [5, 5]
```

## See Also

[`onesLike`](../o/onesLike.md), [`zerosLike`](../w-z/zerosLike.md), and [`emptyLike`](../e-1/emptyLike.md) fix the fill value.
