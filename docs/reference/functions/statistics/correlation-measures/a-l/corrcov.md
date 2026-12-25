# corrcov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
corrcov(C: NumericMatrix2D): CorrCovResult
```

**See Also:** [`AbsoluteCorrelation`](AbsoluteCorrelation.md) · [`BlomqvistBeta`](BlomqvistBeta.md) · [`cholcov`](cholcov.md) · [`mldivide`](../m-w/mldivide.md) · [`mrdivide`](../m-w/mrdivide.md) · [`nearcorr`](../m-w/nearcorr.md) · [`partialcorr`](../m-w/partialcorr.md) · [`partialcorri`](../m-w/partialcorri.md)
<!-- END GENERATED -->

Covariance matrix into a correlation matrix and a standard-deviation vector.

## Details

- `corrcov(C)` returns `{ R, sigma }`; the matrix must be square, symmetric and hold a non-negative diagonal.

## Examples

### Basic Examples

```ts
const r = corrcov([
  [2, 0.5],
  [0.5, 1],
]);
r.sigma; // => [1.4142135623730951, 1]
r.R; // => [[1, 0.35355339059327373], [0.35355339059327373, 1]]
```

## See Also

[`cov`](cov.md) builds the covariance; [`nearcorr`](../m-w/nearcorr.md) repairs a correlation matrix.
