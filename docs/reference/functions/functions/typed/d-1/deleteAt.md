# deleteAt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
deleteAt<T = unknown>(list: readonly T[], pos: WolframPositionSpec): unknown[]
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`extract`](../e-2/extract.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md) · [`prepend`](../p-3/prepend.md)
<!-- END GENERATED -->

Delete element(s) at 0-based positions.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pos` — Position or positions.

## Examples

### Basic Examples

```ts
deleteAt([1, 2, 3], 1); // => [1, 3]
```

## See Also

[`listInsert`](../l-3/listInsert.md).
