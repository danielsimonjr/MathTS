# barttest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-procedures/location-scale-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-procedures/location-scale-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
barttest(x: number[][] | VectorMatrix, alpha?: number): BarttestResult
```

**See Also:** [`ansaribradley`](ansaribradley.md) · [`ttest`](ttest.md) · [`ttest2`](ttest2.md)
<!-- END GENERATED -->

Bartlett's test of the dimensionality of a data matrix.

## Details

- `barttest(x, alpha?)` tests, for each k, that the last `p - k` eigenvalues of the covariance matrix are equal; `dimension` is the first k the level does not reject, and p when none, so the report is about how many components carry the variance.
- `bartlettTest` of tests-of-significance is the different test of equal group variances.

## Examples

### Basic Examples

```ts
const r = barttest([
  [1, 2],
  [2, 4.1],
  [3, 5.9],
  [4, 8.2],
  [5, 9.9],
]);
r.dimension; // => 2
r.pValues.length; // => 1
```

## See Also

[`pca`](../../tests-of-significance/a-p/pca.md) gives the eigenvalues the test reads; [`bartlettTest`](../../tests-of-significance/a-p/bartlettTest.md) is the group-variance test.
