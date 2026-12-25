# hermvalnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermvalnd(pts: readonly number[], c: readonly SeriesOperand[] | RealVectorInput): SeriesValue
hermvalnd(pts: readonly SeriesOperand[], c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](../h-2/hermfit.md) · [`hermfromroots`](../h-2/hermfromroots.md) · [`hermgrid2d`](../h-2/hermgrid2d.md)
<!-- END GENERATED -->

Values of an N-dimensional Hermite series at paired points, as `numpy.polynomial.hermite.hermvalnd`.

## Details

- `pts` — Array of the N coordinates, all with the same shape.
- `c` — N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`.
- Returns the values, with the shape of one coordinate.

## Examples

### Basic Examples

```ts
hermvalnd(
  [2, 3],
  [
    [1, 2],
    [3, 4],
  ]
); // => 121
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](../h-2/hermsub.md)](../h-2/hermsub.md), [[`hermmulx`](../h-2/hermmulx.md)](../h-2/hermmulx.md), [[`hermmul`](../h-2/hermmul.md)](../h-2/hermmul.md) of the same series family.
