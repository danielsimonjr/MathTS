# circularOrthogonalMatrixDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/matrix-ensembles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/matrix-ensembles.ts)

**Surfaces:** functions export

**Usage**

```ts
circularOrthogonalMatrixDist(n: number): CircularMatrixDistribution<Complex>
```

**See Also:** [`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) · [`circularRealMatrixDist`](circularRealMatrixDist.md) · [`circularSymplecticMatrixDist`](circularSymplecticMatrixDist.md) · [`circularUnitaryMatrixDist`](circularUnitaryMatrixDist.md) · [`gaussianOrthogonalMatrixDist`](gaussianOrthogonalMatrixDist.md) · [`gaussianSymplecticMatrixDist`](gaussianSymplecticMatrixDist.md) · [`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md)
<!-- END GENERATED -->

Circular orthogonal ensemble: the law of `U^T U` for a Haar unitary `U`.

## Details

- A draw is symmetric and unitary, in general not orthogonal; Wolfram: `CircularOrthogonalMatrixDistribution[n]`.
- The object carries `shape`, `sampleWith` and `eigenangleLogDensity` (the Dyson density with parameter 1).

## Examples

### Basic Examples

```ts
circularOrthogonalMatrixDist(3).shape; // => [3, 3]
```

## See Also

[`circularRealMatrixDist`](circularRealMatrixDist.md) is the Haar measure on the orthogonal group itself; [`circularUnitaryMatrixDist`](circularUnitaryMatrixDist.md) is the unitary parent.
