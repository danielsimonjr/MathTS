# lagroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagroots(c: SeriesOperand): Complex[]
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

All roots of a Laguerre series, as `numpy.polynomial.laguerre.lagroots`, sorted by real part and then by imaginary part. The roots are eigenvalues of the companion matrix, refined by Newton steps.

## Details

- `c` — Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree.
- Returns the roots as `Complex` numbers; empty for a constant series.

## Examples

### Basic Examples

```ts
lagroots([1, 2]).map((c) => c.re); // => [1.5]
lagroots([1, 2]).map((c) => c.im); // => [0]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
