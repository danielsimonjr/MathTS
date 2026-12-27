# pv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
pv(rate: number, nper: number, pmt: number, fv = 0, type: PaymentTiming = 0): number
```

**See Also:** [`cnper`](../a-n/cnper.md) · [`crate`](../a-n/crate.md) · [`cumint`](../a-n/cumint.md) · [`cumprn`](../a-n/cumprn.md) · [`fv`](../a-n/fv.md) · [`ipmt`](../a-n/ipmt.md) · [`nper`](../a-n/nper.md) · [`pmt`](pmt.md)
<!-- END GENERATED -->

Present value of constant periodic payments and an optional future lump sum.

## Details

- Outflows (payments) are negative, inflows positive; satisfies `pv·(1+r)^n + pmt·(1+r·type)·((1+r)^n−1)/r + fv = 0`.
- `type` is `0` for end-of-period payments (default), `1` for beginning-of-period.

## Examples

### Basic Examples

```ts
pv(0.05 / 12, 120, -100); // => 9428.135032823498
```

## See Also

[`fv`](../a-n/fv.md), [`pmt`](pmt.md), and [`nper`](../a-n/nper.md).
