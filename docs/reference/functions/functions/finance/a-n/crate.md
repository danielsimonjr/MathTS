# crate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
crate(nper: number, pvValue: number, fvValue: number): number
```

**See Also:** [`cnper`](cnper.md) · [`cumint`](cumint.md) · [`cumprn`](cumprn.md) · [`fv`](fv.md) · [`ipmt`](ipmt.md) · [`nper`](nper.md) · [`pmt`](../p-t/pmt.md) · [`ppmt`](../p-t/ppmt.md)
<!-- END GENERATED -->

Fixed periodic interest rate for an investment to grow from `pv` to `fv` over `nper` periods.

## Details

- `crate(nper, pv, fv) = (fv / pv)^(1/nper) − 1`, matching Mathcad `crate` and Excel `RRI`.
- `pv` and `fv` must share the same sign.

## Examples

### Basic Examples

```ts
crate(10, 1000, 2000); // => 0.07177346253629316
```

## See Also

[`cnper`](cnper.md), [`rate`](../p-t/rate.md), and [`eff`](eff.md).
