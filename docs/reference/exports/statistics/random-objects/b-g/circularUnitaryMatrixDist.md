# circularUnitaryMatrixDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/matrix-ensembles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/matrix-ensembles.ts)

**Surfaces:** functions export

**Usage**

```ts
circularUnitaryMatrixDist(n: number): CircularMatrixDistribution<Complex>
```

**See Also:** [`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) · [`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) · [`circularRealMatrixDist`](circularRealMatrixDist.md) · [`circularSymplecticMatrixDist`](circularSymplecticMatrixDist.md) · [`gaussianOrthogonalMatrixDist`](gaussianOrthogonalMatrixDist.md) · [`gaussianSymplecticMatrixDist`](gaussianSymplecticMatrixDist.md) · [`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md)
<!-- END GENERATED -->

Haar measure on the unitary matrices of order `n` (the circular unitary ensemble).

## Details

- Wolfram: `CircularUnitaryMatrixDistribution[n]`. The object carries `shape`, `sampleWith` and `eigenangleLogDensity`, the Dyson density with parameter 2 on the eigenangles.

## Examples

### Basic Examples

```ts
circularUnitaryMatrixDist(3).shape; // => [3, 3]
```

## See Also

[`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) squares the draw; [`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md) adds Gaussian entries.
