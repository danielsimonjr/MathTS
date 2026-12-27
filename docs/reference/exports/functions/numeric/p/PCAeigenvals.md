# PCAeigenvals

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nipals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nipals.ts)

**Surfaces:** functions export

**Usage**

```ts
PCAeigenvals(nipals: NipalsResult): number[]
```

**See Also:** [`Nipals`](../n/Nipals.md) · [`Nipals2`](../n/Nipals2.md) · [`PCAvariance`](PCAvariance.md) · [`loadings`](../l-1/loadings.md) · [`scores`](../s-1/scores.md)
<!-- END GENERATED -->

Eigenvalues of a NIPALS principal-component analysis (Mathcad `PCAeigenvals`).

## Details

- `PCAeigenvals(nipals)` reads the NIPALS result and returns the eigenvalue per extracted component — the length `numPC` vector in component order.
- The argument must be the object `Nipals` returns; a matrix throws.

## Examples

### Basic Examples

One aligned axis, eigenvalue 1:

```ts
PCAeigenvals(
  Nipals(
    [
      [2, 0],
      [0, 2],
      [-2, 0],
      [0, -2],
    ],
    1
  )
); // => [0.9999999999999999]
```

## See Also

[`Nipals`](../n/Nipals.md) builds the analysis and [`PCAvariance`](PCAvariance.md) shares the explained fraction.
