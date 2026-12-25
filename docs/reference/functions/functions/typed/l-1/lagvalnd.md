# lagvalnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagvalnd(pts: readonly number[], c: readonly SeriesOperand[] | RealVectorInput): SeriesValue
lagvalnd(pts: readonly SeriesOperand[], c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

Values of an N-dimensional Laguerre series at paired points, as `numpy.polynomial.laguerre.lagvalnd`.

## Details

- `pts` — Array of the N coordinates, all with the same shape.
- `c` — N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`.
- Returns the values, with the shape of one coordinate.

## Examples

### Basic Examples

```ts
lagvalnd(
  [2, 3],
  [
    [1, 2],
    [3, 4],
  ]
); // => 2
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
