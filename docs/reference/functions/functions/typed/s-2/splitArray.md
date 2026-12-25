# splitArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/splitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/splitting.ts)

**Surfaces:** functions export

**Usage**

```ts
splitArray(ary: ArrayManipulationInput, indicesOrSections: number | readonly number[] | NumericTypedArray, axis = 0): ArrayManipulationOutput[]
```

**See Also:** [`arraySplit`](../a-2/arraySplit.md) · [`dsplit`](../d-1/dsplit.md) · [`hsplit`](../h-3/hsplit.md) · [`unstack`](../u-v/unstack.md) · [`vsplit`](../u-v/vsplit.md)
<!-- END GENERATED -->

Split an array into equal sub-arrays along an axis (`numpy.split`).

## Details

- `ary` — Array to split.
- `indicesOrSections` — Section count (must divide the axis evenly or `RangeError`) or index list.
- `axis` — Working axis (default 0).

## Examples

### Basic Examples

```ts
splitArray([1, 2, 3, 4], 2); // => [[1, 2], [3, 4]]
```

## See Also

[`arraySplit`](../a-2/arraySplit.md) allows uneven splits.
