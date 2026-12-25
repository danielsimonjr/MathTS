# vsplit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/splitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/splitting.ts)

**Surfaces:** functions export

**Usage**

```ts
vsplit(ary: ArrayManipulationInput, indicesOrSections: number | readonly number[] | NumericTypedArray): ArrayManipulationOutput[]
```

**See Also:** [`arraySplit`](../a-2/arraySplit.md) · [`dsplit`](../d-1/dsplit.md) · [`hsplit`](../h-3/hsplit.md) · [`splitArray`](../s-2/splitArray.md) · [`unstack`](unstack.md)
<!-- END GENERATED -->

Split vertically along axis 0 (`numpy.vsplit`); rank-2+ input required.

## Details

- `ary` — At-least-2-D array to split.

## Examples

### Basic Examples

```ts
vsplit(
  [
    [1, 2],
    [3, 4],
  ],
  2
); // => [[[1, 2]], [[3, 4]]]
```

## See Also

[[`hsplit`](../h-3/hsplit.md)](../h-3/hsplit.md) splits columns, [[`dsplit`](../d-1/dsplit.md)](../d-1/dsplit.md) splits depth.
