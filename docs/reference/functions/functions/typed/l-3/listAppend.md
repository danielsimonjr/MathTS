# listAppend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
listAppend<T, U = T>(list: readonly T[], elem: U): (T | U)[]
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listInsert`](listInsert.md) · [`prepend`](../p-3/prepend.md)
<!-- END GENERATED -->

Append a whole list as the last element (Wolfram `Append[list, x]` list form).

## Details

- [`list`](list.md) — Input array (not mutated).
- [`tail`](../t-1/tail.md) — List appended as one element.

## Examples

### Basic Examples

```ts
listAppend([1], [2]); // => [1, [2]]
```

## See Also

[`appendTo`](../a-1/appendTo.md) appends elementwise.
