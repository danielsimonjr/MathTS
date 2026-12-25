# legvalnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legvalnd(pts: readonly number[], c: readonly SeriesOperand[] | RealVectorInput): SeriesValue
legvalnd(pts: readonly SeriesOperand[], c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`leg2poly`](../l-2/leg2poly.md) · [`legadd`](../l-2/legadd.md) · [`legcompanion`](../l-2/legcompanion.md) · [`legder`](../l-2/legder.md) · [`legdiv`](../l-2/legdiv.md) · [`legfit`](../l-2/legfit.md) · [`legfromroots`](../l-2/legfromroots.md) · [`leggrid2d`](../l-2/leggrid2d.md)
<!-- END GENERATED -->

Values of an N-dimensional Legendre series at paired points, as `numpy.polynomial.legendre.legvalnd`.

## Details

- `pts` — Array of the N coordinates, all with the same shape.
- `c` — N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`.
- Returns the values, with the shape of one coordinate.

## Examples

### Basic Examples

```ts
legvalnd(
  [2, 3],
  [
    [1, 2],
    [3, 4],
  ]
); // => 37
```

## See Also

[[`legadd`](../l-2/legadd.md)](../l-2/legadd.md), [[`legsub`](../l-2/legsub.md)](../l-2/legsub.md), [[`legmulx`](../l-2/legmulx.md)](../l-2/legmulx.md), [[`legmul`](../l-2/legmul.md)](../l-2/legmul.md) of the same series family.
