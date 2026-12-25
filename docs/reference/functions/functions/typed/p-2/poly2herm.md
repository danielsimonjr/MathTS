# poly2herm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
poly2herm(c: RealSeriesOperand): number[]
poly2herm(c: SeriesOperand): SeriesVector
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](../h-2/hermfit.md) · [`hermfromroots`](../h-2/hermfromroots.md) · [`hermgrid2d`](../h-2/hermgrid2d.md)
<!-- END GENERATED -->

Convert the coefficients of the powers of `x` to a Hermite series, as `numpy.polynomial.hermite.poly2herm`.

## Details

- `c` — Power coefficients, in ascending order.
- Returns the coefficients of the Hermite series.

## Examples

### Basic Examples

```ts
poly2herm([0, 1, 2]); // => [1, 0.5, 0.5]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](../h-2/hermsub.md)](../h-2/hermsub.md), [[`hermmulx`](../h-2/hermmulx.md)](../h-2/hermmulx.md), [[`hermmul`](../h-2/hermmul.md)](../h-2/hermmul.md) of the same series family.
