# leggrid3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
leggrid3d(x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number
leggrid3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, c: SeriesOperand): SeriesValue | import("@danie...
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md)
<!-- END GENERATED -->

Values of a 3-D Legendre series on the Cartesian product of `x`, `y` and `z`, as `numpy.polynomial.legendre.leggrid3d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates.
- `z` — Third coordinates.
- `c` — Coefficients `c[i][j][k]`.
- Returns the values, with the shape `[...x.shape, ...y.shape, ...z.shape]`.

## Examples

### Basic Examples

```ts
leggrid3d(
  [1, 2],
  [2],
  [3],
  [
    [
      [1, 2],
      [3, 4],
    ],
    [
      [5, 6],
      [7, 8],
    ],
  ]
); // => [[[122]], [[207]]]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
