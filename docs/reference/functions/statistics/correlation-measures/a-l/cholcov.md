# cholcov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
cholcov(Sigma: NumericMatrix2D): CholCovResult
```

**See Also:** [`AbsoluteCorrelation`](AbsoluteCorrelation.md) · [`BlomqvistBeta`](BlomqvistBeta.md) · [`corrcov`](corrcov.md) · [`mldivide`](../m-w/mldivide.md) · [`mrdivide`](../m-w/mrdivide.md) · [`nearcorr`](../m-w/nearcorr.md) · [`partialcorr`](../m-w/partialcorr.md) · [`partialcorri`](../m-w/partialcorri.md)
<!-- END GENERATED -->

Cholesky-like factor `T` with `T^T T = Sigma` (MATLAB `cholcov`).

## Details

- A positive-definite matrix gives an upper-triangular T; a rank-r positive-semidefinite one gives an `r x n` factor from the positive eigenspace. An indefinite matrix gives `T = []` and `numNonPositive` as the count of negative eigenvalues, and a non-symmetric one gives `numNonPositive = NaN`.
- The result is `{ T, numNonPositive }`.

## Examples

### Basic Examples

```ts
cholcov([
  [4, 0],
  [0, 9],
]).T; // => [[2, 0], [0, 3]]
cholcov([
  [4, 0],
  [0, 9],
]).numNonPositive; // => 0
```

## See Also

[`corrcov`](corrcov.md) reads the scales instead.
