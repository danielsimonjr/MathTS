# cheb2poly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
cheb2poly(c: RealSeriesOperand): number[]
cheb2poly(c: SeriesOperand): SeriesVector
```

**See Also:** [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md) · [`chebgrid3d`](chebgrid3d.md)
<!-- END GENERATED -->

Convert a Chebyshev series to the coefficients of the powers of `x`, as `numpy.polynomial.chebyshev.cheb2poly`.

## Details

- `c` — Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree.
- Returns the power coefficients in ascending order.

## Examples

### Basic Examples

```ts
cheb2poly([0, 1, 2]); // => [-2, 1, 4]
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
