# riffle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
riffle<T, S = T>(list: readonly T[], sep: S | readonly S[], specOrOptions?: WolframRiffleSpec): (T | S)[]
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md)
<!-- END GENERATED -->

Intersperse a separator (or cycling separators) between list elements.

## Details

- [`list`](../l-3/list.md) — Input array.
- `sep` — Separator element or array.
- `specOrOptions` — Optional stride `n`, `[imin, imax, step]`, or `{ literal: true }`.

## Examples

### Basic Examples

```ts
riffle([1, 2], 'x'); // => [1, 'x', 2]
```

## See Also

[[`thread`](../t-1/thread.md)](../t-1/thread.md) transposes.
