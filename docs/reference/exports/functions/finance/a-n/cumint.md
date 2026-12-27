# cumint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/tvm.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/tvm.ts)

**Surfaces:** functions export

**Usage**

```ts
cumint(rate: number, nper: number, pvValue: number, startPeriod: number, endPeriod: number, type: PaymentTiming = 0): number
```

**See Also:** [`cnper`](cnper.md) · [`crate`](crate.md) · [`cumprn`](cumprn.md) · [`fv`](fv.md) · [`ipmt`](ipmt.md) · [`nper`](nper.md) · [`pmt`](../p-t/pmt.md) · [`ppmt`](../p-t/ppmt.md)
<!-- END GENERATED -->

Cumulative interest paid on a loan between two periods, inclusive.

## Details

- `startPeriod` and `endPeriod` are 1-indexed integers with `1 <= start <= end <= nper`.
- Matches Excel `CUMIPMT`.

## Examples

### Basic Examples

```ts
cumint(0.06 / 12, 60, 10000, 1, 60); // => -1599.6809176567494
```

## See Also

[`cumprn`](cumprn.md), [`ipmt`](ipmt.md), and [`pmt`](../p-t/pmt.md).
