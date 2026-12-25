# hermcompanion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermcompanion(c: RealSeriesOperand): number[][]
hermcompanion(c: SeriesOperand): number[][] | Complex[][] | OutputMatrix
```

**See Also:** [`herm2poly`](herm2poly.md) · [`hermadd`](hermadd.md) · [`hermder`](hermder.md) · [`hermdiv`](hermdiv.md) · [`hermfit`](../h-2/hermfit.md) · [`hermfromroots`](../h-2/hermfromroots.md) · [`hermgrid2d`](../h-2/hermgrid2d.md) · [`hermgrid3d`](../h-2/hermgrid3d.md)
<!-- END GENERATED -->

Companion matrix of a Hermite series, as `numpy.polynomial.hermite.hermcompanion`. The basis is scaled so that the matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.

## Details

- `c` — Coefficients of a series of degree 1 or more, in ascending degree.
- Returns the square matrix with one row for each degree below the degree of the series.

## Examples

### Basic Examples

```ts
hermcompanion([1, 2]); // => [[-0.25]]
```

## See Also

[[`hermadd`](hermadd.md)](hermadd.md), [[`hermsub`](../h-2/hermsub.md)](../h-2/hermsub.md), [[`hermmulx`](../h-2/hermmulx.md)](../h-2/hermmulx.md), [[`hermmul`](../h-2/hermmul.md)](../h-2/hermmul.md) of the same series family.
