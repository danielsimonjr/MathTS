# chebval3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebval3d(x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number
chebval3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, c: SeriesOperand): SeriesValue | import("@danie...
```

**See Also:** [`cheb2poly`](../c-1/cheb2poly.md) · [`chebadd`](../c-1/chebadd.md) · [`chebcompanion`](../c-1/chebcompanion.md) · [`chebder`](../c-1/chebder.md) · [`chebdiv`](../c-1/chebdiv.md) · [`chebfit`](../c-1/chebfit.md) · [`chebfromroots`](../c-1/chebfromroots.md) · [`chebgrid2d`](../c-1/chebgrid2d.md)
<!-- END GENERATED -->

Values of the 3-D Chebyshev series `sum c[i][j][k] T_i(x) T_j(y) T_k(z)` at paired points, as `numpy.polynomial.chebyshev.chebval3d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `z` — Third coordinates, with the shape of `x`.
- `c` — Coefficients `c[i][j][k]`.
- Returns the values, with the shape of `x`.

## Examples

### Basic Examples

```ts
chebval3d(1, 2, 3, [
  [
    [1, 2],
    [3, 4],
  ],
  [
    [5, 6],
    [7, 8],
  ],
]); // => 122
```

## See Also

[[`chebadd`](../c-1/chebadd.md)](../c-1/chebadd.md), [[`chebsub`](chebsub.md)](chebsub.md), [[`chebmulx`](chebmulx.md)](chebmulx.md), [[`chebmul`](chebmul.md)](chebmul.md) of the same series family.
