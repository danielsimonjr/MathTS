# typedArrayPairToNumbers

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/numeric-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/numeric-data.ts)

**Surfaces:** package root

**Usage**

```ts
typedArrayPairToNumbers(A: FloatTyped, B: FloatTyped): [number[], number[]]
```

**See Also:** [`exactOrder`](exactOrder.md) · [`flattenForStatistics`](flattenForStatistics.md) · [`isConstantArrayLike`](isConstantArrayLike.md)
<!-- END GENERATED -->

Copies two equally-sized typed arrays into a pair of `number[]` lists for Pearson's `corr`.

## Details

- Both arrays copy through `copyToNumberArray` (no `Array.from`), so a `Float64Array` pair becomes plain number lists in one pass over each.
- A length mismatch throws `Dimension mismatch. Array A and B must have the same number of elements.`, the message `corr` documents.

## Examples

### Basic Examples

```ts
typedArrayPairToNumbers(Float64Array.from([1, 2, 3]), Float64Array.from([4, 5, 6])); // => [[1,2,3],[4,5,6]]
```

## See Also

[`flattenForStatistics`](flattenForStatistics.md) flattens a single input, and [`isConstantArrayLike`](isConstantArrayLike.md) guards a single variance computation.
