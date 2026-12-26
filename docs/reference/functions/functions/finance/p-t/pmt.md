# pmt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
pmt(rate: number, nper: number, pvValue: number, fvValue = 0, type: PaymentTiming = 0): number
```

**See Also:** [`cnper`](../a-n/cnper.md) · [`crate`](../a-n/crate.md) · [`cumint`](../a-n/cumint.md) · [`cumprn`](../a-n/cumprn.md) · [`fv`](../a-n/fv.md) · [`ipmt`](../a-n/ipmt.md) · [`nper`](../a-n/nper.md) · [`ppmt`](ppmt.md)
<!-- END GENERATED -->

Constant periodic payment that amortizes a loan or reaches a target future value.

## Details

- Outflows (payments) are negative; the result is the payment satisfying the TVM equation.
- `type` is `0` for end-of-period payments (default), `1` for beginning-of-period.

## Examples

### Basic Examples

```ts
pmt(0.06 / 12, 60, 10000); // => -193.3280152942792
```

## See Also

[`ipmt`](../a-n/ipmt.md), [`ppmt`](ppmt.md), [`pv`](pv.md), and [`fv`](../a-n/fv.md).
