# chebfromroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebfromroots(roots: readonly number[] | Float64Array): number[]
chebfromroots(roots: SeriesOperand): number[] | Complex[]
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebgrid2d`](chebgrid2d.md) · [`chebgrid3d`](chebgrid3d.md)
<!-- END GENERATED -->

Chebyshev series of the monic polynomial with the given roots, as `numpy.polynomial.chebyshev.chebfromroots`. Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest coefficient are rounding).

## Details

- [`roots`](../r-2/roots.md) — Real or complex roots; a multiple root occurs as often as its multiplicity.
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
chebfromroots([-1, 1]); // => [-0.5, 0, 0.5]
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
