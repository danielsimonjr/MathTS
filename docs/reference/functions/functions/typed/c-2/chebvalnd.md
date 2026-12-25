# chebvalnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebvalnd(pts: readonly number[], c: readonly SeriesOperand[] | RealVectorInput): SeriesValue
chebvalnd(pts: readonly SeriesOperand[], c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`cheb2poly`](../c-1/cheb2poly.md) · [`chebadd`](../c-1/chebadd.md) · [`chebcompanion`](../c-1/chebcompanion.md) · [`chebder`](../c-1/chebder.md) · [`chebdiv`](../c-1/chebdiv.md) · [`chebfit`](../c-1/chebfit.md) · [`chebfromroots`](../c-1/chebfromroots.md) · [`chebgrid2d`](../c-1/chebgrid2d.md)
<!-- END GENERATED -->

Values of an N-dimensional Chebyshev series at paired points, as `numpy.polynomial.chebyshev.chebvalnd`.

## Details

- `pts` — Array of the N coordinates, all with the same shape.
- `c` — N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`.
- Returns the values, with the shape of one coordinate.

## Examples

### Basic Examples

```ts
chebvalnd(
  [2, 3],
  [
    [1, 2],
    [3, 4],
  ]
); // => 37
```

## See Also

[[`chebadd`](../c-1/chebadd.md)](../c-1/chebadd.md), [[`chebsub`](chebsub.md)](chebsub.md), [[`chebmulx`](chebmulx.md)](chebmulx.md), [[`chebmul`](chebmul.md)](chebmul.md) of the same series family.
