# nearcorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
nearcorr(A: NumericMatrix2D, opts?: NearCorrOptions): number[][]
```

**See Also:** [`AbsoluteCorrelation`](../a-l/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-l/BlomqvistBeta.md) · [`cholcov`](../a-l/cholcov.md) · [`corrcov`](../a-l/corrcov.md) · [`mldivide`](mldivide.md) · [`mrdivide`](mrdivide.md) · [`partialcorr`](partialcorr.md) · [`partialcorri`](partialcorri.md)
<!-- END GENERATED -->

Nearest correlation matrix in the Frobenius norm, by Higham's alternating projections.

## Details

- `nearcorr(A, opts?)` projects with Dykstra's correction until the eigenvalues reach `minEig` and the change falls below `tol` (defaults 1e-10 and 0, capped by `maxIter` at 200).

## Examples

### Basic Examples

```ts
nearcorr([
  [1, 0.9],
  [0.9, 1],
]); // => [[1, 0.8999999999999998], [0.8999999999999998, 1]]
```

## See Also

[`corrcov`](../a-l/corrcov.md) converts an exact covariance.
