# chebgrid3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebgrid3d(x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number
chebgrid3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, c: SeriesOperand): SeriesValue | import("@danie...
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md)
<!-- END GENERATED -->

Values of a 3-D Chebyshev series on the Cartesian product of `x`, `y` and `z`, as `numpy.polynomial.chebyshev.chebgrid3d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates.
- `z` — Third coordinates.
- `c` — Coefficients `c[i][j][k]`.
- Returns the values, with the shape `[...x.shape, ...y.shape, ...z.shape]`.

## Examples

### Basic Examples

```ts
chebgrid3d(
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

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
