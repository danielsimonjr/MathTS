# legroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legroots(c: SeriesOperand): Complex[]
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md)
<!-- END GENERATED -->

All roots of a Legendre series, as `numpy.polynomial.legendre.legroots`, sorted by real part and then by imaginary part. The roots are eigenvalues of the companion matrix, refined by Newton steps.

## Details

- `c` — Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree.
- Returns the roots as `Complex` numbers; empty for a constant series.

## Examples

### Basic Examples

```ts
legroots([1, 2]).map((c) => c.re); // => [-0.5]
legroots([1, 2]).map((c) => c.im); // => [0]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
