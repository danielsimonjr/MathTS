# ipmt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
ipmt(rate: number, per: number, nper: number, pvValue: number, fvValue = 0, type: PaymentTiming = 0): number
```

**See Also:** [`cnper`](cnper.md) · [`crate`](crate.md) · [`cumint`](cumint.md) · [`cumprn`](cumprn.md) · [`fv`](fv.md) · [`nper`](nper.md) · [`pmt`](../p-t/pmt.md) · [`ppmt`](../p-t/ppmt.md)
<!-- END GENERATED -->

Interest portion of a periodic loan payment for a given period.

## Details

- `per` is 1-indexed and must satisfy `1 <= per <= nper`.
- For `type = 1`, the first payment occurs immediately, so `ipmt(..., per = 1, ..., type = 1)` is `0`.

## Examples

### Basic Examples

```ts
ipmt(0.06 / 12, 1, 60, 10000); // => -50
```

## See Also

[`ppmt`](../p-t/ppmt.md), [`pmt`](../p-t/pmt.md), and [`cumint`](cumint.md).
