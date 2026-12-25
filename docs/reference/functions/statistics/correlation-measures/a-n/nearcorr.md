# nearcorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
nearcorr(A: NumericMatrix2D, opts?: NearCorrOptions): number[][]
```

**See Also:** [`AbsoluteCorrelation`](AbsoluteCorrelation.md) · [`BlomqvistBeta`](BlomqvistBeta.md) · [`cholcov`](cholcov.md) · [`corrcov`](corrcov.md) · [`partialcorr`](../p-x/partialcorr.md) · [`partialcorri`](../p-x/partialcorri.md) · [`robustcov`](../p-x/robustcov.md) · [`xcorr`](../p-x/xcorr.md)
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

{corrcov@correlation-measures} converts an exact covariance.
