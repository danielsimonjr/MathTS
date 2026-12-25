# circularRealMatrixDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/matrix-ensembles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/matrix-ensembles.ts)

**Surfaces:** functions export

**Usage**

```ts
circularRealMatrixDist(n: number): MatrixDistribution<number>
```

**See Also:** [`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) · [`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) · [`circularSymplecticMatrixDist`](circularSymplecticMatrixDist.md) · [`circularUnitaryMatrixDist`](circularUnitaryMatrixDist.md) · [`gaussianOrthogonalMatrixDist`](gaussianOrthogonalMatrixDist.md) · [`gaussianSymplecticMatrixDist`](gaussianSymplecticMatrixDist.md) · [`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md)
<!-- END GENERATED -->

Haar measure on the orthogonal matrices of order `n` (the circular real ensemble).

## Details

- A draw is a real orthogonal matrix whose determinant is 1 or -1 with equal probability, so the object has no eigenvalue density; Wolfram: `CircularRealMatrixDistribution[n]`.
- `sampleWith(rng)` draws; the object carries `shape` and `logpdf`.

## Examples

### Basic Examples

```ts
circularRealMatrixDist(2).shape; // => [2, 2]
```

## See Also

[`circularUnitaryMatrixDist`](circularUnitaryMatrixDist.md) is the complex form; [`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) the symplectic one.
