# fv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
fv(rate: number, nper: number, pmt: number, pvValue = 0, type: PaymentTiming = 0): number
```

**See Also:** [`cnper`](cnper.md) · [`crate`](crate.md) · [`cumint`](cumint.md) · [`cumprn`](cumprn.md) · [`ipmt`](ipmt.md) · [`nper`](nper.md) · [`pmt`](../p-t/pmt.md) · [`ppmt`](../p-t/ppmt.md)
<!-- END GENERATED -->

Future value of an investment or loan given periodic payments and an initial present value.

## Details

- Outflows (payments, initial value) are negative; `pv` is the initial lump sum (default `0`).
- `type` is `0` for end-of-period payments (default), `1` for beginning-of-period.

## Examples

### Basic Examples

```ts
fv(0.05 / 12, 120, -100, -100); // => 15692.928894335822
```

## See Also

[`pv`](../p-t/pv.md), [`pmt`](../p-t/pmt.md), and [`fvc`](fvc.md).
