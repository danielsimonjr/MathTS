# gaussianUnitaryMatrixDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/matrix-ensembles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/matrix-ensembles.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussianUnitaryMatrixDist(n: number, sigma?: number): GaussianMatrixDistribution<Complex>
```

**See Also:** [`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) · [`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) · [`circularRealMatrixDist`](circularRealMatrixDist.md) · [`circularSymplecticMatrixDist`](circularSymplecticMatrixDist.md) · [`circularUnitaryMatrixDist`](circularUnitaryMatrixDist.md) · [`gaussianOrthogonalMatrixDist`](gaussianOrthogonalMatrixDist.md) · [`gaussianSymplecticMatrixDist`](gaussianSymplecticMatrixDist.md)
<!-- END GENERATED -->

Gaussian unitary ensemble: complex Hermitian matrices with independent normal entries.

## Details

- Off the diagonal the real and imaginary parts each have the variance `sigma^2 / 2`, on the diagonal the variance is `sigma^2`; the density is proportional to `exp(-tr(H^2) / (2 sigma^2))`. Wolfram: `GaussianUnitaryMatrixDistribution[sigma, n]`, with `sigma` second here.
- The object carries `shape`, `pdf`, `sampleWith` and `eigenangleLogDensity`.

## Examples

### Basic Examples

```ts
gaussianUnitaryMatrixDist(1).eigenvalueLogDensity([0]); // => -0.9189385332046727
```

## See Also

[`gaussianOrthogonalMatrixDist`](gaussianOrthogonalMatrixDist.md) is the real form; [`gaussianSymplecticMatrixDist`](gaussianSymplecticMatrixDist.md) the quaternion one.
