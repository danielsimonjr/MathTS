# chebgrid2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebgrid2d(x: number, y: number, c: readonly (readonly number[])[]): number
chebgrid2d(x: SeriesOperand, y: SeriesOperand, c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid3d`](chebgrid3d.md)
<!-- END GENERATED -->

Values of a 2-D Chebyshev series on the Cartesian product of `x` and `y`, as `numpy.polynomial.chebyshev.chebgrid2d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates.
- `c` — Coefficients `c[i][j]`.
- Returns the values, with the shape `[...x.shape, ...y.shape]`.

## Examples

### Basic Examples

```ts
chebgrid2d(
  [1, 2],
  [3, 4],
  [
    [1, 2],
    [3, 4],
  ]
); // => [[22, 28], [37, 47]]
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
