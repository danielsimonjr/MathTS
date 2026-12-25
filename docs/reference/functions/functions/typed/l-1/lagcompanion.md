# lagcompanion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagcompanion(c: RealSeriesOperand): number[][]
lagcompanion(c: SeriesOperand): number[][] | Complex[][] | OutputMatrix
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md) · [`laggrid3d`](laggrid3d.md)
<!-- END GENERATED -->

Companion matrix of a Laguerre series, as `numpy.polynomial.laguerre.lagcompanion`. The basis is scaled so that the matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.

## Details

- `c` — Coefficients of a series of degree 1 or more, in ascending degree.
- Returns the square matrix with one row for each degree below the degree of the series.

## Examples

### Basic Examples

```ts
lagcompanion([1, 2]); // => [[1.5]]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
