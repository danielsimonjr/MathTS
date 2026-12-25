# chebcompanion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebcompanion(c: RealSeriesOperand): number[][]
chebcompanion(c: SeriesOperand): number[][] | Complex[][] | OutputMatrix
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md) · [`chebgrid3d`](chebgrid3d.md)
<!-- END GENERATED -->

Companion matrix of a Chebyshev series, as `numpy.polynomial.chebyshev.chebcompanion`. The basis is scaled so that the matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.

## Details

- `c` — Coefficients of a series of degree 1 or more, in ascending degree.
- Returns the square matrix with one row for each degree below the degree of the series.

## Examples

### Basic Examples

```ts
chebcompanion([1, 2]); // => [[-0.5]]
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
