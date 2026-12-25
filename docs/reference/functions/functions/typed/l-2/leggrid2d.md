# leggrid2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
leggrid2d(x: number, y: number, c: readonly (readonly number[])[]): number
leggrid2d(x: SeriesOperand, y: SeriesOperand, c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid3d`](leggrid3d.md)
<!-- END GENERATED -->

Values of a 2-D Legendre series on the Cartesian product of `x` and `y`, as `numpy.polynomial.legendre.leggrid2d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates.
- `c` — Coefficients `c[i][j]`.
- Returns the values, with the shape `[...x.shape, ...y.shape]`.

## Examples

### Basic Examples

```ts
leggrid2d(
  [1, 2],
  [3, 4],
  [
    [1, 2],
    [3, 4],
  ]
); // => [[22, 28], [37, 47]]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
