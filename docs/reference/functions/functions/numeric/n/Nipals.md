# Nipals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nipals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nipals.ts)

**Surfaces:** functions export

**Usage**

```ts
Nipals(DATA: readonly (readonly number[])[], NumPC: number, options: NipalsOptions = {}): NipalsResult
```

**See Also:** [`Nipals2`](Nipals2.md) · [`PCAeigenvals`](../p/PCAeigenvals.md) · [`PCAvariance`](../p/PCAvariance.md) · [`loadings`](../l-1/loadings.md) · [`scores`](../s-1/scores.md)
<!-- END GENERATED -->

Nonlinear iterative partial least squares (NIPALS) PCA (Mathcad `Nipals`).

## Details

- `Nipals(data, numPC)` extracts the requested principal components of the data matrix by the NIPALS iteration, returning a result object whose accessor properties hold `loadings`, `scores`, `eigenvalues` and the explained variance.
- The result feeds `loadings`, `scores`, [`PCAeigenvals`](../p/PCAeigenvals.md) and [`PCAvariance`](../p/PCAvariance.md); `Nipals2` adds components without recomputing.
- The centering and scaling follow the column statistics of the data.

## Examples

### Basic Examples

A perfectly axis-aligned data set loads its first component fully on the first variable:

```ts
Nipals(
  [
    [2, 0],
    [0, 2],
    [-2, 0],
    [0, -2],
  ],
  1
).loadings; // => [[1], [0]]
```

## See Also

[`loadings`](../l-1/loadings.md) and [`scores`](../s-1/scores.md) read the result, [`PCAvariance`](../p/PCAvariance.md) reports the shares, and [`Nipals2`](Nipals2.md) extends the analysis.
