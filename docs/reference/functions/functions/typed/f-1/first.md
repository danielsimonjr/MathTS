# first

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
first<T>(list: readonly T[]): T
first<T, D>(list: readonly T[], defaultValue: D): T | D
first(list: ArrayLike<number>): number
first<D>(list: ArrayLike<number>, defaultValue: D): number | D
first(list: unknown, defaultValue?: unknown): unknown
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`flattenAt`](flattenAt.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md) · [`prepend`](../p-3/prepend.md)
<!-- END GENERATED -->

First element of a list.

## Details

- [`list`](../l-3/list.md) — Input array.

## Examples

### Basic Examples

```ts
first([1, 2]); // => 1
```

## See Also

[[`extract`](../e-2/extract.md)](../e-2/extract.md).
