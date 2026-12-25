# poly2cheb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
poly2cheb(c: RealSeriesOperand): number[]
poly2cheb(c: SeriesOperand): SeriesVector
```

**See Also:** [`cheb2poly`](../c-1/cheb2poly.md) · [`chebadd`](../c-1/chebadd.md) · [`chebcompanion`](../c-1/chebcompanion.md) · [`chebder`](../c-1/chebder.md) · [`chebdiv`](../c-1/chebdiv.md) · [`chebfit`](../c-1/chebfit.md) · [`chebfromroots`](../c-1/chebfromroots.md) · [`chebgrid2d`](../c-1/chebgrid2d.md)
<!-- END GENERATED -->

Convert the coefficients of the powers of `x` to a Chebyshev series, as `numpy.polynomial.chebyshev.poly2cheb`.

## Details

- `c` — Power coefficients, in ascending order.
- Returns the coefficients of the Chebyshev series.

## Examples

### Basic Examples

```ts
poly2cheb([0, 1, 2]); // => [1, 1, 1]
```

## See Also

[[`chebadd`](../c-1/chebadd.md)](../c-1/chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
