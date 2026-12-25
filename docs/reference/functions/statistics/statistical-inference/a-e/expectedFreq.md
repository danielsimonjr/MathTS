# expectedFreq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/contingency-tables.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/contingency-tables.ts)

**Surfaces:** functions export

**Usage**

```ts
expectedFreq(observed: NativeMatrixInput<readonly (readonly number[])[]>): number[][]
expectedFreq(observed: readonly NestedNumbers[]): NestedNumbers
```

**See Also:** [`contingencyAssociation`](contingencyAssociation.md) · [`contingencyMargins`](contingencyMargins.md) · [`crosstab`](crosstab.md) · [`oddsRatio`](../f-q/oddsRatio.md) · [`relativeRisk`](../r-w/relativeRisk.md)
<!-- END GENERATED -->

Expected frequencies of a contingency table under independence.

## Details

- `expectedFreq(observed)` matches `scipy.stats.contingency.expected_freq`: each cell equals the product of its axis marginals divided by `total^(ndim - 1)`, so for a 2-D table it is `rowSum * colSum / total`.
- The input may be a 2-D matrix or an N-D nested array; negative observed frequencies throw `RangeError`, and the output keeps the input's shape.

## Examples

### Basic Examples

```ts
expectedFreq([
  [10, 10],
  [20, 20],
]); // => [[10, 10], [20, 20]]
```

## See Also

[`contingencyMargins`](contingencyMargins.md) computes the marginals, and [`crosstab`](crosstab.md) builds a table from raw labels.
