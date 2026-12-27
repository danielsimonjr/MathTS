# catenate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
catenate<T = unknown>(lists: readonly (readonly T[])[]): T[]
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md) · [`prepend`](../p-3/prepend.md)
<!-- END GENERATED -->

Flatten one level of a list of lists (Wolfram `Catenate`).

## Details

- `lists` — List of lists.

## Examples

### Basic Examples

```ts
catenate([[1], [2]]); // => [1, 2]
```

## See Also

[`listAppend`](../l-3/listAppend.md).
