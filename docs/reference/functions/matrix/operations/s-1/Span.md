# Span

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/part-specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/part-specs.ts)

**Surfaces:** functions export

**Usage**

```ts
Span(start?: SpanEnd, end?: SpanEnd, step?: number): SpanSpec
```

**See Also:** [`NonThreadable`](../m-n/NonThreadable.md) · [`isNonThreadable`](../g-i/isNonThreadable.md) · [`vec`](../v-w/vec.md) · [`vhlookup`](../v-w/vhlookup.md)
<!-- END GENERATED -->

Build a slice specification `start ;; end` with a step.

## Details

- `Span(start?, end?, step?)` returns the `{ kind: 'Span', ... }` slice object with an `indices(length)` indexing method and a `take(list)` shortcut; `'All'` stands for the full extent and negative indices count from the end.
- `step = 0` throws, and the empty range `i ;; i-1` gives an empty selection.

## Options

- None.

## Examples

### Basic Examples

```ts
Span(1, 3).take([0, 1, 2, 3, 4]); // => [1, 2, 3]
```

### Scope

```ts
Span(2, 'All', -1).take([1, 2, 3]); // => [3, 2, 1]
```

## See Also

[`vec`](../v-w/vec.md) builds number ranges, and [`Indexed`](../g-i/Indexed.md) reads single entries.
