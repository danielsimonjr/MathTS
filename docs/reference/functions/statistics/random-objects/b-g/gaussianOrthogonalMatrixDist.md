# gaussianOrthogonalMatrixDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/matrix-ensembles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/matrix-ensembles.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussianOrthogonalMatrixDist(n: number, sigma?: number): GaussianMatrixDistribution<number>
```

**See Also:** [`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) · [`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) · [`circularRealMatrixDist`](circularRealMatrixDist.md) · [`circularSymplecticMatrixDist`](circularSymplecticMatrixDist.md) · [`circularUnitaryMatrixDist`](circularUnitaryMatrixDist.md) · [`gaussianSymplecticMatrixDist`](gaussianSymplecticMatrixDist.md) · [`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md)
<!-- END GENERATED -->

Gaussian orthogonal ensemble: real symmetric matrices with independent normal entries.

## Details

- Off the diagonal the variance is `sigma^2` and on it `2 sigma^2`; the density is proportional to `exp(-tr(H^2) / (4 sigma^2))`. Wolfram: `GaussianOrthogonalMatrixDistribution[sigma, n]`, with `sigma` second here.
- `gaussianOrthogonalMatrixDist(n, sigma?)` gives a `GaussianMatrixDistribution` with `shape`, `pdf`, `sampleWith` and `eigenangleLogDensity`.

## Examples

### Basic Examples

```ts
gaussianOrthogonalMatrixDist(1).pdf([[0]]); // => 0.28209479177387814
```

## See Also

[`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md) is the complex form; [`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) the circular one.
