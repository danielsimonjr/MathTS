# circularSymplecticMatrixDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/random-objects/matrix-ensembles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/random-objects/matrix-ensembles.ts)

**Surfaces:** functions export

**Usage**

```ts
circularSymplecticMatrixDist(n: number): CircularMatrixDistribution<Complex>
```

**See Also:** [`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) · [`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) · [`circularRealMatrixDist`](circularRealMatrixDist.md) · [`circularUnitaryMatrixDist`](circularUnitaryMatrixDist.md) · [`gaussianOrthogonalMatrixDist`](gaussianOrthogonalMatrixDist.md) · [`gaussianSymplecticMatrixDist`](gaussianSymplecticMatrixDist.md) · [`gaussianUnitaryMatrixDist`](gaussianUnitaryMatrixDist.md)
<!-- END GENERATED -->

Circular symplectic ensemble: the law of `U^R U` for a Haar unitary `U` of order `2n`.

## Details

- `U^R = J^T U^T J` is the quaternion dual with `J = [[0, -I], [I, 0]]`. A draw is unitary and self-dual, so every eigenvalue is double; it is in general not symplectic.
- Wolfram: `CircularSymplecticMatrixDistribution[n]`; the Haar measure on the symplectic unitary matrices is `circularQuaternionMatrixDist`.

## Examples

### Basic Examples

```ts
circularSymplecticMatrixDist(2).shape; // => [4, 4]
```

## See Also

[`circularQuaternionMatrixDist`](circularQuaternionMatrixDist.md) is the Haar measure on the group; [`circularOrthogonalMatrixDist`](circularOrthogonalMatrixDist.md) is the orthogonal mirror.
