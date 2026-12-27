# flattenForStatistics

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/numeric-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/numeric-data.ts)

**Surfaces:** package root

**Usage**

```ts
flattenForStatistics(array: unknown[] | MatrixLike | FloatTyped): unknown[]
```

**See Also:** [`exactOrder`](exactOrder.md) · [`isConstantArrayLike`](isConstantArrayLike.md) · [`typedArrayPairToNumbers`](typedArrayPairToNumbers.md)
<!-- END GENERATED -->

Flattens a factory input — a plain array, a matrix or a typed array — into a flat `unknown[]` for the statistics reductions.

## Details

- A `FloatTyped` argument copies through `copyToNumberArray`, avoiding `Array.from`; a matrix goes through `toArray` and the core `flatten`; anything else goes through `valueOf`, the way a typed-function factory call sees its array and matrix inputs.
- The result feeds [`exactOrder`](exactOrder.md)'s comparisons and the ordered reductions ([`sumNumberLeaves`](sumNumberLeaves.md) and its family take the nested form instead).

## Examples

### Basic Examples

```ts
flattenForStatistics(
  new DenseMatrix([
    [1, 2],
    [3, 4],
  ])
); // => [1,2,3,4]
flattenForStatistics(Float64Array.from([1, 2, 3])); // => [1,2,3]
```

## See Also

[`exactOrder`](exactOrder.md) builds the comparator that sorts such a list, and [`orderedSquaredDeviations`](orderedSquaredDeviations.md) is one reduction that consumes it.
