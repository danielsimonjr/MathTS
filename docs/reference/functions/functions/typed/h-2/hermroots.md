# hermroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermroots(c: SeriesOperand): Complex[]
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md)
<!-- END GENERATED -->

All roots of a Hermite series, as `numpy.polynomial.hermite.hermroots`, sorted by real part and then by imaginary part. The roots are eigenvalues of the companion matrix, refined by Newton steps.

## Details

- `c` — Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree.
- Returns the roots as `Complex` numbers; empty for a constant series.

## Examples

### Basic Examples

```ts
hermroots([1, 2]).map((c) => c.re); // => [-0.25]
hermroots([1, 2]).map((c) => c.im); // => [0]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
