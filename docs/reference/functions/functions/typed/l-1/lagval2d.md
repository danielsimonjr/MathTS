# lagval2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagval2d(x: number, y: number, c: readonly (readonly number[])[]): number
lagval2d(x: SeriesOperand, y: SeriesOperand, c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

Values of the 2-D Laguerre series `sum c[i][j] L_i(x) L_j(y)` at paired points, as `numpy.polynomial.laguerre.lagval2d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `c` — Coefficients `c[i][j]`.
- Returns the values, with the shape of `x`.

## Examples

### Basic Examples

```ts
lagval2d(2, 3, [
  [1, 2],
  [3, 4],
]); // => 2
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
