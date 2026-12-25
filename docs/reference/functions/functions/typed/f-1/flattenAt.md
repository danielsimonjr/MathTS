# flattenAt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
flattenAt<T = unknown>(list: readonly T[], pos: WolframPositionSpec): unknown[]
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`first`](first.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md) · [`prepend`](../p-3/prepend.md)
<!-- END GENERATED -->

Flatten one level at a 0-based position.

## Details

- [`list`](../l-3/list.md) — Input array.
- `pos` — 0-based index whose sublist flattens.

## Examples

### Basic Examples

```ts
flattenAt([[1], [2]], 1); // => [[1], 2]
```

## See Also

[[`catenate`](../c-1/catenate.md)](../c-1/catenate.md) flattens every element.
