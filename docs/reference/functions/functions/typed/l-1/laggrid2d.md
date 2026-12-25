# laggrid2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
laggrid2d(x: number, y: number, c: readonly (readonly number[])[]): number
laggrid2d(x: SeriesOperand, y: SeriesOperand, c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid3d`](laggrid3d.md)
<!-- END GENERATED -->

Values of a 2-D Laguerre series on the Cartesian product of `x` and `y`, as `numpy.polynomial.laguerre.laggrid2d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates.
- `c` — Coefficients `c[i][j]`.
- Returns the values, with the shape `[...x.shape, ...y.shape]`.

## Examples

### Basic Examples

```ts
laggrid2d(
  [1, 2],
  [3, 4],
  [
    [1, 2],
    [3, 4],
  ]
); // => [[-3, -5], [2, 4]]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
