# gaussianSymplecticMatrixDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/matrix-ensembles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/matrix-ensembles.ts)

**Surfaces:** functions export

**Usage**

```ts
gaussianSymplecticMatrixDist(n: number, sigma?: number): GaussianMatrixDistribution<Complex>
```

**See Also:** [`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) · [`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) · [`circularRealMatrixDist`](circularRealMatrixDist.md) · [`circularSymplecticMatrixDist`](circularSymplecticMatrixDist.md) · [`circularUnitaryMatrixDist`](circularUnitaryMatrixDist.md) · [`gaussianOrthogonalMatrixDist`](gaussianOrthogonalMatrixDist.md) · [`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md)
<!-- END GENERATED -->

Gaussian symplectic ensemble: self-adjoint quaternion matrices, drawn as complex Hermitian matrices of order `2n`.

## Details

- A draw has the form `[[A, B], [-conj(B), conj(A)]]`; off the diagonal each of the four quaternion parts has the variance `sigma^2 / 4`, and a diagonal entry is real with the variance `sigma^2 / 2`. Every eigenvalue is double.
- Wolfram: `GaussianSymplecticMatrixDistribution[sigma, n]`, with `sigma` second here; `n` is the quaternion order.

## Examples

### Basic Examples

```ts
gaussianSymplecticMatrixDist(2).shape; // => [4, 4]
```

## See Also

[`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md) has simple eigenvalues; [`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) is the circular form.
