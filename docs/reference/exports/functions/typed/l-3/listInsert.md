# listInsert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
listInsert<T = unknown>(list: readonly T[], elem: unknown, pos: WolframPositionSpec): unknown[]
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listAppend`](listAppend.md) · [`prepend`](../p-3/prepend.md)
<!-- END GENERATED -->

Insert an element at 0-based positions, Wolfram indexing conventions for negatives.

## Details

- [`list`](list.md) — Input array (not mutated).
- `elem` — Element to insert.
- `pos` — One index, an index path, or a list of paths.

## Examples

### Basic Examples

```ts
listInsert([1, 2], 9, 1); // => [1, 9, 2]
```

## See Also

[`deleteAt`](../d-1/deleteAt.md).
