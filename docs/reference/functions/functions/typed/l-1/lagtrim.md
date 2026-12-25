# lagtrim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagtrim(c: RealSeriesOperand, tol?: number): number[]
lagtrim(c: SeriesOperand, tol?: number): SeriesVector
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

Remove the trailing coefficients of magnitude at most `tol` from a Laguerre series, as `numpy.polynomial.laguerre.lagtrim`. The zero series is `[0]`.

## Details

- `c` — Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree.
- `tol` — Largest magnitude to remove (default 0).
- Returns the remaining coefficients.

## Examples

### Basic Examples

```ts
lagtrim([1, 2, 0.001, 0], 0.01); // => [1, 2]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
