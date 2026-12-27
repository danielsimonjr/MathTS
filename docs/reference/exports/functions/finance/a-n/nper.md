# nper

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
nper(rate: number, pmtValue: number, pvValue: number, fvValue = 0, type: PaymentTiming = 0): number
```

**See Also:** [`cnper`](cnper.md) · [`crate`](crate.md) · [`cumint`](cumint.md) · [`cumprn`](cumprn.md) · [`fv`](fv.md) · [`ipmt`](ipmt.md) · [`pmt`](../p-t/pmt.md) · [`ppmt`](../p-t/ppmt.md)
<!-- END GENERATED -->

Number of compounding periods for an investment or loan with constant payments.

## Details

- Returns the number of periods, or `NaN` when no real solution exists.
- `type` is `0` for end-of-period payments (default), `1` for beginning-of-period.

## Examples

### Basic Examples

```ts
nper(0.07 / 12, -150, 8000); // => 64.07334877066212
```

## See Also

[`rate`](../p-t/rate.md), [`cnper`](cnper.md), and [`pmt`](../p-t/pmt.md).
