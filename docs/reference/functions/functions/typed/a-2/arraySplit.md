# arraySplit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/splitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/splitting.ts)

**Surfaces:** functions export

**Usage**

```ts
arraySplit(ary: ArrayManipulationInput, indicesOrSections: number | readonly number[] | NumericTypedArray, axis = 0): ArrayManipulationOutput[]
```

**See Also:** [`dsplit`](../d-1/dsplit.md) · [`hsplit`](../h-3/hsplit.md) · [`splitArray`](../s-2/splitArray.md) · [`unstack`](../u-v/unstack.md) · [`vsplit`](../u-v/vsplit.md)
<!-- END GENERATED -->

Split an array into near-equal sub-arrays along an axis (`numpy.array_split`).

## Details

- `ary` — Array to split.
- `indicesOrSections` — Section count (uneven splits allowed) or index list.
- `axis` — Working axis (default 0).

## Examples

### Basic Examples

```ts
arraySplit([1, 2, 3, 4], 2); // => [[1, 2], [3, 4]]
```

## See Also

[`splitArray`](../s-2/splitArray.md) requires an even division, [[`unstack`](../u-v/unstack.md)](../u-v/unstack.md) removes the axis.
