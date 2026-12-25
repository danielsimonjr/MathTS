# laggrid3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
laggrid3d(x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number
laggrid3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, c: SeriesOperand): SeriesValue | import("@danie...
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

Values of a 3-D Laguerre series on the Cartesian product of `x`, `y` and `z`, as `numpy.polynomial.laguerre.laggrid3d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates.
- `z` — Third coordinates.
- `c` — Coefficients `c[i][j][k]`.
- Returns the values, with the shape `[...x.shape, ...y.shape, ...z.shape]`.

## Examples

### Basic Examples

```ts
laggrid3d(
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
); // => [[[2]], [[0]]]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
