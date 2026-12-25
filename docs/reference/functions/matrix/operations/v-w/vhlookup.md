# vhlookup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/part-specs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/part-specs.ts)

**Surfaces:** functions export

**Usage**

```ts
vhlookup(z1: unknown, z2: unknown, A: readonly (readonly unknown[])[], options?: VhlookupOptions): unknown
```

**See Also:** [`NonThreadable`](../n-o/NonThreadable.md) · [`Span`](../s-1/Span.md) · [`isNonThreadable`](../i-j/isNonThreadable.md) · [`vec`](vec.md)
<!-- END GENERATED -->

Look up a 2-D table value by row and column key.

## Details

- `vhlookup(z1, z2, A, options?)` matches `z1` against the first data column (rows) and `z2` against the first data row (columns) of the table `A`, and returns the intersecting entry (or a grid of entries for multi-matches); no match throws.
- `options.modifier` picks the comparison (`'eq'` default) and `options.tolerance` the numeric slack (default `1e-15`).

## Options

- `options.modifier` — match comparison (default `'eq'`).
- `options.tolerance` — numeric tolerance (default `1e-15`).

## Examples

### Basic Examples

```ts
vhlookup(2, 'b', [
  [0, 'a', 'b'],
  [2, 10, 20],
  [3, 11, 21],
]); // => 20
```

## See Also

[`Indexed`](../g-i/Indexed.md) reads by position instead of key, and [`Span`](../s-1/Span.md) slices the table.
