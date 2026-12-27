# scores

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nipals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nipals.ts)

**Surfaces:** functions export

**Usage**

```ts
scores(nipals: NipalsResult): number[][]
```

**See Also:** [`Nipals`](../n/Nipals.md) · [`Nipals2`](../n/Nipals2.md) · [`PCAeigenvals`](../p/PCAeigenvals.md) · [`PCAvariance`](../p/PCAvariance.md) · [`loadings`](../l-1/loadings.md)
<!-- END GENERATED -->

Scores of a principal component analysis (Mathcad `scores`).

## Details

- `scores(nipals)` reads the NIPALS result and returns the projections — one row per observation, one column per component, in component order.

## Examples

### Basic Examples

The aligned data set's first component scores:

```ts
scores(
  Nipals(
    [
      [2, 0],
      [0, 2],
      [-2, 0],
      [0, -2],
    ],
    1
  )
); // => [[1.224744871391589], [0], [-1.224744871391589], [0]]
```

## See Also

[`Nipals`](../n/Nipals.md) builds the analysis, and [`loadings`](../l-1/loadings.md) exposes the variable weights.
