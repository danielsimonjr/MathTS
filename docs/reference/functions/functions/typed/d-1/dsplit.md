# dsplit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/splitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/splitting.ts)

**Surfaces:** functions export

**Usage**

```ts
dsplit(ary: ArrayManipulationInput, indicesOrSections: number | readonly number[] | NumericTypedArray): ArrayManipulationOutput[]
```

**See Also:** [`arraySplit`](../a-2/arraySplit.md) · [`hsplit`](../h-3/hsplit.md) · [`splitArray`](../s-2/splitArray.md) · [`unstack`](../u-v/unstack.md) · [`vsplit`](../u-v/vsplit.md)
<!-- END GENERATED -->

Split along the third axis, depth (`numpy.dsplit`); rank-3+ input required.

## Details

- `ary` — At-least-3-D array to split.

## Examples

### Basic Examples

```ts
dsplit(
  [
    [
      [1, 2],
      [3, 4],
    ],
  ],
  2
); // => [[[[1], [3]]], [[[2], [4]]]]
```

## See Also

[[`hsplit`](../h-3/hsplit.md)](../h-3/hsplit.md) and [[`vsplit`](../u-v/vsplit.md)](../u-v/vsplit.md) split the first two axes.
