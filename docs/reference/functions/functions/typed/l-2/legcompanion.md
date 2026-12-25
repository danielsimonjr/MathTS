# legcompanion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legcompanion(c: RealSeriesOperand): number[][]
legcompanion(c: SeriesOperand): number[][] | Complex[][] | OutputMatrix
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md) · [`leggrid3d`](leggrid3d.md)
<!-- END GENERATED -->

Companion matrix of a Legendre series, as `numpy.polynomial.legendre.legcompanion`. The basis is scaled so that the matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.

## Details

- `c` — Coefficients of a series of degree 1 or more, in ascending degree.
- Returns the square matrix with one row for each degree below the degree of the series.

## Examples

### Basic Examples

```ts
legcompanion([1, 2]); // => [[-0.5]]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
