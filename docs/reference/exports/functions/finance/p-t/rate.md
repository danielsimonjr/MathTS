# rate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
rate(nper: number, pmtValue: number, pvValue: number, fvValue = 0, type: PaymentTiming = 0, guess = 0.1): number
```

**See Also:** [`cnper`](../a-n/cnper.md) · [`crate`](../a-n/crate.md) · [`cumint`](../a-n/cumint.md) · [`cumprn`](../a-n/cumprn.md) · [`fv`](../a-n/fv.md) · [`ipmt`](../a-n/ipmt.md) · [`nper`](../a-n/nper.md) · [`pmt`](pmt.md)
<!-- END GENERATED -->

Periodic interest rate per compounding period for an annuity or loan.

## Details

- Solves the TVM equation for `r > -1` by safeguarded Newton-Raphson with a Brent fallback.
- Throws a `NumericError` when the cash flows lack a sign change (all the same sign).

## Examples

### Basic Examples

```ts
rate(60, -193.3280152942811, 10000); // => 0.005
```

## See Also

[`nper`](../a-n/nper.md), [`pmt`](pmt.md), [`cnper`](../a-n/cnper.md), and [`crate`](../a-n/crate.md).
