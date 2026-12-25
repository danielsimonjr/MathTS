# appendTo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
appendTo<T>(list: T[], elem: T): T[]
```

**See Also:** [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md) · [`prepend`](../p-3/prepend.md)
<!-- END GENERATED -->

Append an element at the end of a list (Wolfram `AppendTo` value).

## Details

- [`list`](../l-3/list.md) — Input array (not mutated).
- `elem` — Element appended.

## Examples

### Basic Examples

```ts
appendTo([1, 2], 3); // => [1, 2, 3]
```

## See Also

[[`prepend`](../p-3/prepend.md)](../p-3/prepend.md) adds at the start.
