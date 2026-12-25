# PCAvariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nipals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nipals.ts)

**Surfaces:** functions export

**Usage**

```ts
PCAvariance(nipals: NipalsResult): number[]
```

**See Also:** [`Nipals`](../n/Nipals.md) · [`Nipals2`](../n/Nipals2.md) · [`PCAeigenvals`](PCAeigenvals.md) · [`loadings`](../l-1/loadings.md) · [`scores`](../s-1/scores.md)
<!-- END GENERATED -->

Explained variance shares of a PCA (Mathcad `PCAvariance`).

## Details

- `PCAvariance(nipals)` returns, per component, the fraction of the total variance it explains; the shares sum to at most 1 over all directions.
- The argument is the `Nipals` result object.

## Examples

### Basic Examples

An aligned 2-D data set splits its variance evenly over one component:

```ts
PCAvariance(
  Nipals(
    [
      [2, 0],
      [0, 2],
      [-2, 0],
      [0, -2],
    ],
    1
  )
); // => [0.5]
```

## See Also

[`Nipals`](../n/Nipals.md) builds the analysis, and [`PCAeigenvals`](PCAeigenvals.md) carries the raw eigenvalues.
