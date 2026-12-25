# lag2poly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lag2poly(c: RealSeriesOperand): number[]
lag2poly(c: SeriesOperand): SeriesVector
```

**See Also:** [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md) · [`laggrid3d`](laggrid3d.md)
<!-- END GENERATED -->

Convert a Laguerre series to the coefficients of the powers of `x`, as `numpy.polynomial.laguerre.lag2poly`.

## Details

- `c` — Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree.
- Returns the power coefficients in ascending order.

## Examples

### Basic Examples

```ts
lag2poly([0, 1, 2]); // => [3, -5, 1]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
