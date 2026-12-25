# prepend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
prepend<T, U = T>(list: readonly T[], elem: U): (T | U)[]
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md)
<!-- END GENERATED -->

Prepend an element at the start of a list.

## Details

- [`list`](../l-3/list.md) — Input array (not mutated).
- `elem` — Element prepended.

## Examples

### Basic Examples

```ts
prepend([1, 2], 0); // => [0, 1, 2]
```

## See Also

[`appendTo`](../a-1/appendTo.md).
