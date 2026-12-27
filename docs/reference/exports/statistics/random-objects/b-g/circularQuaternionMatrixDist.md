# circularQuaternionMatrixDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/matrix-ensembles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/matrix-ensembles.ts)

**Surfaces:** functions export

**Usage**

```ts
circularQuaternionMatrixDist(n: number): CircularMatrixDistribution<Complex>
```

**See Also:** [`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) · [`circularRealMatrixDist`](circularRealMatrixDist.md) · [`circularSymplecticMatrixDist`](circularSymplecticMatrixDist.md) · [`circularUnitaryMatrixDist`](circularUnitaryMatrixDist.md) · [`gaussianOrthogonalMatrixDist`](gaussianOrthogonalMatrixDist.md) · [`gaussianSymplecticMatrixDist`](gaussianSymplecticMatrixDist.md) · [`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md)
<!-- END GENERATED -->

Haar measure on the unitary matrices of order `2n` that keep the symplectic form.

## Details

- The invariant is `U^T J U = J` with `J = [[0, -I], [I, 0]]`; Wolfram: `CircularQuaternionMatrixDistribution[n]`, where `n` is half of the matrix order.
- The object carries `shape`, `sampleWith` and `eigenangleLogDensity` (the Weyl integration formula of USp(2n)).

## Examples

### Basic Examples

```ts
circularQuaternionMatrixDist(2).shape; // => [4, 4]
```

## See Also

[`circularSymplecticMatrixDist`](circularSymplecticMatrixDist.md) is the self-dual image; [`gaussianSymplecticMatrixDist`](gaussianSymplecticMatrixDist.md) the Gaussian form.
