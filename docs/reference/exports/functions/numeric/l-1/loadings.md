# loadings

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nipals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nipals.ts)

**Surfaces:** functions export

**Usage**

```ts
loadings(nipals: NipalsResult): number[][]
```

**See Also:** [`Nipals`](../n/Nipals.md) · [`Nipals2`](../n/Nipals2.md) · [`PCAeigenvals`](../p/PCAeigenvals.md) · [`PCAvariance`](../p/PCAvariance.md) · [`scores`](../s-1/scores.md)
<!-- END GENERATED -->

Loadings of a principal component analysis (Mathcad `loadings`).

## Details

- `loadings(nipals)` reads the NIPALS result and returns one row per variable, one column per component — the weights that place the variables on the components.
- The argument must be the object `Nipals` returns; a plain matrix throws.

## Examples

### Basic Examples

The first component of a perfectly aligned 2-D data set loads on the first variable:

```ts
loadings(
  Nipals(
    [
      [2, 0],
      [0, 2],
      [-2, 0],
      [0, -2],
    ],
    1
  )
); // => [[1], [0]]
```

## See Also

[`Nipals`](../n/Nipals.md) builds the analysis, [`scores`](../s-1/scores.md) returns the projections, and [`PCAvariance`](../p/PCAvariance.md) reports the explained shares.
