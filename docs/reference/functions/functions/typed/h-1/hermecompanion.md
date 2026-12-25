# hermecompanion

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermecompanion(c: RealSeriesOperand): number[][]
hermecompanion(c: SeriesOperand): number[][] | Complex[][] | OutputMatrix
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md) · [`hermegrid2d`](hermegrid2d.md)
<!-- END GENERATED -->

Companion matrix of a HermiteE series, as `numpy.polynomial.hermite_e.hermecompanion`. The basis is scaled so that the matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.

## Details

- `c` — Coefficients of a series of degree 1 or more, in ascending degree.
- Returns the square matrix with one row for each degree below the degree of the series.

## Examples

### Basic Examples

```ts
hermecompanion([1, 2]); // => [[-0.5]]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
