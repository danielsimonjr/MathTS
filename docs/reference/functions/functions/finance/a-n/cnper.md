# cnper

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
cnper(rate: number, pvValue: number, fvValue: number): number
```

**See Also:** [`crate`](crate.md) · [`cumint`](cumint.md) · [`cumprn`](cumprn.md) · [`fv`](fv.md) · [`ipmt`](ipmt.md) · [`nper`](nper.md) · [`pmt`](../p-t/pmt.md) · [`ppmt`](../p-t/ppmt.md)
<!-- END GENERATED -->

Number of periods for an investment to grow from `pv` to `fv` at a fixed rate.

## Details

- `cnper(rate, pv, fv) = ln(fv / pv) / ln(1 + rate)`, matching Mathcad `cnper` and Excel `PDURATION`.
- `pv` and `fv` must share the same sign; returns `NaN` when `rate <= -1` or `fv / pv <= 0`.

## Examples

### Basic Examples

```ts
cnper(0.07, 1000, 2000); // => 10.244768351058719
```

## See Also

[`crate`](crate.md), [`nper`](nper.md), and [`rate`](../p-t/rate.md).
