# extract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
extract<T = unknown>(list: readonly T[], pos: WolframPositionSpec, transform?: (value: unknown) => unknown): unknown
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md) · [`prepend`](../p-3/prepend.md)
<!-- END GENERATED -->

Element at a Wolfram (1-based) position, or at a path.

## Details

- `expr` — Nested array.
- `path` — 1-based index or index path.

## Examples

### Basic Examples

```ts
extract([1, 2, 3], 1); // => 2
```

## See Also

[[`first`](../f-1/first.md)](../f-1/first.md).
