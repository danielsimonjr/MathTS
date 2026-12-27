# ppmt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
ppmt(rate: number, per: number, nper: number, pvValue: number, fvValue = 0, type: PaymentTiming = 0): number
```

**See Also:** [`cnper`](../a-n/cnper.md) · [`crate`](../a-n/crate.md) · [`cumint`](../a-n/cumint.md) · [`cumprn`](../a-n/cumprn.md) · [`fv`](../a-n/fv.md) · [`ipmt`](../a-n/ipmt.md) · [`nper`](../a-n/nper.md) · [`pmt`](pmt.md)
<!-- END GENERATED -->

Principal portion of a periodic loan payment for a given period.

## Details

- `per` is 1-indexed and must satisfy `1 <= per <= nper`.
- Satisfies `ipmt(...) + ppmt(...) === pmt(...)`.

## Examples

### Basic Examples

```ts
ppmt(0.06 / 12, 1, 60, 10000); // => -143.3280152942792
```

## See Also

[`ipmt`](../a-n/ipmt.md), [`pmt`](pmt.md), and [`cumprn`](../a-n/cumprn.md).
