# full

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/fills.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/fills.ts)

**Surfaces:** functions export

**Usage**

```ts
full<T>(shape: number | readonly number[], fillValue: T): NestedValues<T>
```

**See Also:** [`empty`](../e-1/empty.md) · [`emptyLike`](../e-1/emptyLike.md) · [`fullLike`](fullLike.md) · [`onesLike`](../o/onesLike.md) · [`zerosLike`](../w-z/zerosLike.md)
<!-- END GENERATED -->

New nested array of a given shape filled with one value (`numpy.full`).

## Details

- `shape` — Rectangular shape list.
- `fillValue` — Value for every entry, converted by value into typed views.

## Examples

### Basic Examples

```ts
full([2, 2], 7); // => [[7, 7], [7, 7]]
```

## See Also

[[`empty`](../e-1/empty.md)](../e-1/empty.md) zero-fills the same shapes, [`fullLike`](fullLike.md) reads the shape from another array.
