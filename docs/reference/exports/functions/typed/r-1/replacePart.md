# replacePart

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/wolfram-lists/indexing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/wolfram-lists/indexing.ts)

**Surfaces:** functions export

**Usage**

```ts
replacePart<T = unknown>(list: readonly T[], pos: WolframPositionSpec, replacement: unknown): unknown[]
replacePart<T = unknown>(list: readonly T[], rules: | readonly WolframReplaceRule[] | ReadonlyMap<WolframPositionSpec, unknown> | Readonly<Record<string, unknown>>): unknown[]
replacePart<T = unknown>(list: readonly T[], posOrRules: unknown, replacement?: unknown): unknown[]
```

**See Also:** [`appendTo`](../a-1/appendTo.md) · [`catenate`](../c-1/catenate.md) · [`deleteAt`](../d-1/deleteAt.md) · [`extract`](../e-2/extract.md) · [`first`](../f-1/first.md) · [`flattenAt`](../f-1/flattenAt.md) · [`listAppend`](../l-3/listAppend.md) · [`listInsert`](../l-3/listInsert.md)
<!-- END GENERATED -->

Replace the part at a position (3-arg form) or by `[pos, value]` rules.

## Details

- [`list`](../l-3/list.md) — Input array (not mutated).
- `posOrRules` — Position, or a list/record of `[pos, value]` rules in the 2-arg form.
- `replacement` — Value inserted at the position.
- `nothing` removes the element and `splice([x])` expands inline.

## Examples

### Basic Examples

```ts
replacePart([1, 2, 3], 1, 9); // => [1, 9, 3]
```

## See Also

[`listInsert`](../l-3/listInsert.md) and [`deleteAt`](../d-1/deleteAt.md).
