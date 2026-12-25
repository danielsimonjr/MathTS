# prependTo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
prependTo<T>(list: T[], elem: T): T[]
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md)
<!-- END GENERATED -->

Prepend an element (Wolfram `PrependTo` value form); identical result to [`prepend`](prepend.md).

## Details

- [`list`](../l-3/list.md) — Input array.
- `elem` — Element prepended.

## Examples

### Basic Examples

```ts
prependTo([1, 2], 0); // => [0, 1, 2]
```

## See Also

[[`prepend`](prepend.md)](prepend.md).
